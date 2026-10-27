// The POSN Python editor (B2), from the robotics studio's PythonEditor.jsx: CodeMirror with Python highlighting, the
// symbol helpers for tablets, Mod-Enter to run, and the line of a Python error marked. Python's own completions only.
// H1 (the Owner 17 Oct 14:54): the editor is also the debugger of a code step's Run: the line that runs next is marked and
// each line that ran shows what it did at its end (debug), read-only notes cleared by any edit (the player drops the Run).
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Compartment, EditorSelection, EditorState, StateEffect, StateField, Transaction, type Range, type Text } from '@codemirror/state';
import { Decoration, type DecorationSet, WidgetType, drawSelection, EditorView, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentLess, indentMore, insertNewlineAndIndent, isolateHistory, redo, redoDepth, undo, undoDepth } from '@codemirror/commands';
import { bracketMatching, HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { python } from '@codemirror/lang-python';
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import { tags } from '@lezer/highlight';
import type { Locale } from '../types.ts';

const words = {
  en: { editor: 'Python code editor', helpers: 'Code helpers', undo: 'Undo', redo: 'Redo', indent: 'Indent', outdent: 'Outdent', parens: 'Parentheses', quotes: 'Quotes', colon: 'Colon', newline: 'New line' },
  th: { editor: 'ช่องเขียนโค้ด Python', helpers: 'ปุ่มช่วยเขียนโค้ด', undo: 'เลิกทำ', redo: 'ทำซ้ำ', indent: 'ย่อหน้า', outdent: 'ลดย่อหน้า', parens: 'วงเล็บ', quotes: 'เครื่องหมายคำพูด', colon: 'โคลอน', newline: 'ขึ้นบรรทัดใหม่' },
};

const editorTheme = EditorView.theme({
  '&': { backgroundColor: '#171b2b', color: '#f2f5ff', fontSize: '16px' },
  '.cm-scroller': { fontFamily: 'Consolas, monospace', lineHeight: '1.8', overflow: 'auto', minHeight: '200px', maxHeight: '480px' },
  '.cm-content': { padding: '16px 0', caretColor: '#ffffff' },
  '.cm-gutters': { background: '#171b2b', color: '#bdc6dd', border: 'none', paddingRight: '8px' },
  '.cm-line': { padding: '0 16px 0 8px' },
  '.cm-activeLine, .cm-activeLineGutter': { background: '#ffffff0d' },
  // the debugger's line that runs next (blue), under the error line's red when both mark the same line
  '.cm-line.py-now-line': { background: '#26406e', boxShadow: 'inset 4px 0 0 #9cc3ff' },
  '.cm-line.py-error-line': { background: '#7a2b3a', boxShadow: 'inset 4px 0 0 #ff9fb2' },
  '.py-note': { marginInlineStart: '1.5em', padding: '0 8px', borderRadius: '6px', background: '#ffffff14', color: '#c9d1e8', fontSize: '0.85em', fontStyle: 'italic', whiteSpace: 'pre', display: 'inline-block', maxWidth: 'calc(100% - 1.5em)', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'top', userSelect: 'none', pointerEvents: 'none' },
  '&.cm-focused': { outline: '3px solid #d4c4ff', outlineOffset: '-3px' },
  '.cm-cursor': { borderLeftColor: '#fff' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': { background: '#565b80 !important' },
  '.cm-tooltip': { background: '#20283c', color: '#f2f5ff', border: '1px solid #bdc6dd' },
  '.cm-tooltip-autocomplete ul li[aria-selected]': { background: '#e6dbff', color: '#211333' },
}, { dark: true });
const syntax = HighlightStyle.define([
  { tag: tags.keyword, color: '#ffc1dc' }, { tag: tags.string, color: '#b1e8c8' },
  { tag: [tags.number, tags.bool], color: '#ffe3a2' }, { tag: tags.comment, color: '#bdc6dd' },
  { tag: tags.operator, color: '#e2d5ff' }, { tag: tags.function(tags.variableName), color: '#b4deff' },
]);
const errorMark = Decoration.line({ class: 'py-error-line' });
const errorMarks = (doc: Text, line: number | null) => (line && line <= doc.lines ? Decoration.set([errorMark.range(doc.line(line).from)]) : Decoration.none);
/**
 * Marks set from outside (the error line, the debugger) live in a state field that drops them on any document change in
 * the same transaction, so no stale position is ever mapped through an edit (Relief 17 Oct 16:24 P1: select all + Delete
 * after a debugger Run threw "Position 15 is out of range" from a static decoration set). The player sets them again.
 */
const setMarks = StateEffect.define<{ error: DecorationSet; debug: DecorationSet }>();
export const marksField = StateField.define<{ error: DecorationSet; debug: DecorationSet }>({
  create: () => ({ error: Decoration.none, debug: Decoration.none }),
  update(value, tr) {
    for (const effect of tr.effects) if (effect.is(setMarks)) return effect.value;
    return tr.docChanged ? { error: Decoration.none, debug: Decoration.none } : value;
  },
  provide: field => [EditorView.decorations.from(field, value => value.error), EditorView.decorations.from(field, value => value.debug)],
});
/** The effect that sets both kinds of marks for the document as it is now. */
export const marksFor = (doc: Text, errorLine: number | null, debug: EditorDebug | null | undefined) => setMarks.of({ error: errorMarks(doc, errorLine), debug: debugMarks(doc, debug) });

/** A note at the end of a line: muted, not part of the text (the caret and an edit pass it by). */
class NoteWidget extends WidgetType {
  constructor(readonly text: string) { super(); }
  eq(other: NoteWidget) { return other.text === this.text; }
  toDOM() {
    const note = document.createElement('span');
    // the status line and the console's Steps tab say the same in words, so the notes stay out of the editor's text
    note.className = 'py-note'; note.textContent = this.text; note.setAttribute('aria-hidden', 'true'); note.setAttribute('translate', 'no');
    return note;
  }
  ignoreEvent() { return true; }
}
const nowMark = Decoration.line({ class: 'py-now-line' });
/** The debugger's view of the replay step on screen: the line that runs next and each line's note. */
export interface EditorDebug { line: number | null; notes: ReadonlyMap<number, string> }
/** The debugger's decorations for a document (pure, so a test can build it on a plain EditorState). */
export function debugMarks(doc: Text, debug: EditorDebug | null | undefined) {
  if (!debug) return Decoration.none;
  const marks: Range<Decoration>[] = [];
  if (debug.line && debug.line <= doc.lines) marks.push(nowMark.range(doc.line(debug.line).from));
  for (const [line, text] of debug.notes) if (line >= 1 && line <= doc.lines) marks.push(Decoration.widget({ widget: new NoteWidget(text), side: 1 }).range(doc.line(line).to));
  return Decoration.set(marks, true);
}

export interface PythonEditorHandle { focusLine(line: number): void; /** Focus with the caret where it was (Try again). */ focus?(): void }
export interface PythonEditorProps {
  value: string; onChange: (value: string) => void; onRun: () => void; locale: Locale;
  /** The line of the last Python error, marked until the code changes (the player clears it). */
  errorLine?: number | null; describedBy?: string; disabled?: boolean;
  /** H1: the Run's replay step on screen (null: no replay shown). */
  debug?: EditorDebug | null;
  /** M4: the block a Not yet names (blocks only; it glows amber). */
  notYetLine?: number | null;
  /** Stage mock v2: under the open Task/Hints card (blocks only), so Tab and taps skip it. */
  inert?: boolean;
}

export const PythonEditor = forwardRef<PythonEditorHandle, PythonEditorProps>(function PythonEditor({ value, onChange, onRun, locale, errorLine = null, describedBy, disabled = false, debug = null }, ref) {
  const w = words[locale];
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView | null>(null);
  const editable = useRef(new Compartment()); const label = useRef(new Compartment());
  const [historyAvailable, setHistoryAvailable] = useState({ undo: false, redo: false });
  const callbacks = useRef({ onChange, onRun });
  callbacks.current = { onChange, onRun };
  const attributes = () => EditorView.contentAttributes.of({ 'aria-label': w.editor, ...(describedBy ? { 'aria-describedby': describedBy } : {}), spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' });
  useImperativeHandle(ref, () => ({ focusLine(line: number) {
    const view = editor.current;
    if (!view) return;
    const position = view.state.doc.line(Math.max(1, Math.min(line, view.state.doc.lines))).from;
    view.dispatch({ selection: { anchor: position }, scrollIntoView: true });
    view.focus();
  }, focus() {
    // Relief 27 Oct 12:42: on a phone the editor sits above the fold, so bring it and the caret into view as it takes focus.
    const view = editor.current;
    if (!view) return;
    view.dom.scrollIntoView?.({ block: 'nearest' });
    view.dispatch({ scrollIntoView: true });
    view.focus();
  } }), []);
  useEffect(() => {
    const state = EditorState.create({ doc: value, extensions: [
      lineNumbers(), history(), drawSelection(), highlightActiveLine(), highlightActiveLineGutter(), bracketMatching(), closeBrackets(), python(), indentUnit.of('    '),
      autocompletion(), syntaxHighlighting(syntax), editorTheme, EditorView.lineWrapping,
      label.current.of(attributes()), editable.current.of(EditorView.editable.of(!disabled)), marksField,
      EditorState.transactionFilter.of(transaction => (transaction.newDoc.length > 50000 ? [] : transaction)),
      keymap.of([{ key: 'Mod-Enter', run: () => { callbacks.current.onRun(); return true; } }, ...closeBracketsKeymap, ...completionKeymap, ...defaultKeymap, ...historyKeymap]),
      EditorView.updateListener.of(update => {
        if (update.docChanged) callbacks.current.onChange(update.state.doc.toString());
        if (update.transactions.length) {
          const next = { undo: undoDepth(update.state) > 0, redo: redoDepth(update.state) > 0 };
          setHistoryAvailable(previous => (previous.undo === next.undo && previous.redo === next.redo ? previous : next));
        }
      }),
    ] });
    const view = new EditorView({ parent: host.current!, state });
    editor.current = view;
    return () => { view.destroy(); editor.current = null; };
    // The view is made once; value, the error line, the locale and disabled reach it through the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { const view = editor.current; if (view && view.state.doc.toString() !== value) view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } }); }, [value]);
  useEffect(() => { const view = editor.current; if (view) view.dispatch({ effects: marksFor(view.state.doc, errorLine, debug) }); }, [errorLine, debug, value]);
  // The line that runs next stays in view inside the editor only (scrollIntoView would also scroll the page during auto-play).
  const nowLine = debug?.line ?? null;
  useEffect(() => {
    const view = editor.current;
    if (!view || !nowLine || nowLine > view.state.doc.lines) return;
    const block = view.lineBlockAt(view.state.doc.line(nowLine).from); const box = view.scrollDOM; const pad = 24;
    if (block.top - pad < box.scrollTop) box.scrollTop = Math.max(0, block.top - pad);
    else if (block.bottom + pad > box.scrollTop + box.clientHeight) box.scrollTop = block.bottom + pad - box.clientHeight;
  }, [nowLine]);
  useEffect(() => { editor.current?.dispatch({ effects: editable.current.reconfigure(EditorView.editable.of(!disabled)) }); }, [disabled]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { editor.current?.dispatch({ effects: label.current.reconfigure(attributes()) }); }, [locale, describedBy]);
  const insert = (symbol: string, paired = false) => {
    const view = editor.current;
    if (!view) return;
    // Keep the caret inside pairs, or wrap selected text without losing it.
    const change = paired ? view.state.changeByRange(range => ({
      changes: { from: range.from, to: range.to, insert: symbol[0] + view.state.sliceDoc(range.from, range.to) + symbol[1] },
      range: EditorSelection.range(range.from + 1, range.to + 1),
    })) : view.state.replaceSelection(symbol);
    view.dispatch({ ...change, scrollIntoView: true, annotations: [Transaction.userEvent.of('input'), isolateHistory.of('full')] });
    view.focus();
  };
  const command = (action: (view: EditorView) => boolean, separateEdit = false) => {
    const view = editor.current;
    if (!view) return;
    // One tap is one undo step, even when two indent actions happen quickly.
    if (separateEdit) view.dispatch({ annotations: isolateHistory.of('before') });
    action(view);
    if (separateEdit) view.dispatch({ annotations: isolateHistory.of('after') });
    view.focus();
  };
  return (
    <>
      <div className="python-editor" ref={host} data-error-line={errorLine ?? undefined} data-now-line={debug?.line ?? undefined}/>
      <div className="editor-symbols" role="group" aria-label={w.helpers}>
        <button type="button" aria-label={w.undo} title={w.undo} onClick={() => command(undo)} disabled={disabled || !historyAvailable.undo}>&#8630;</button>
        <button type="button" aria-label={w.redo} title={w.redo} onClick={() => command(redo)} disabled={disabled || !historyAvailable.redo}>&#8631;</button>
        <button type="button" aria-label={w.indent} title={w.indent} disabled={disabled} onClick={() => command(indentMore, true)}>&#8677;</button>
        <button type="button" aria-label={w.outdent} title={w.outdent} disabled={disabled} onClick={() => command(indentLess, true)}>&#8676;</button>
        <button type="button" aria-label={w.parens} title={w.parens} disabled={disabled} onClick={() => insert('()', true)}>()</button>
        <button type="button" aria-label={w.quotes} title={w.quotes} disabled={disabled} onClick={() => insert('""', true)}>&quot;&quot;</button>
        <button type="button" aria-label={w.colon} title={w.colon} disabled={disabled} onClick={() => insert(':')}>:</button>
        <button type="button" aria-label={w.newline} title={w.newline} disabled={disabled} onClick={() => command(insertNewlineAndIndent, true)}>&#8629;</button>
      </div>
    </>
  );
});
