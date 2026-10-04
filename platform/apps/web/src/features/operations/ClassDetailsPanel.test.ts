import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { ClassDetailsEditor } from './ClassDetailsPanel';
import { classDetailsEn as copy } from '../../i18n/class-details.en';
const mock = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc: mock.rpc }) }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en' }) }));
const details = { org_id: 'org', class_id: 'class', default_room_id: null, current_round: 2, colour: null, revision: 1 };
let root: Root | undefined;
const mount = async () => {
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  const onSaved = vi.fn(), onClose = vi.fn(), onReload = vi.fn().mockResolvedValue({ ...details, current_round: 3, revision: 2 });
  await act(async () => { root!.render(createElement(ClassDetailsEditor, { details, classId: 'class', rooms: [], onSaved, onClose, onReload })); await settle(); });
  return { onSaved, onReload };
};
const submit = () => act(async () => { find(e => e.tagName === 'FORM')!.dispatchEvent(dom.event('submit')); await settle(); });
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; mock.rpc.mockReset(); resetDom(); });
afterAll(removeDom);
describe('class details recovery', () => {
  it('does not overwrite a competing edit; reload rebases the revision', async () => {
    mock.rpc.mockResolvedValueOnce({ error: { code: '40001' } }).mockResolvedValue({ data: { ...details, revision: 3 } });
    const { onSaved, onReload } = await mount(); await submit();
    expect(dom.document.activeElement?.textContent).toBe(copy.reload); await submit(); expect(mock.rpc).toHaveBeenCalledOnce();
    await act(async () => { await reactProps(find(e => e.tagName === 'BUTTON' && e.textContent === copy.reload)).onClick(); await settle(); });
    expect(onReload).toHaveBeenCalledOnce(); await submit();
    expect(mock.rpc).toHaveBeenLastCalledWith('set_class_operations_details', { p_class: 'class', p_revision: 2, p_room: null, p_round: 3, p_colour: null });
    expect(onSaved).toHaveBeenCalledOnce();
  });
  it('keeps unknown saves retryable with the same revision and input', async () => {
    mock.rpc.mockRejectedValueOnce(new Error('synthetic offline')).mockResolvedValue({ data: details });
    const { onSaved } = await mount(); await submit(); expect(dom.document.activeElement?.textContent).toBe(copy.failed);
    await submit(); expect(mock.rpc.mock.calls[0]).toEqual(mock.rpc.mock.calls[1]); expect(onSaved).toHaveBeenCalledOnce();
  });
  it('blocks repeated submit while a write is pending', async () => {
    let resolve!: (v: unknown) => void; mock.rpc.mockReturnValue(new Promise(r => { resolve = r; }));
    const { onSaved } = await mount(); await submit(); await submit(); expect(mock.rpc).toHaveBeenCalledOnce();
    await act(async () => { resolve({ data: details }); await settle(); }); expect(onSaved).toHaveBeenCalledOnce();
  });
});
