import { dom, elementsIn, find, reactProps, settle, resetDom, removeDom, type PageElement } from '../payDialogTestDom';
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { TeacherStudioAttendance } from './TeacherStudioAttendance';
import { teacherStudioAttendanceEn as t, teacherStudioAttendanceTh } from './teacher-studio-attendance.i18n';
import { LogForm } from '../LogsTab';
import { rpc, type OpsData } from '../useOps';

const auth = vi.hoisted(() => ({ locale: 'en', roles: ['teacher'], session: { user: { id: 'teacher' } } }));
vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => auth }));
vi.mock('../useOps', async original => ({ ...(await original<typeof import('../useOps')>()), rpc: vi.fn() }));
let root: Root | null = null;
let client: QueryClient | null = null;
const NativeFormData = globalThis.FormData;
afterEach(async () => {
  await act(async () => root?.unmount()); root = null; client?.clear(); client = null;
  resetDom(); vi.clearAllMocks(); vi.unstubAllGlobals(); auth.roles = ['teacher']; auth.locale = 'en';
});
afterAll(async () => { await settle(); removeDom(); });
const member = { org_id: 'org', class_id: 'class', student_id: 'p', joined_at: '2026-01-01T00:00:00Z' };
const profile = { id: 'p', display_name: 'Synthetic learner' };
const session = { id: 'meeting', org_id: 'org', class_id: 'class', teacher_id: 'teacher', starts_at: '2026-01-02T01:00:00Z', ends_at: '2026-01-02T02:00:00Z', status: 'scheduled' };
const data = {
  classes: [{ id: 'class', name: 'Synthetic class' }], sessions: [session], class_members: [member], profiles: [profile],
  attendance: [], lessons: [], class_courses: [], courses: [], modules: [], teaching_logs: [],
} as unknown as OpsData;
async function mount(child: React.ReactElement) {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(QueryClientProvider, { client: client! }, createElement(MemoryRouter, { initialEntries: ['/teach/logs'] }, child))); await settle(); });
}
async function click(button: PageElement | null) {
  await act(async () => { reactProps(button).onClick(); await settle(); });
}
const button = (text: string) => find(el => el.tagName === 'BUTTON' && el.textContent === text);
const status = (value: string) => find(el => el.getAttribute('data-status') === value);
const namedControl = (name: string) => find(el => ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) && reactProps(el).name === name);
const storedComment = () => reactProps(namedControl('comment-p')).value;
async function editFeedback() {
  const area = find(el => el.tagName === 'TEXTAREA' && el.getAttribute('id') === 'feedback-p');
  await act(async () => { reactProps(area).onChange({ target: { value: 'Synthetic feedback' } }); await settle(); });
}
function Harness({ disabled = false }: { disabled?: boolean }) {
  const [changes, setChanges] = useState(0);
  return createElement('form', null,
    createElement('button', { type: 'button', onClick: () => setChanges(n => n + 1) }, `Parent ${changes}`),
    createElement(TeacherStudioAttendance, {
      classMembers: [{ ...member }], profiles: [{ ...profile }], sessionEndsAt: session.ends_at,
      existingAttendance: [{ student_id: 'p', present: true, comment: '' }], disabled,
      onChange: () => setChanges(n => n + 1),
    }));
}
it('preserves status, mastery, stars and feedback through callback and equivalent-array parent rerenders', async () => {
  await mount(createElement(Harness));
  await click(status('late'));
  expect(status('late')?.getAttribute('aria-checked')).toBe('true');
  await click(button(t.masteryLevels.progressing));
  await click(find(el => el.tagName === 'BUTTON' && el.getAttribute('aria-label') === t.starsAria(profile.display_name, 3)));
  await editFeedback();
  await click(find(el => el.tagName === 'BUTTON' && el.textContent.startsWith('Parent ')));
  expect(status('late')?.getAttribute('aria-checked')).toBe('true');
  expect(storedComment()).toBe('[Late] [Mastery: progressing] [Stars: 3] Synthetic feedback');
  expect(namedControl('present')?.checked).toBe(true);
});
it('resets to changed server attendance rather than retaining stale grading', async () => {
  function RefetchHarness() {
    const [saved, setSaved] = useState(false);
    return createElement('div', null,
      createElement('button', { onClick: () => setSaved(true) }, 'Refetch'),
      createElement(TeacherStudioAttendance, { classMembers: [member], profiles: [profile], sessionEndsAt: session.ends_at,
        existingAttendance: [{ student_id: 'p', present: !saved, comment: saved ? '[Excused] Updated server feedback' : '' }] }));
  }
  await mount(createElement(RefetchHarness));
  await click(status('late')); await editFeedback();
  await click(button('Refetch'));
  expect(status('excused')?.getAttribute('aria-checked')).toBe('true');
  expect(storedComment()).toBe('[Excused] Updated server feedback');
});
it('keeps disabled attendance controls inert even if their handlers are invoked', async () => {
  await mount(createElement(Harness, { disabled: true }));
  expect(status('excused')?.hasAttribute('disabled')).toBe(true);
  await click(status('excused')); await click(button(t.masteryLevels.mastered)); await editFeedback();
  expect(storedComment()).toBe('');
  expect(status('present')?.getAttribute('aria-checked')).toBe('true');
});
it.each(['en', 'th'])('exposes own-teacher studio without admin preview and serializes edits through existing draft RPC in %s', async locale => {
  auth.locale = locale;
  const copy = locale === 'th' ? teacherStudioAttendanceTh : t;
  // The shared DOM harness is deliberately not a browser. Adapt only native form collection;
  // React renders/updates the actual form, hidden controls and existing save handler.
  vi.stubGlobal('FormData', class extends NativeFormData {
    constructor(form?: PageElement) {
      super();
      if (!form) return;
      for (const el of elementsIn(form)) {
        const name = reactProps(el).name as string | undefined;
        if (!name || el.hasAttribute('disabled') || !['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) continue;
        if (el.getAttribute('type') === 'checkbox' && !el.checked) continue;
        this.append(name, el.value);
      }
    }
  });
  vi.mocked(rpc).mockResolvedValue({ data: { id: 'saved' }, error: null } as Awaited<ReturnType<typeof rpc>>);
  await mount(createElement(LogForm, { session, data, title: 'Synthetic class', initiallyOpen: true, run: async fn => !(await fn()).error }));
  expect(dom.document.body.textContent).toContain(copy.title);
  // A new report must not silently mark every pupil present.
  expect(namedControl('present')?.checked).toBe(false);
  await click(status('late'));
  await click(button(copy.masteryLevels.progressing));
  await click(find(el => el.tagName === 'BUTTON' && el.getAttribute('aria-label') === copy.starsAria(profile.display_name, 3)));
  await editFeedback();
  const form = find(el => el.tagName === 'FORM');
  await act(async () => { reactProps(form).onChange({ currentTarget: form }); await settle(); });
  expect(storedComment()).toBe('[Late] [Mastery: progressing] [Stars: 3] Synthetic feedback');
  await act(async () => { reactProps(form).onSubmit({ preventDefault() {}, currentTarget: form, nativeEvent: { submitter: { getAttribute: () => 'draft' } } }); await settle(); });
  expect(rpc).toHaveBeenCalledExactlyOnceWith('save_teaching_log', expect.objectContaining({
    p_session: 'meeting', p_attendance: [{ student_id: 'p', present: true, comment: '[Late] [Mastery: progressing] [Stars: 3] Synthetic feedback' }],
  }));
});
it.each(['admin-only', 'another-teacher'])('does not expose the new studio for %s without preview', async kind => {
  auth.roles = kind === 'admin-only' ? ['admin'] : ['teacher'];
  await mount(createElement(LogForm, { session: { ...session, teacher_id: 'other' }, data, title: 'Synthetic class', run: async () => true }));
  expect(dom.document.body.textContent).not.toContain(t.title);
});
it('retains admin preview rendering but disables changes for a non-owner', async () => {
  auth.roles = ['admin'];
  await mount(createElement(LogForm, { session, data, title: 'Synthetic class', preview: true, run: async () => true }));
  expect(dom.document.body.textContent).toContain(t.title);
  expect(status('late')?.hasAttribute('disabled')).toBe(true);
  await click(status('late'));
  expect(storedComment()).toBe('');
});
it('restores persisted grading and keeps an approved report disabled', async () => {
  const existing = { id: 'log', author_id: 'teacher', status: 'approved', updated_at: 'v1', lessons: [], guests: 0 };
  await mount(createElement(LogForm, { session, data: { ...data, attendance: [{ log_id: 'log', student_id: 'p', present: false, comment: '[Excused] [Mastery: mastered] [Stars: 4] Saved feedback' }] }, existing, title: 'Synthetic class', run: async () => true }));
  expect(storedComment()).toBe('[Excused] [Mastery: mastered] [Stars: 4] Saved feedback');
  expect(status('late')?.hasAttribute('disabled')).toBe(true);
  await click(status('late'));
  expect(namedControl('present')?.checked).toBe(false);
});
