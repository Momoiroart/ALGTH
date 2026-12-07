// P4·C review 4-5 (Relief 10:52): one-time codes show where the admin pressed the button. New pupil accounts: the login
// cards appear in the Pupils and parents card (under its add buttons) and the box is emptied after Create accounts; they
// used to show at the top of the page with the text left in the box. Synthetic rows only.
import { dom, elementsIn, find, reactProps, removeDom, resetDom, settle, type PageElement } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { opsEn } from '../../i18n/ops.en';
import { classPageEn } from './admin-v2/class-page.i18n';
import { parentLinkEn } from './admin-v2/parent-link.i18n';

const edgeCalls = vi.hoisted(() => [] as [string, unknown][]);
vi.mock('./useOps', async importOriginal => ({
  ...await importOriginal<typeof import('./useOps')>(),
  edge: async (name: string, body: unknown) => {
    edgeCalls.push([name, body]);
    if (name === 'provision-students') return { cards: [{ username: 'demo.new.pupil', temporary_password: 'Synthetic-1234' }] };
    if (name === 'link-parent') {
      storedLinks.verified = true;
      return { ok: true, created: true, already_linked: false, parent_id: 'parent',
        card: { user_id: 'parent', email: 'demo.parent@example.test', temporary_password: 'SYNTH2345CARD' } };
    }
    throw new Error(`unexpected edge ${name}`);
  },
}));
const viewer = vi.hoisted(() => ({ role: 'admin' as 'admin' | 'teacher' }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', roles: [viewer.role], session: { user: { id: viewer.role === 'admin' ? 'admin' : 'teacher' } }, profile: { org_id: 'org' } }) }));
const storedInvites = vi.hoisted(() => ({ open: false }));
const storedLinks = vi.hoisted(() => ({ verified: false, name: '', readError: '' }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({
  rpc: (name: string) => Object.assign(Promise.resolve({ data: [], error: null }), { name }),
  from: (table: string) => { const q = { table, select: () => q, eq: () => q, in: () => q }; return q; },
}) }));
vi.mock('./pagedRead', async importOriginal => ({ ...await importOriginal<typeof import('./pagedRead')>(),
  readAllRows: async (build: () => { table?: string; name?: string }) => {
    const { table, name } = build();
    if (name === 'teacher_parent_link_status') return [{ student_id: 'pupil', linked: storedLinks.verified }];
    if (table === storedLinks.readError) throw new Error('Synthetic read failure');
    if (table === 'guardian_links' && storedLinks.verified) return [{ guardian_id: 'parent', student_id: 'pupil', verified_at: '2026-12-07' }];
    if (table === 'parent_contacts' && storedLinks.name) return [{ parent_id: 'parent', display_name: storedLinks.name }];
    if (table === 'parent_invites' && storedInvites.open) return [{ id: 'invite', student_id: 'pupil', expires_at: '2099-01-01T00:00:00Z', accepted_at: null }];
    return [];
  },
}));
import { ClassesTab } from './ClassesTab';
import type { OpsData } from './useOps';

// The fake page has no forms: FormData reads the named fields under the form, reset() empties them.
const fields = (form: PageElement) => elementsIn(form).filter(el => ['TEXTAREA', 'INPUT', 'SELECT'].includes(el.tagName));
const fieldName = (el: PageElement) => el.getAttribute('name') ?? String(reactProps(el).name ?? '');
class FakeFormData { constructor(private form: PageElement) {} get(name: string) { return fields(this.form).find(el => fieldName(el) === name)?.value ?? null; } }
Object.assign(dom.FakeElement.prototype, {
  querySelector: () => null,
  reset(this: PageElement) { for (const el of fields(this)) el.value = ''; },
});

let root: Root | undefined, client: QueryClient;
const realFormData = globalThis.FormData;
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; client?.clear(); resetDom(); edgeCalls.length = 0; storedInvites.open = false; storedLinks.verified = false; storedLinks.name = ''; storedLinks.readError = ''; viewer.role = 'admin'; globalThis.FormData = realFormData; });
afterAll(removeDom);

