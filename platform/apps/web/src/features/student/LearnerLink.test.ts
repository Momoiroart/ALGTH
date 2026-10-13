import { afterEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ calm: false, page: vi.fn(), luau: vi.fn(), trace: vi.fn() }));
vi.mock('../../lib/devicePrefs', () => ({ calm: () => state.calm, getDevicePrefs: () => ({}), useDevicePrefs: () => ({}) }));
vi.mock('./LessonPage', () => { state.page(); return { default: () => null }; });
vi.mock('./players', () => ({ players: { luau: state.luau, trace: state.trace } }));
import { warmLesson } from './LearnerLink';
afterEach(() => { state.calm = false; state.luau.mockReset(); state.trace.mockReset(); });
it('warms only the requested known player; module loading does not query or write learner data', async () => {
  await warmLesson('trace'); expect(state.page).toHaveBeenCalledTimes(1); expect(state.trace).toHaveBeenCalledTimes(1); expect(state.luau).not.toHaveBeenCalled();
  await warmLesson('unknown'); expect(state.trace).toHaveBeenCalledTimes(1); expect(state.luau).not.toHaveBeenCalled();
});
it('calm/Lite never speculatively loads a player runtime', async () => {
  state.calm = true; await warmLesson('luau'); expect(state.luau).not.toHaveBeenCalled(); expect(state.trace).not.toHaveBeenCalled();
});
