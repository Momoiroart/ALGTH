// The hand-made time limit used by the marking transport and the health check (Relief 19 Nov 09:53, 11:05).
import { describe, expect, it, vi } from 'vitest';
import { timedSignal } from './timedSignal';

describe('timedSignal', () => {
 it('aborts after the time limit', () => {
  vi.useFakeTimers();
  try {
   const timed = timedSignal(undefined, 1_000);
   vi.advanceTimersByTime(999); expect(timed.signal.aborted).toBe(false);
   vi.advanceTimersByTime(1); expect(timed.signal.aborted).toBe(true);
   expect(vi.getTimerCount()).toBe(0);
  } finally { vi.useRealTimers(); }
 });
 it('aborts when the caller aborts, and at once when the caller was already aborted', () => {
  vi.useFakeTimers();
  try {
   const caller = new AbortController();
   const timed = timedSignal(caller.signal, 60_000);
   caller.abort(); expect(timed.signal.aborted).toBe(true);
   const gone = new AbortController(); gone.abort();
   expect(timedSignal(gone.signal, 60_000).signal.aborted).toBe(true);
   expect(vi.getTimerCount()).toBe(0);
  } finally { vi.useRealTimers(); }
 });
 it('done clears the timer and stops listening to the caller', () => {
  vi.useFakeTimers();
  try {
   const caller = new AbortController();
   const timed = timedSignal(caller.signal, 1_000);
   timed.done(); vi.advanceTimersByTime(2_000); caller.abort();
   expect(timed.signal.aborted).toBe(false);
   expect(vi.getTimerCount()).toBe(0);
  } finally { vi.useRealTimers(); }
 });
 it('needs neither AbortSignal.any nor AbortSignal.timeout (older school browsers)', () => {
  const keep = { any: (AbortSignal as { any?: unknown }).any, timeout: (AbortSignal as { timeout?: unknown }).timeout };
  Object.assign(AbortSignal, { any: undefined, timeout: undefined });
  vi.useFakeTimers();
  try {
   const caller = new AbortController();
   const timed = timedSignal(caller.signal, 500);
   vi.advanceTimersByTime(500); expect(timed.signal.aborted).toBe(true);
  } finally { vi.useRealTimers(); Object.assign(AbortSignal, keep); }
 });
});
