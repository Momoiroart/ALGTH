// H1 (the Owner 17 Oct 14:54): the editor is the debugger of a Run. The notes come from the run log (debugNotes) and the
// editor's decorations are a pure function of the document (debugMarks), so both are checked here without a browser.
import { EditorState, Text } from '@codemirror/state';
import { describe, expect, it } from 'vitest';
import { debugNotes } from '../components/LineRunner.tsx';
import { runLog } from '../components/PyRunLog.tsx';
import { debugMarks, marksField, marksFor } from './PythonEditor.tsx';
import { pyCopy } from '../pysteps/copy.ts';
import type { PyRunnerStep } from '../pysteps/types.ts';

const t = pyCopy.en;
const code = 'coins = input()\ngift = int(input())\ntotal = coins + gift\nprint(total)';
const steps: PyRunnerStep[] = [{ line: 1, vars: {}, out: '' }, { line: 2, vars: { coins: "'12'" }, out: '' }, { line: 3, vars: { coins: "'12'", gift: '8' }, out: '' }];
const error = { line: 3, text: 'Python stopped with an error on line 3', detail: 'Traceback (most recent call last):\n  File "my_program.py", line 3, in <module>\nTypeError: can only concatenate str (not "int") to str' };

describe('debugNotes: what each line that ran did, at the replay step on screen', () => {
  const rows = runLog(steps, code, error, t);
  it('only lines that ran before the step on screen; the error type on the last step', () => {
    expect([...debugNotes(rows, 0, 2)]).toEqual([]);
    expect([...debugNotes(rows, 1, 2)]).toEqual([[1, "coins = '12'"]]);
    expect([...debugNotes(rows, 2, 2)]).toEqual([[1, "coins = '12'"], [2, 'gift = 8'], [3, 'TypeError']]);
  });
  it('a loop line shows its latest run; printing is said in words; a long note is cut; a line that changed nothing has none', () => {
    const loop: PyRunnerStep[] = [
      { line: 1, vars: {}, out: '' }, { line: 2, vars: { i: '0' }, out: '' }, { line: 1, vars: { i: '0' }, out: '0\n' },
      { line: 2, vars: { i: '1' }, out: '0\n' }, { line: 0, vars: { i: '1' }, out: '0\n1\n' },
    ];
    const notes = debugNotes(runLog(loop, 'for i in range(2):\n    print(i)', undefined, t), 4, 4);
    expect([...notes]).toEqual([[1, 'i = 1'], [2, 'printed 1']]);
    const long: PyRunnerStep[] = [{ line: 1, vars: {}, out: '' }, { line: 0, vars: { s: `'${'x'.repeat(80)}'` }, out: '' }];
    expect(debugNotes(runLog(long, 's = ...', undefined, t), 1, 1).get(1)).toMatch(/^s = 'x+…$/);
    expect(debugNotes(runLog(long, 's = ...', undefined, t), 1, 1).get(1)).toHaveLength(48);
    const still: PyRunnerStep[] = [{ line: 1, vars: { a: '1' }, out: '' }, { line: 2, vars: { a: '1' }, out: '' }, { line: 1, vars: { a: '1' }, out: '' }];
    expect(debugNotes(runLog(still, 'pass\npass', undefined, t), 2, 2).has(1)).toBe(false);
  });
});

describe('debugMarks: the editor decorations', () => {
  const doc = Text.of(code.split('\n'));
  const marks = (debug: Parameters<typeof debugMarks>[1]) => {
    const out: (string | [number, string])[] = [];
    debugMarks(doc, debug).between(0, doc.length, (from, _to, value) => {
      const spec = value.spec as { class?: string; widget?: { text: string } };
      out.push(spec.widget ? [doc.lineAt(from).number, spec.widget.text] : `line ${doc.lineAt(from).number} ${spec.class}`);
    });
    return out;
  };
  it('the line that runs next as a line class, each note as a widget at its line end; lines past the end are skipped', () => {
    expect(marks(null)).toEqual([]);
    expect(marks({ line: 3, notes: new Map([[1, "coins = '12'"], [2, 'gift = 8'], [9, 'gone']]) })).toEqual([[1, "coins = '12'"], [2, 'gift = 8'], 'line 3 py-now-line']);
    expect(marks({ line: 9, notes: new Map() })).toEqual([]);
    // the widget sits at the end of its line (after the text), on the side after it
    let at = -1;
    debugMarks(doc, { line: null, notes: new Map([[2, 'gift = 8']]) }).between(0, doc.length, (from, _to, value) => { at = from; expect((value.spec as { side: number }).side).toBe(1); });
    expect(at).toBe(doc.line(2).to);
  });
});

// Relief 17 Oct 16:24 P1: select all + Delete after a debugger Run threw "Position 15 is out of range for changeset of
// length 0". The marks now live in a state field that drops them on any document change in the same transaction.
describe('the editor marks survive any edit (no stale positions)', () => {
  const five = 'a = 1\nb = 2\nc = a + b\nprint(c)\nprint(c - 1)';
  const debug = { line: 3, notes: new Map([[1, 'a = 1'], [2, 'b = 2'], [5, 'printed 2']]) };
  const marked = () => {
    const state = EditorState.create({ doc: five, extensions: [marksField] });
    return state.update({ effects: marksFor(state.doc, 3, debug) }).state;
  };
  const count = (state: EditorState) => { let n = 0; for (const set of [state.field(marksField).error, state.field(marksField).debug]) set.between(0, state.doc.length, () => { n++; }); return n; };
  it('marks are set for a 5-line program', () => { expect(count(marked())).toBe(5); });
  it('replacing the whole program with nothing, then typing, throws nothing and leaves no marks', () => {
    const empty = marked().update({ changes: { from: 0, to: five.length, insert: '' } }).state;
    expect(empty.doc.length).toBe(0); expect(count(empty)).toBe(0);
    const typed = empty.update({ changes: { from: 0, insert: 'x' } }).state;
    expect(typed.doc.toString()).toBe('x'); expect(count(typed)).toBe(0);
  });
  it('deleting lines 3-5 throws nothing and leaves no marks', () => {
    const state = marked(); const from = state.doc.line(2).to;
    const cut = state.update({ changes: { from, to: state.doc.length } }).state;
    expect(cut.doc.lines).toBe(2); expect(count(cut)).toBe(0);
  });
  it('marks for lines past the end are left out', () => {
    const state = EditorState.create({ doc: 'x = 1', extensions: [marksField] });
    expect(count(state.update({ effects: marksFor(state.doc, 3, debug) }).state)).toBe(1);
  });
});
