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

const edgeCalls = vi.hoisted(() => [] as [string, unknown][]);
const inviteReply = vi.hoisted(() => ({ emailed: true }));
vi.mock('./useOps', async importOriginal => ({
  ...await importOriginal<typeof import('./useOps')>(),
  edge: async (name: string, body: unknown) => {
    edgeCalls.push([name, body]);
    if (name === 'provision-students') return { cards: [{ username: 'demo.new.pupil', temporary_password: 'Synthetic-1234' }] };
    if (name === 'invite-parent') return { token: 'synthetic-invite-token', emailed: inviteReply.emailed };
    throw new Error(`unexpected edge ${name}`);
  },
}));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', roles: ['admin'], session: { user: { id: 'admin' } }, profile: { org_id: 'org' } }) }));
const storedInvites = vi.hoisted(() => ({ open: false }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({
  rpc: async () => ({ data: [], error: null }),
  from: (table: string) => { const q = { table, select: () => q, eq: () => q, in: () => q }; return q; },
}) }));
vi.mock('./pagedRead', async importOriginal => ({ ...await importOriginal<typeof import('./pagedRead')>(),
  readAllRows: async (build: () => { table: string }) => build().table === 'parent_invites' && storedInvites.open
    ? [{ id: 'invite', student_id: 'pupil', expires_at: '2099-01-01T00:00:00Z', accepted_at: null }] : [],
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
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; client?.clear(); resetDom(); edgeCalls.length = 0; inviteReply.emailed = true; storedInvites.open = false; globalThis.FormData = realFormData; });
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

describe('parent invites stay beside the pupil and tell the truth about email (P4·C review 4)', () => {
  it.each([true, false])('email delivery %s: reply text is accurate and the one-time code is beside the pupil', async emailed => {
    inviteReply.emailed = emailed;
    await mount('/admin/classes?class=class', pupilData);
    const link = find(el => el.tagName === 'BUTTON' && el.textContent === classPageEn.overview.linkParent)!;
    expect(link).toBeTruthy();
    await act(async () => { reactProps(link).onClick(); await settle(); });
    const pupilRow = find(el => el.getAttribute('id') === 'pupil-pupil')!;
    const input = elementsIn(pupilRow).find(el => el.tagName === 'INPUT' && reactProps(el).type === 'email')!;
    expect(input).toBeTruthy();
    expect(dom.document.body.textContent).not.toContain('the invitation is not emailed');
    input.value = 'demo.parent@example.test';
    let form = input.parentElement as PageElement;
    while (form.tagName !== 'FORM') form = form.parentElement as PageElement;
    await act(async () => { reactProps(form).onSubmit({ preventDefault() {}, currentTarget: form }); await settle(); });
    await act(async () => { await settle(); });
    expect(edgeCalls).toEqual([['invite-parent', { student_id: 'pupil', email: 'demo.parent@example.test' }]]);
    const row = find(el => el.getAttribute('id') === 'pupil-pupil')!;
    expect(row.textContent).toContain('synthetic-invite-token');
    expect(row.textContent).toContain(emailed ? 'Invitation emailed.' : 'Email was not sent. Share this code privately with the parent.');
    expect(row.textContent).not.toContain(emailed ? 'Email was not sent.' : 'Invitation emailed.');
  });

  it('a fresh mount reads an existing invite and shows waiting on that pupil, with no one-time token', async () => {
    storedInvites.open = true;
    await mount('/admin/classes?class=class', pupilData);
    const row = find(el => el.getAttribute('id') === 'pupil-pupil')!;
    expect(row.textContent).toContain('Invite sent. Waiting for the parent to accept it.');
    expect(row.textContent).not.toContain('synthetic-invite-token');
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