const data = {
  ...Object.fromEntries(['classes', 'profiles', 'user_roles', 'class_members', 'student_profiles', 'courses', 'course_versions', 'lessons', 'modules', 'class_courses', 'class_lesson_access', 'lesson_progress', 'rooms', 'sessions', 'teaching_logs', 'attendance', 'pay_rates', 'payouts', 'audit_log'].map(key => [key, []])),
  profiles: [{ id: 'teacher', display_name: 'Demo Teacher', status: 'active', org_id: 'org' }],
  user_roles: [{ user_id: 'teacher', role: 'teacher', org_id: 'org' }],
  classes: [{ id: 'class', name: 'Demo Class', status: 'active', teacher_id: 'teacher', org_id: 'org', weekly_pattern: [] }],
} as unknown as OpsData;
// run() as the page uses it: the write, then true when it had no error.
const run = async (fn: () => PromiseLike<{ error: unknown }>) => { try { return !(await fn()).error; } catch { return false; } };

const pupilData = {
  ...data,
  profiles: [...data.profiles, { id: 'pupil', display_name: 'Demo Pupil', status: 'active', org_id: 'org' }],
  class_members: [{ class_id: 'class', student_id: 'pupil' }],
  student_profiles: [{ user_id: 'pupil', username: 'demo.pupil', must_change_password: true }],
} as unknown as OpsData;
async function mount(url: string, rows: OpsData = data) {
  globalThis.FormData = FakeFormData as unknown as typeof FormData;
  resetDom(); const container = dom.document.createElement('div'); dom.document.body.appendChild(container); root = createRoot(container as unknown as HTMLElement);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(MemoryRouter, { initialEntries: [url] },
    createElement(ClassesTab, { data: rows, admin: true, preview: true, run })))); await settle(); });
  await act(async () => { await settle(); });
}

// Owner #10775 / #11777: the invite code is gone (Q3 a). One button in the pupil's row opens the parent account form; one
// press makes (or finds) the parent's account and links it, and the sign-in card shows in that same row.
const typeInto = async (el: PageElement, value: string, checked?: boolean) => {
  await act(async () => { reactProps(el).onChange({ currentTarget: { value, checked: checked ?? false } }); await settle(); });
};
const inputIn = (row: PageElement, test: (props: Record<string, any>) => boolean) => elementsIn(row).find(el => el.tagName === 'INPUT' && test(reactProps(el)))!;
const formOf = (el: PageElement) => { let form = el.parentElement as PageElement; while (form.tagName !== 'FORM') form = form.parentElement as PageElement; return form; };

