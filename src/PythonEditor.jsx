import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { EditorState, EditorSelection, Transaction } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, undo, redo, undoDepth, redoDepth, indentMore, indentLess, insertNewlineAndIndent, isolateHistory } from '@codemirror/commands';
import { syntaxHighlighting, HighlightStyle, bracketMatching, indentUnit } from '@codemirror/language';
import { python } from '@codemirror/lang-python';
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import { tags } from '@lezer/highlight';

const completions = ['display','clear','print_data','play_sound','light_on','light_off','light_color','move','turn','run','stop_moving','is_pressed','get_US_distance','read_LTS','is_on_line','camera_on','camera_off','detect_color'].map(label => ({ label, type: 'function', detail: 'Buggy practice API' }));
const editorTheme = EditorView.theme({
  '&': { backgroundColor: '#171b2b', color: '#f2f5ff', fontSize: '16px' },
  '.cm-scroller': { fontFamily: 'Consolas, monospace', lineHeight: '1.8', overflow: 'auto', minHeight: '340px', maxHeight: '560px' },
  '.cm-content': { padding: '16px 0', caretColor: '#ffffff' },
  '.cm-gutters': { background: '#171b2b', color: '#bdc6dd', border: 'none', paddingRight: '8px' },
  '.cm-line': { padding: '0 16px 0 8px' },
  '.cm-activeLine, .cm-activeLineGutter': { background: '#ffffff0d' },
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

export default forwardRef(function PythonEditor({ value, onChange, onRun, footerAction }, ref) {
  const host = useRef(null);
  const editor = useRef(null);
  const [historyAvailable, setHistoryAvailable] = useState({ undo: false, redo: false });
  const callbacks = useRef({ onChange, onRun });
  callbacks.current = { onChange, onRun };
  useImperativeHandle(ref, () => ({ focusLine(line) {
    const view = editor.current;
    if (!view) return;
    const position = view.state.doc.line(Math.max(1, Math.min(line, view.state.doc.lines))).from;
    view.dispatch({ selection: { anchor: position }, scrollIntoView: true });
    view.focus();
  } }), []);
  useEffect(() => {
    const view = new EditorView({ parent: host.current, state: EditorState.create({ doc: value, extensions: [
      lineNumbers(), history(), drawSelection(), highlightActiveLine(), highlightActiveLineGutter(), bracketMatching(), closeBrackets(), python(), indentUnit.of('    '),
      autocompletion({ override: [context => { const word = context.matchBefore(/[A-Za-z_]\w*/); return word && (word.from !== word.to || context.explicit) ? { from: word.from, options: completions } : null; }] }),
      syntaxHighlighting(syntax), editorTheme, EditorView.lineWrapping,
      EditorView.contentAttributes.of({ 'aria-label': 'Python code editor', 'aria-describedby': 'studio-editor-help', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }),
      EditorState.transactionFilter.of(transaction => transaction.newDoc.length > 50000 ? [] : transaction),
      keymap.of([{ key: 'Mod-Enter', run: () => { callbacks.current.onRun(); return true; } }, ...closeBracketsKeymap, ...completionKeymap, ...defaultKeymap, ...historyKeymap]),
      EditorView.updateListener.of(update => {
        if (update.docChanged) callbacks.current.onChange(update.state.doc.toString());
        if (update.transactions.length) {
          const next = { undo: undoDepth(update.state) > 0, redo: redoDepth(update.state) > 0 };
          setHistoryAvailable(previous => previous.undo === next.undo && previous.redo === next.redo ? previous : next);
        }
      }),
    ] }) });
    editor.current = view;
    return () => { view.destroy(); editor.current = null; };
  }, []);
  useEffect(() => { const view = editor.current; if (view && view.state.doc.toString() !== value) view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } }); }, [value]);
  const insert = (symbol, paired = false) => {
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
  const command = (action, separateEdit = false) => {
    const view = editor.current;
    if (!view) return;
    // One tap is one undo step, even when two indent actions happen quickly.
    if (separateEdit) view.dispatch({ annotations: isolateHistory.of('before') });
    action(view);
    if (separateEdit) view.dispatch({ annotations: isolateHistory.of('after') });
    view.focus();
  };
  const helpers = <div className="editor-symbols" role="group" aria-label="Code helpers">
    <button type="button" aria-label="Undo" title="Undo" onClick={() => command(undo)} disabled={!historyAvailable.undo}>&#8630;</button>
    <button type="button" aria-label="Redo" title="Redo" onClick={() => command(redo)} disabled={!historyAvailable.redo}>&#8631;</button>
    <button type="button" aria-label="Indent" title="Indent" onClick={() => command(indentMore, true)}>&#8677;</button>
    <button type="button" aria-label="Outdent" title="Outdent" onClick={() => command(indentLess, true)}>&#8676;</button>
    <button type="button" aria-label="Parentheses" title="Parentheses" onClick={() => insert('()', true)}>()</button>
    <button type="button" aria-label="Quotes" title="Quotes" onClick={() => insert('""', true)}>&quot;&quot;</button>
    <button type="button" aria-label="Colon" title="Colon" onClick={() => insert(':')}>:</button>
    <button type="button" aria-label="New line" title="New line" onClick={() => command(insertNewlineAndIndent, true)}>&#8629;</button>
  </div>;
  return <><div className="python-editor" ref={host} />{footerAction ? <div className="editor-bottom-bar">{helpers}<div className="editor-run-action">{footerAction}</div></div> : helpers}</>;
});
