// Adapter contract only: inspect React elements; no browser, authentication or backend certification.
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { PlayerProps } from '../players';

const fixtures = vi.hoisted(() => ({
  supplied: { id: 'hkico-scratch-set6-final', title: { en: 'Set 6', th: 'ชุดที่ 6' } },
  legacy: { id: 'hkico-sc1-l1', title: { en: 'Legacy', th: 'เดิม' } },
  trace: { id: 'trace-existing', title: { en: 'Trace', th: 'เดิม' } },
  stepsPlayer: vi.fn(), tracePlayer: vi.fn(), loadTrapDeck: vi.fn(),
}));
vi.mock('@algorithmics/posn', () => ({
  pyStepLessons: [fixtures.legacy], traceLessons: [fixtures.trace],
  PyStepsPlayer: fixtures.stepsPlayer, TracePlayground: fixtures.tracePlayer,
  loadTrapDeck: fixtures.loadTrapDeck, TrapDeckCard: vi.fn(),
}));
vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => ({ student: null }) }));
vi.mock('../Avatar', () => ({ Avatar: vi.fn() }));
vi.mock('./RestrictedTestPlayer', () => ({ RestrictedTestPlayer: fixtures.stepsPlayer }));
import { player, trapDeck } from './trace';

const props = (slug: string): PlayerProps => ({
  slug, locale: 'th', initialCode: 'saved picks', initialHints: 3, initialAnswerRevealed: true,
  initialAttempts: 8, initialCompleted: true, initialPrediction: 'pass', initialCleanRetry: true,
  initialRetry: true, learnerName: 'Synthetic', points: 50, note: 'existing note',
  onNoteChange: vi.fn(), onProgress: vi.fn(), onPredict: vi.fn(), onHint: vi.fn(),
  onRun: vi.fn(), onComplete: vi.fn(), onRetry: vi.fn(), onRevealStep: vi.fn(),
  onCheckStep: vi.fn(), onCaseInputs: vi.fn(), onCheckCases: vi.fn(),
  finishSlot: 'legacy celebration', nextLesson: 'legacy next', topSlot: null,
});
const render = player.Player as (value: PlayerProps) => ReactElement<Record<string, unknown>>;

describe('trace adapter assessment boundary', () => {
  it('forwards only display, saved picks and draft persistence for a supplied test', () => {
    const input = props(fixtures.supplied.id);
    const element = render(input);
    expect(element.type).toBe(fixtures.stepsPlayer);
    expect(element.props).toEqual(input);
    // The protected wrapper, not this dispatch adapter, narrows callbacks after authenticated loading.
    expect(player.find(fixtures.supplied.id)?.starter).toBe('');
  });
  it('preserves all existing step-lesson callbacks and initial state', () => {
    const input = props(fixtures.legacy.id);
    const { slug: _slug, ...unchanged } = input;
    const element = render(input);
    expect(element.type).toBe(fixtures.stepsPlayer);
    expect(element.props).toEqual({ lesson: fixtures.legacy, ...unchanged });
  });
  it('keeps ordinary trace dispatch and excludes supplied tests from the trap deck', () => {
    expect(render(props(fixtures.trace.id)).type).toBe(fixtures.tracePlayer);
    expect(player.find(fixtures.trace.id)).toBe(fixtures.trace);
    expect(player.find('missing')).toBeUndefined();
    trapDeck.load([fixtures.supplied.id]);
    expect(fixtures.loadTrapDeck).toHaveBeenLastCalledWith(
      [fixtures.supplied.id], [fixtures.trace], [fixtures.legacy],
    );
  });
});
