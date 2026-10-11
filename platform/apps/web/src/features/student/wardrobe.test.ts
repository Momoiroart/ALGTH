import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeDocument, FakeNode, reactProps } from '../auth/fake-dom';
import { studentEn } from '../../i18n/student.en';
import { studentTh } from '../../i18n/student.th';
import { Onboarding } from './Onboarding';
import { DataState } from './StudentHome';

const mocks = vi.hoisted(() => ({
  auth: { locale: 'en', student: { avatar: { kind: 'human', hair: 'bun' }, world_name: 'Synthetic garden', theme_color: '#7652c8', theme_mode: 'system', onboarding_complete: true }, refresh: vi.fn() },
  rpc: vi.fn(), navigate: vi.fn(),
}));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => mocks.auth }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc: mocks.rpc }) }));
vi.mock('react-router', async original => ({ ...await original<object>(), useNavigate: () => mocks.navigate }));
const find = (node: FakeNode, check: (n: FakeNode) => boolean): FakeNode | null => check(node) ? node : node.childNodes.reduce<FakeNode | null>((hit, child) => hit ?? find(child, check), null);
let root: Root, container: FakeNode;
beforeEach(() => {
  vi.clearAllMocks(); mocks.auth.locale = 'en'; mocks.auth.student.onboarding_complete = true;
  mocks.auth.student.theme_color = '#7652c8'; mocks.auth.student.theme_mode = 'system';
  mocks.rpc.mockResolvedValue({ error: null }); mocks.auth.refresh.mockResolvedValue(undefined);
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {} });
  const doc = new FakeDocument(), make = doc.createElement.bind(doc);
  doc.createElement = tag => Object.assign(make(tag), { style: { setProperty() {}, removeProperty() {} } });
  container = doc.createElement('div'); root = createRoot(container as unknown as HTMLElement);
});
afterEach(async () => { await act(async () => root.unmount()); vi.unstubAllGlobals(); });
const button = (text: string) => find(container, n => n.nodeName === 'BUTTON' && n.textContent === text)!;
const click = (node: FakeNode) => act(async () => (reactProps(node).onClick as () => void)());
const show = (editing = true) => act(async () => root.render(createElement(Onboarding, { editing })));

