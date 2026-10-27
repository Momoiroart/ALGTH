import { fill } from '../trace-core.ts';
import type { CValue } from '../types.ts';
import type { PlayerCopy } from './shared.ts';

/**
 * A char below 32 prints no letter (2566m Q5's ch_print is char 0 until line 12 runs), so a memory box shows its C
 * escape as code (\0, \n) and a screen reader hears "no letter (0)". Display only: show() and the marking are unchanged.
 * The replay's memory boxes and Explain's values table both use it (Relief M6b major 1).
 */
const ESCAPES: Record<number, string> = { 0: '\\0', 7: '\\a', 8: '\\b', 9: '\\t', 10: '\\n', 11: '\\v', 12: '\\f', 13: '\\r' };
export const isControl = (value: CValue | undefined): value is { t: 'char'; v: number } => value?.t === 'char' && value.v < 32;
export const ControlChar = ({ t, code }: { t: PlayerCopy; code: number }) => (
  <><code translate="no" lang="en" dir="ltr" aria-hidden="true">{ESCAPES[code] ?? `\\x${code.toString(16).padStart(2, '0')}`}</code><span className="trace-sr">{fill(t.controlChar, { code })}</span></>
);
