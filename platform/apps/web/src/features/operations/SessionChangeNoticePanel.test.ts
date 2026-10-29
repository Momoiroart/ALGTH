import { dom, find, reactProps, resetDom, removeDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SessionChangeNoticePanel } from './SessionChangeNoticePanel';
import { scheduleCopyEn as en } from '../../i18n/schedule-copy.en';
import { scheduleCopyTh as th } from '../../i18n/schedule-copy.th';

const mock = vi.hoisted(() => ({ load: vi.fn(), clipboard: vi.fn(), locale: 'en', roles: ['admin'], status: 'active' }));
vi.mock('./scheduleCopyModel', async original => ({ ...await original<typeof import('./scheduleCopyModel')>(), loadSessionChangeNotice: mock.load }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({}) }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: mock.locale, roles: mock.roles, profile: { status: mock.status } }) }));

const initial = { text: 'demo1 · Round 2\nMeeting 1 moved\nFrom: Sun 15/11/2026 10:00–11:30 · Samyan / SY1\nTo: Mon 16/11/2026 10:00–11:30 · Samyan / SY1',
  snapshot: 'a'.repeat(64), checked_at: '2026-10-05T03:00:00Z', count: 1, released: false, changed: false };

let root: Root | undefined;
const button = (label: string) => find(e => e.tagName === 'BUTTON' && e.textContent === label);
const text = () => find(e => e.tagName === 'TEXTAREA');
const render = async () => { await act(async () => { root!.render(createElement(SessionChangeNoticePanel, { sessionId: 'session-123' })); await settle(); }); };
async function mount() { root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement); await render(); }
async function press(label: string) { const target = button(label); expect(target).not.toBeNull(); await act(async () => { reactProps(target).onClick(); await settle(); }); await act(settle); }

beforeEach(() => { mock.locale = 'en'; mock.status = 'active'; mock.roles = ['admin']; mock.load.mockResolvedValue(initial); mock.clipboard.mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: mock.clipboard } }); });
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; resetDom(); vi.resetAllMocks(); });
afterAll(removeDom);

it.each([{ locale: 'en', copy: en }, { locale: 'th', copy: th }])('previews and then refreshes through the audited copy path in $locale', async ({ locale, copy }) => {
  mock.locale = locale; await mount(); expect(mock.load).not.toHaveBeenCalled(); await press(copy.noticeOpen);
  expect(mock.load).toHaveBeenLastCalledWith({}, 'session-123', locale, 'preview', null); expect(mock.clipboard).not.toHaveBeenCalled();
  mock.load.mockResolvedValue({ ...initial, released: true }); await press(copy.noticeCopy);
  expect(mock.load).toHaveBeenLastCalledWith({}, 'session-123', locale, 'copy', initial.snapshot);
  expect(mock.clipboard).toHaveBeenCalledExactlyOnceWith(initial.text); expect(dom.document.body.textContent).toContain(copy.noticeCopied);
});

it('shows changed content but requires another explicit action before copying it', async () => {
  await mount(); await press(en.noticeOpen); const updated = { ...initial, text: 'Updated notice text', snapshot: 'b'.repeat(64), changed: true };
  mock.load.mockResolvedValue(updated); await press(en.noticeCopy);
  expect(dom.document.body.textContent).toContain(en.changed); expect(mock.clipboard).not.toHaveBeenCalled(); expect(text()).toBeNull();
  mock.load.mockResolvedValue({ ...updated, changed: false, released: true }); await press(en.noticeCopy);
  expect(mock.load).toHaveBeenLastCalledWith({}, 'session-123', 'en', 'copy', updated.snapshot); expect(mock.clipboard).toHaveBeenCalledWith(updated.text);
});

