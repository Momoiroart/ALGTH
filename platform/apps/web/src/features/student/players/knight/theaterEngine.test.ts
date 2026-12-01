import { expect, it } from 'vitest';
import { executeTheater } from './theaterEngine';

it('expands legacy loop choices into actual individual beats', () => {
  const right = executeTheater('ck-l11', 'hop-loop', ['hop-thrice']);
  expect(right.trace.map(b => b.action)).toEqual(['hop', 'hop', 'hop']);
  expect(right.final.hops).toBe(3); expect(right.passed).toBe(true);
  const wrong = executeTheater('ck-l11', 'hop-loop', ['hop-twice']);
  expect(wrong.final.hops).toBe(2); expect(wrong.passed).toBe(false);
});
it('executes a misplaced wait before reporting the mismatch', () => {
  const result = executeTheater('ck-l11', 'pause-after-loop', ['pause-each-time']);
  expect(result.trace.map(b => b.action)).toEqual(['right', 'wait']);
  expect(result.final.x).toBe(1); expect(result.final.waits).toBe(1); expect(result.passed).toBe(false);
});
it('applies every finale command in order, including visibility and growth', () => {
  const result = executeTheater('ck-l12', 'finale', ['start', 'show', 'right', 'wait', 'grow']);
  expect(result.trace).toHaveLength(5); expect(result.final).toMatchObject({ started: true, visible: true, x: 1, scale: 1.3, waits: 1 });
  expect(result.passed).toBe(true);
  const wrong = executeTheater('ck-l12', 'finale', ['grow', 'start']);
  expect(wrong.trace.map(b => b.action)).toEqual(['grow']); expect(wrong.passed).toBe(false);
});
it('accepts explicit three hops but preserves the compatible response ID', () => {
  const result = executeTheater('ck-l11', 'hop-loop', ['hop', 'hop', 'hop']);
  expect(result.passed).toBe(true); expect(result.response).toEqual(['hop-thrice']);
});
it('rejects unknown commands rather than silently dropping them from a correct program', () => {
  const result = executeTheater('ck-l12', 'finale', ['start', 'show', 'right', 'wait', 'grow', 'unknown']);
  expect(result.passed).toBe(false);
});
it('rejects an unknown stage and an empty program', () => {
  expect(executeTheater('ck-l12', 'missing', ['start']).passed).toBe(false);
  expect(executeTheater('ck-l12', 'finale', []).passed).toBe(false);
});
it('routes rehearsal into the chosen physical wing and executes wrong story commands', () => {
  const rehearsal = executeTheater('ck-l9', 'grow', ['movement']);
  expect(rehearsal.final.wing).toBe('movement'); expect(rehearsal.passed).toBe(false);
  const curtain = executeTheater('ck-l10', 'curtain', ['right']);
  expect(curtain.final.x).toBe(1); expect(curtain.final.visible).toBe(false); expect(curtain.passed).toBe(false);
});