describe('direct wardrobe, with the existing server save contract', () => {
  it('keeps a theme saved elsewhere on Me when only the outfit changes', async () => {
    await show();
    mocks.auth.student = { ...mocks.auth.student, theme_color: '#227766', theme_mode: 'dark' };
    await show(); await click(button(studentEn.colors[1]!));
    await click(button(studentEn.wardrobeSave));
    expect(mocks.rpc).toHaveBeenLastCalledWith('complete_student_onboarding', expect.objectContaining({ p_theme_color: '#227766', p_theme_mode: 'dark' }));
  });
  it('keeps an intentional wardrobe colour through a failed save, then follows later theme changes after success', async () => {
    await show(); await click(button(studentEn.onboardingTitles[3]!));
    const input = find(container, n => n.nodeName === 'INPUT' && reactProps(n).type === 'color')!;
    await act(async () => (reactProps(input).onChange as (e: unknown) => void)({ target: { value: '#aabbcc' } }));
    mocks.auth.student = { ...mocks.auth.student, theme_color: '#227766' }; await show();
    mocks.rpc.mockResolvedValueOnce({ error: { message: 'synthetic rejection' } });
    await click(button(studentEn.wardrobeSave));
    expect(mocks.rpc).toHaveBeenLastCalledWith('complete_student_onboarding', expect.objectContaining({ p_theme_color: '#aabbcc' }));
    mocks.auth.refresh.mockImplementationOnce(async () => { mocks.auth.student = { ...mocks.auth.student, theme_color: '#aabbcc' }; });
    await click(button(studentEn.wardrobeSave));
    expect(mocks.rpc).toHaveBeenLastCalledWith('complete_student_onboarding', expect.objectContaining({ p_theme_color: '#aabbcc' }));
    mocks.auth.student = { ...mocks.auth.student, theme_color: '#334455' }; await show();
    await click(button(studentEn.wardrobeSave));
    expect(mocks.rpc).toHaveBeenLastCalledWith('complete_student_onboarding', expect.objectContaining({ p_theme_color: '#334455' }));
  });
  it.each(['en', 'th'])('opens every section directly, previews choices and saves in place (%s)', async locale => {
    mocks.auth.locale = locale; const t = locale === 'en' ? studentEn : studentTh; await show();
    expect(container.textContent).toContain(t.outfitColor);
    await click(button(t.onboardingTitles[1]!)); await click(button(t.hairs[1]!));
    await click(button(t.onboardingTitles[4]!));
    const input = find(container, n => n.nodeName === 'INPUT' && n.attributes.maxLength === '80')!;
    await act(async () => (reactProps(input).onChange as (e: unknown) => void)({ target: { value: '  New synthetic world  ' } }));
    await click(button(t.wardrobeSave));
    expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith('complete_student_onboarding', {
      p_avatar: { kind: 'human', hair: 'spiky' }, p_world_name: 'New synthetic world', p_theme_color: '#7652c8', p_theme_mode: 'system',
    });
    expect(mocks.navigate).not.toHaveBeenCalled(); expect(container.textContent).toContain(t.saved);
    expect(container.textContent).toContain(t.worldQuestion);
  });
  it('keeps the draft after a rejected save and supports undo without a write', async () => {
    await show(); await click(button(studentEn.onboardingTitles[1]!)); await click(button(studentEn.hairs[2]!));
    mocks.rpc.mockResolvedValueOnce({ error: { message: 'synthetic rejection' } });
    await click(button(studentEn.wardrobeSave)); expect(container.textContent).toContain(studentEn.saveFailed);
    expect(reactProps(button(studentEn.hairs[2]!))['aria-pressed']).toBe(true);
    await click(button(studentEn.wardrobeReset));
    expect(reactProps(button(studentEn.hairs[4]!))['aria-pressed']).toBe(true); expect(mocks.rpc).toHaveBeenCalledTimes(1);
  });
  it('keeps Save focus and prevents duplicate writes or choice changes while saving', async () => {
    let finish!: (value: { error: null }) => void;
    mocks.rpc.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    await show(); const save = button(studentEn.wardrobeSave); save.focus(); await click(save);
    expect(reactProps(save)['aria-disabled']).toBe(true); expect(container.ownerDocument?.activeElement).toBe(save);
    await click(save); await click(button(studentEn.onboardingTitles[1]!));
    expect(container.textContent).toContain(studentEn.outfitColor); expect(mocks.rpc).toHaveBeenCalledTimes(1);
    await act(async () => finish({ error: null })); expect(reactProps(save)['aria-disabled']).toBe(false);
  });
  it('retains the five sequential first-sign-in steps and final redirect', async () => {
    mocks.auth.student.onboarding_complete = false; await show(false);
    for (let step = 0; step < 4; step++) { expect(mocks.rpc).not.toHaveBeenCalled(); await click(button(studentEn.next)); }
    await click(button(studentEn.finish)); expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(mocks.navigate).toHaveBeenCalledExactlyOnceWith('/learn', { replace: true });
  });
  it('provides real status text, decorative skeletons and a working retry action', async () => {
    await act(async () => root.render(createElement(DataState, { loading: true })));
    expect(container.textContent).toContain(studentEn.loading);
    expect(find(container, n => n.attributes.class === 'learner-skeleton')!.attributes['aria-hidden']).toBe('true');
    const retry = vi.fn(); await act(async () => root.render(createElement(DataState, { error: true, retry })));
    expect(find(container, n => n.attributes.role === 'alert')).not.toBeNull();
    await click(button(studentEn.tryAgain)); expect(retry).toHaveBeenCalledOnce();
    expect(find(container, n => n.attributes.class === 'learner-skeleton')).toBeNull();
  });
});
