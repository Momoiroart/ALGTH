import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { QuickClassCreate } from './QuickClassCreate';
import { createClassOnce } from './classDetails';
import { classDetailsEn as copy } from '../../i18n/class-details.en';
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({}) }));
vi.mock('./classDetails', async original => ({ ...await original<typeof import('./classDetails')>(), createClassOnce: vi.fn() }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', profile: { org_id: 'synthetic-org' } }) }));
let root: Root | undefined;
const values: Record<string, string> = {};
const mount = async () => {
  Object.assign(values, { name: 'Synthetic class', teacher: '', starts_on: '', ends_on: '' });
  vi.stubGlobal('FormData', class { get(key: string) { return values[key] ?? ''; } });
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  const onCreated = vi.fn();
  await act(async () => { root!.render(createElement(QuickClassCreate, { teachers: [], onCreated })); await settle(); });
  // The isolated DOM does not model native form.reset(); browser verification is Relief's gate.
  Object.assign(find(e => e.tagName === 'FORM')!, { reset: vi.fn() });
  return onCreated;
};
const submit = () => act(async () => { await reactProps(find(e => e.tagName === 'FORM')).onSubmit({ preventDefault() {}, currentTarget: find(e => e.tagName === 'FORM') }); await settle(); });
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; vi.mocked(createClassOnce).mockReset(); vi.unstubAllGlobals(); resetDom(); });
afterAll(removeDom);
describe('quick class form', () => {
  it('preserves one immutable attempt when creation cannot be confirmed', async () => {
    vi.mocked(createClassOnce).mockResolvedValueOnce({ error: { message: 'offline' }, uncertain: true }).mockResolvedValue({ error: null, uncertain: false });
    const onCreated = await mount(); await submit();
    expect(dom.document.activeElement?.textContent).toBe(copy.createUncertain);
    expect(reactProps(find(e => e.tagName === 'FIELDSET')).disabled).toBe(true);
    values.name = 'An edited value cannot replace an uncertain attempt'; await submit();
    const calls = vi.mocked(createClassOnce).mock.calls;
    expect(calls[0][1]).toEqual(calls[1][1]); expect(calls[0][1]).toMatchObject({ name: 'Synthetic class', teacher_id: null });
    expect(onCreated).toHaveBeenCalledWith(calls[0][1].id);
  });
  it('allows correction after a definite rejected insert', async () => {
    vi.mocked(createClassOnce).mockResolvedValueOnce({ error: { code: '23505' } as never, uncertain: false }).mockResolvedValue({ error: null, uncertain: false });
    await mount(); await submit(); expect(dom.document.activeElement?.textContent).toBe(copy.codeTaken);
    expect(reactProps(find(e => e.tagName === 'FIELDSET')).disabled).toBe(false);
    values.code = 'new-code'; await submit(); expect(vi.mocked(createClassOnce).mock.calls[1][1].code).toBe('new-code');
  });
  it('validates dates before making an insert attempt', async () => {
    await mount(); values.starts_on = '2026-10-05'; values.ends_on = '2026-10-04'; await submit();
    expect(createClassOnce).not.toHaveBeenCalled(); expect(dom.document.activeElement?.textContent).toBe(copy.invalidDates);
  });
});