// The first mount imports the whole class page; under a busy machine that alone can pass 5 s (as r9Views notes).
describe('one-step parent account beside the pupil (Owner #10775 / #11777)', { timeout: 30_000 }, () => {
  it('makes and links the parent in one press, and shows the card with a copy-for-LINE button in that row', async () => {
    await mount('/admin/classes?class=class', pupilData);
    expect(dom.document.body.textContent).not.toContain('invite code');
    const open = find(el => el.tagName === 'BUTTON' && el.textContent === parentLinkEn.open)!;
    expect(open).toBeTruthy();
    await act(async () => { reactProps(open).onClick(); await settle(); });
    const row = find(el => el.getAttribute('id') === 'pupil-pupil')!;
    await typeInto(inputIn(row, p => p.type === 'email'), 'demo.parent@example.test');
    
    await typeInto(inputIn(row, p => p.type === 'tel'), '081-234-5678');
    const consent = inputIn(row, p => p.type === 'checkbox');
    await typeInto(consent, '', true);
    await act(async () => { reactProps(formOf(consent)).onSubmit({ preventDefault() {} }); await settle(); });
    await act(async () => { await settle(); });
    expect(edgeCalls).toHaveLength(1);
    const [name, body] = edgeCalls[0] as [string, Record<string, unknown>];
    expect(name).toBe('link-parent');
    expect(body).toMatchObject({ student_id: 'pupil', email: 'demo.parent@example.test', consent: true, phone: '081-234-5678' });
    expect(String(body.request_id)).toMatch(/^[0-9a-f-]{36}$/);
    const after = find(el => el.getAttribute('id') === 'pupil-pupil')!;
    expect(after.textContent).toContain(parentLinkEn.doneNew('Demo Pupil'));
    expect(after.textContent).toContain('SYNTH2345CARD');
    expect(after.textContent).toContain(parentLinkEn.copy);
    expect(after.textContent).not.toContain('must change');
    expect(after.textContent).not.toContain(parentLinkEn.open);
    expect(after.textContent).toContain(parentLinkEn.linkedPending);
    expect(after.textContent).toContain(parentLinkEn.openAnother);
    await act(async () => { reactProps(find(el => el.tagName === 'BUTTON' && el.textContent === parentLinkEn.clear)!).onClick(); await settle(); });
    const closed = find(el => el.getAttribute('id') === 'pupil-pupil')!;
    expect(closed.textContent).toContain(parentLinkEn.linkedPending);
    expect(closed.textContent).toContain(parentLinkEn.openAnother);
    expect(closed.textContent).not.toContain(parentLinkEn.open);

    // Fresh query cache, with neither a profile nor a saved contact name.
    await act(async () => root!.unmount());
    client.clear();
    await mount('/admin/classes?class=class', pupilData);
    const reloaded = find(el => el.getAttribute('id') === 'pupil-pupil')!;
    expect(reloaded.textContent).toContain(parentLinkEn.linkedPending);
    expect(reloaded.textContent).toContain(parentLinkEn.openAnother);
    expect(reloaded.textContent).not.toContain(classPageEn.overview.noParent);
  });

  it('shows a verified link on a fresh page even when the parent profile is not yet in operations', async () => {
    storedLinks.verified = true; storedLinks.name = 'Khun Synthetic';
    await mount('/admin/classes?class=class', pupilData);
    const row = find(el => el.getAttribute('id') === 'pupil-pupil')!;
    expect(row.textContent).toContain('Khun Synthetic');
    expect(row.textContent).toContain(classPageEn.overview.linked);
    expect(row.textContent).toContain(parentLinkEn.openAnother);
    expect(row.textContent).not.toContain(parentLinkEn.open);
  });

  it('a failed name read keeps the verified link (fallback label) and still shows the name when the read works', async () => {
    storedLinks.verified = true; storedLinks.name = 'Khun Synthetic';
    await mount('/admin/classes?class=class', pupilData);
    expect(find(el => el.getAttribute('id') === 'pupil-pupil')!.textContent).toContain('Khun Synthetic');

    await act(async () => root!.unmount());
    client.clear();
    storedLinks.readError = 'parent_contacts';
    await mount('/admin/classes?class=class', pupilData);
    const row = find(el => el.getAttribute('id') === 'pupil-pupil')!;
    expect(row.textContent).toContain(parentLinkEn.linkedPending);
    expect(row.textContent).toContain(parentLinkEn.openAnother);
    expect(row.textContent).not.toContain(parentLinkEn.open);
    expect(dom.document.body.textContent).not.toContain(parentLinkEn.linksLoadError);

    await act(async () => root!.unmount());
    client.clear();
    storedLinks.readError = 'guardian_links';
    await mount('/admin/classes?class=class', pupilData);
    expect(dom.document.body.textContent).toContain(parentLinkEn.linksLoadError);
  });

  // QA Q6: the teacher's real People path (old roster table, not ClassOverview) shows the status only.
  it('a teacher sees the parent status read-only in People, with no parent name, contact or action', async () => {
    viewer.role = 'teacher'; storedLinks.verified = true; storedLinks.name = 'Khun Synthetic';
    const teacherData = { ...pupilData, user_roles: [{ user_id: 'teacher', role: 'teacher', org_id: 'org' }] } as unknown as OpsData;
    globalThis.FormData = FakeFormData as unknown as typeof FormData;
    resetDom(); const container = dom.document.createElement('div'); dom.document.body.appendChild(container); root = createRoot(container as unknown as HTMLElement);
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(MemoryRouter, { initialEntries: ['/teach/classes?class=class#accounts'] },
      createElement(ClassesTab, { data: teacherData, admin: false, run })))); await settle(); });
    await act(async () => { await settle(); });
    const row = find(el => el.getAttribute('id') === 'account-pupil')!;
    expect(row.textContent).toContain(parentLinkEn.teacherLinked);
    expect(row.textContent).not.toContain('Khun Synthetic');
    expect(row.textContent).not.toContain('@example.test');
    expect(row.textContent).not.toContain(parentLinkEn.open);
    expect(row.textContent).not.toContain(parentLinkEn.openAnother);
    expect(edgeCalls).toEqual([]);
  });

  it('opens the chosen pupil panel from the Families link', async () => {
    await mount('/admin/classes?class=class&link-parent=pupil', pupilData);
    const row = find(el => el.getAttribute('id') === 'pupil-pupil')!;
    expect(inputIn(row, p => p.type === 'email')).toBeTruthy();
    expect(row.textContent).toContain(parentLinkEn.title('Demo Pupil'));
    expect(edgeCalls).toEqual([]);
  });

  it('nothing is sent until the consent box is ticked', async () => {
    await mount('/admin/classes?class=class', pupilData);
    await act(async () => { reactProps(find(el => el.tagName === 'BUTTON' && el.textContent === parentLinkEn.open)!).onClick(); await settle(); });
    const row = find(el => el.getAttribute('id') === 'pupil-pupil')!;
    const email = inputIn(row, p => p.type === 'email');
    await typeInto(email, 'demo.parent@example.test');
    await act(async () => { reactProps(formOf(email)).onSubmit({ preventDefault() {} }); await settle(); });
    expect(edgeCalls).toEqual([]);
    expect(find(el => el.getAttribute('id') === 'pupil-pupil')!.textContent).toContain(parentLinkEn.problems.consent);
  });

  it('an old open invite is not shown any more: the row offers the one-step account instead', async () => {
    storedInvites.open = true;
    await mount('/admin/classes?class=class', pupilData);
    const row = find(el => el.getAttribute('id') === 'pupil-pupil')!;
    expect(row.textContent).not.toContain('Invite sent');
    expect(row.textContent).toContain(parentLinkEn.open);
    expect(edgeCalls).toEqual([]);
  });
});

