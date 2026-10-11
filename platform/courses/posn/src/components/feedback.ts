import type { Cue } from '@algorithmics/course-sdk';
import type { JumpResult } from '../stage/jump.ts';
import type { LineRead } from '../scratch-calc.ts';

/** Neutral observations never borrow the bright checked-success family. */
export function stageCue(mark: string): Cue | null {
  return mark === 'fits' ? 'fits' : mark === 'look' ? 'look' : mark === 'soft-pattern' ? 'pattern' : mark === 'soft-saved' ? 'saved' : null;
}
/** The neutral act's own sound (plan 5.4): the same for any value; module sounds (dig, drip) can replace these later. */
export function actCue(act: string): Cue {
  return act === 'work' ? 'tap' : 'step';
}
export function jumpCue(result: JumpResult | null): Cue | null {
  return result === 'right' ? 'right' : result === 'look' || result === 'fix' ? 'look' : result === 'none' ? 'saved' : null;
}
export function scratchCue(read: LineRead | null): Cue | null {
  return read?.kind === 'check' ? read.right ? 'fits' : 'look' : null;
}