it.each([en, th])('labels unknown availability and remembers a confirmed disabled state until a successful retry', async copy => {
  mock.locale = copy === en ? 'en' : 'th'; await mount();
  expect(dom.document.body.textContent).toContain(copy.requiresSetup);
  mock.load.mockRejectedValue({ message: 'schedule_export_disabled' }); await press(copy.noticeOpen); await press(copy.noticeClose);
  expect(button(copy.noticeNotEnabled)).not.toBeNull(); expect(dom.document.body.textContent).toContain(copy.checkAgain);
  expect(mock.clipboard).not.toHaveBeenCalled();
  mock.load.mockResolvedValue(initial); await press(copy.noticeNotEnabled);
  expect(dom.document.body.textContent).toContain(copy.noticeUseCopy);
  await press(copy.noticeClose); expect(button(copy.noticeOpen)).not.toBeNull();
});

it('shows noticeEmpty when the session has no recorded changes to share', async () => {
  await mount();
  mock.load.mockRejectedValue({ message: 'schedule_export_empty' }); await press(en.noticeOpen);
  expect(dom.document.body.textContent).toContain(en.noticeEmpty);
  expect(mock.clipboard).not.toHaveBeenCalled();
});

it('offers manual selection only after its own fresh audited release, then clears it on refusal', async () => {
  await mount(); await press(en.noticeOpen); mock.load.mockResolvedValue({ ...initial, released: true }); mock.clipboard.mockRejectedValue(new Error('synthetic denied'));
  await press(en.noticeCopy); expect(dom.document.body.textContent).toContain(en.clipboard); expect(text()).toBeNull();
  expect(dom.document.body.textContent).not.toContain(en.noticeCopied);
  await press(en.select); expect(mock.load).toHaveBeenLastCalledWith({}, 'session-123', 'en', 'select', initial.snapshot); expect(reactProps(text()).value).toBe(initial.text);
  mock.load.mockRejectedValue({ message: 'schedule_export_disabled' }); await press(en.refresh);
  expect(text()).toBeNull(); expect(dom.document.body.textContent).not.toContain(initial.text); expect(dom.document.body.textContent).toContain(en.errors.disabled);
});

it('discards a pending copy on close and ignores duplicate clicks', async () => {
  await mount(); await press(en.noticeOpen); let resolve!: (result: unknown) => void;
  mock.load.mockImplementation(() => new Promise(r => { resolve = r; })); const click = reactProps(button(en.noticeCopy)).onClick;
  await act(async () => { click(); click(); await settle(); }); expect(mock.load).toHaveBeenCalledTimes(2);
  await press(en.noticeClose); await act(async () => { resolve({ ...initial, released: true }); await settle(); });
  expect(mock.clipboard).not.toHaveBeenCalled(); expect(dom.document.body.textContent).not.toContain(initial.text); expect(button(en.noticeOpen)).not.toBeNull();
});

it.each(['teacher', 'student', 'parent'])('does not offer sharing in the %s role', async role => {
  mock.roles = [role]; await mount(); expect(button(en.noticeOpen)).toBeNull(); expect(mock.load).not.toHaveBeenCalled();
});

it('clears visible text and ignores a pending result when authorization is lost', async () => {
  await mount(); await press(en.noticeOpen); let resolve!: (result: unknown) => void;
  mock.load.mockImplementation(() => new Promise(r => { resolve = r; })); await press(en.noticeCopy); mock.status = 'frozen'; await render();
  await act(async () => { resolve({ ...initial, released: true }); await settle(); }); expect(mock.clipboard).not.toHaveBeenCalled();
  expect(dom.document.body.textContent).not.toContain(initial.text); expect(button(en.noticeOpen)).toBeNull();
});

it('keeps no partial text after an audit or full-read failure', async () => {
  await mount(); await press(en.noticeOpen); mock.load.mockRejectedValue(new Error('synthetic audit failure'));
  await press(en.noticeCopy); expect(dom.document.body.textContent).toContain(en.errors.failed); expect(find(e => e.tagName === 'PRE')).toBeNull(); expect(mock.clipboard).not.toHaveBeenCalled();
});