describe('new pupil accounts: the login cards show where the admin made them (P4·C review 5)', () => {
  it('Create accounts empties the box and shows the cards in the Pupils and parents card, not above the tabs', async () => {
    await mount('/admin/classes?class=class#accounts');
    const box = find(el => el.tagName === 'TEXTAREA' && fieldName(el) === 'students')!;
    expect(box).toBeTruthy();
    box.value = 'demo.new.pupil,Demo New Pupil';
    const form = (() => { let el: PageElement | null = box; while (el && el.tagName !== 'FORM') el = el.parentElement as PageElement | null; return el!; })();
    await act(async () => { reactProps(form).onSubmit({ preventDefault() {}, currentTarget: form }); await settle(); });
    await act(async () => { await settle(); });
    expect(edgeCalls).toEqual([['provision-students', { class_id: 'class', students: [{ username: 'demo.new.pupil', display_name: 'Demo New Pupil' }] }]]);
    // The cards sit in the pupils card...
    const pupilsCard = find(el => el.getAttribute('class') === 'admin-class-overview-main')!;
    expect(pupilsCard.textContent).toContain(opsEn.cardsTitle);
    expect(pupilsCard.textContent).toContain('Synthetic-1234');
    // ...and nowhere above the tabs.
    const page = find(el => (el.getAttribute('class') ?? '').includes('admin-class-page'))!;
    const tabs = find(el => el.getAttribute('role') === 'tablist')!;
    const beforeTabs = page.childNodes.slice(0, page.childNodes.indexOf(tabs)).map(n => n.textContent).join(' ');
    expect(beforeTabs).not.toContain('Synthetic-1234');
    // The box is empty, so a second press cannot make the same accounts again.
    expect(find(el => el.tagName === 'TEXTAREA' && fieldName(el) === 'students')?.value).toBe('');
    // Closing the add form keeps the cards on screen until the admin clears them.
    const close = find(el => el.tagName === 'BUTTON' && el.textContent === classPageEn.overview.closeAdd)!;
    await act(async () => { reactProps(close).onClick(); await settle(); });
    expect(find(el => el.getAttribute('class') === 'admin-class-overview-main')!.textContent).toContain('Synthetic-1234');
  });
});
