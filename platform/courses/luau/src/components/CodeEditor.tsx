import { playgroundCopy } from '../copy';
import type { Language } from '../types';
import { useEffect, useRef } from 'react';
import { EditorState, StateEffect, StateField } from '@codemirror/state';
import { Decoration, EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, type DecorationSet } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { StreamLanguage, syntaxHighlighting, HighlightStyle, bracketMatching } from '@codemirror/language';
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap, acceptCompletion } from '@codemirror/autocomplete';
import type { CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import { lua } from '@codemirror/legacy-modes/mode/lua';
import { tags } from '@lezer/highlight';

// Curated Roblox/Luau API surface this lab supports, offered as Tab-completions.
const API_TOKENS: { label: string; type: string; detail?: string }[] = [
  { label: 'WaitForChild', type: 'method', detail: 'find a child (waits)' },
  { label: 'FindFirstChild', type: 'method', detail: 'find a child or nil' },
  { label: 'GetChildren', type: 'method', detail: 'list children' },
  { label: 'Transparency', type: 'property', detail: '0 visible … 1 invisible' },
  { label: 'CanCollide', type: 'property', detail: 'solid true / ghost false' },
  { label: 'Color', type: 'property' }, { label: 'Color3', type: 'class' }, { label: 'fromRGB', type: 'method', detail: 'Color3.fromRGB(r, g, b)' },
  { label: 'workspace', type: 'variable' }, { label: 'game', type: 'variable' }, { label: 'Workspace', type: 'variable' },
  { label: 'Bridge', type: 'variable' }, { label: 'Platform', type: 'variable' }, { label: 'Platform2', type: 'variable' }, { label: 'Gate', type: 'variable' },
  { label: 'print', type: 'function' },
  ...['local', 'function', 'end', 'then', 'else', 'elseif', 'return', 'true', 'false', 'nil', 'for', 'while', 'do'].map(label => ({ label, type: 'keyword' })),
];
const RESERVED = new Set(API_TOKENS.map(t => t.label));
// Suggest API tokens plus identifiers the student has already declared (their own variables/functions).
function luauComplete(context: CompletionContext): CompletionResult | null {
  const word = context.matchBefore(/[A-Za-z_]\w*/);
  if (!word || (word.from === word.to && !context.explicit)) return null;
  const text = context.state.doc.toString();
  const declared = new Set<string>();
  for (const m of text.matchAll(/\b(?:local\s+(?:function\s+)?|function\s+)([A-Za-z_]\w*)/g)) declared.add(m[1]);
  for (const m of text.matchAll(/\bfor\s+([A-Za-z_]\w*)/g)) declared.add(m[1]);
  const options = [
    ...API_TOKENS,
    ...[...declared].filter(name => !RESERVED.has(name) && name !== word.text).map(label => ({ label, type: 'variable', detail: 'your variable' })),
  ];
  return { from: word.from, options, validFor: /^[A-Za-z_]\w*$/ };
}

const theme = EditorView.theme({
  '&': { height: '100%', background: 'transparent', color: '#FEC8D2', fontSize: '16px' },
  '.cm-scroller': { fontFamily: '"Cascadia Code", Consolas, monospace', lineHeight: '1.55', overflow: 'auto' },
  '.cm-content': { padding: '18px 0', caretColor: '#D14673' },
  '.cm-gutters': { background: 'transparent', border: 'none', color: '#B89AA3', paddingRight: '13px', paddingLeft: '9px' },
  '.cm-line': { padding: '0 16px 0 6px' },
  '.cm-activeLine, .cm-activeLineGutter': { background: '#FEC8D20f' },
  // The replay's line: a tint and a bar down its left edge, so the line shows by shape as well as colour.
  '.cm-replay-line': { background: '#D146732e', boxShadow: 'inset 4px 0 0 #D14673' },
  '&.cm-focused': { outline: '2px solid #D1467399', outlineOffset: '-2px' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': { background: '#D1467340 !important' },
  '.cm-cursor': { borderLeftColor: '#D14673' },
  '.cm-tooltip.cm-tooltip-autocomplete': { background: '#19111E', border: '2px solid #D14673', boxShadow: '4px 4px 0 #0A060C' },
  '.cm-tooltip-autocomplete > ul': { fontFamily: '"VT323", Consolas, monospace', fontSize: '16px', maxHeight: '11em' },
  '.cm-tooltip-autocomplete > ul > li': { color: '#FEC8D2', padding: '3px 8px' },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': { background: '#D14673', color: '#19111E' },
  '.cm-completionDetail': { color: '#B89AA3', fontStyle: 'normal', marginLeft: '10px' },
  '.cm-tooltip-autocomplete > ul > li[aria-selected] .cm-completionDetail': { color: '#19111E' },
}, { dark: true });
const syntax = HighlightStyle.define([
  { tag: tags.keyword, color: '#ff9fbb' },
  { tag: tags.comment, color: '#B89AA3', fontStyle: 'italic' },
  { tag: [tags.number, tags.bool], color: '#B89AA3' },
  { tag: tags.string, color: '#E5AFBA' },
  { tag: tags.function(tags.variableName), color: '#FEC8D2' },
  { tag: tags.operator, color: '#A4848D' },
]);

// A symbol key that takes the keyboard's focus comes into the strip whole, its ring with it (the keys' scroll-margin-inline):
// on a phone the strip is wider than its box, and Tab left a key shown in part with its ring cut (Relief's 3 Oct 17:37 P3).
// Only the keyboard's: a tap or a click focuses the key on the press, and a strip moved then takes the key from under the
// finger before the release, so the press types nothing (Relief's 20:45 check).
function hasKeyboardFocus(key: { matches: (selector: string) => boolean }) {
  try { return key.matches(':focus-visible'); } catch { return false; } // a browser without :focus-visible throws on it
}
export function bringKeyIntoView(key: { matches: (selector: string) => boolean; scrollIntoView: (options: ScrollIntoViewOptions) => void }) {
  if (hasKeyboardFocus(key)) key.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

// "Watch it build": the line behind the replay's step, as a read-only decoration. Setting it is a transaction with an
// effect only: no change to the text or the selection, no scroll and no focus. An edit clears it.
export const setReplayLine = StateEffect.define<number | null>();
const replayLineMark = Decoration.line({ class: 'cm-replay-line' });
export const replayLine = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(lines, transaction) {
    for (const effect of transaction.effects) if (effect.is(setReplayLine)) {
      const line = effect.value, doc = transaction.state.doc;
      return line !== null && Number.isInteger(line) && line >= 1 && line <= doc.lines ? Decoration.set([replayLineMark.range(doc.line(line).from)]) : Decoration.none;
    }
    return transaction.docChanged ? Decoration.none : lines;
  },
  provide: field => EditorView.decorations.from(field),
});

export function CodeEditor({ value, onChange, onRun, label, locale = 'th', highlightLine = null }: { value: string; onChange: (s: string) => void; onRun: () => void; label: string; locale?: Language; highlightLine?: number | null }) {
  const t = playgroundCopy[locale];
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView | null>(null);
  const callbacks = useRef({ onChange, onRun });
  callbacks.current = { onChange, onRun };
  useEffect(() => {
    const view = new EditorView({
      parent: host.current!,
      state: EditorState.create({ doc: value, extensions: [
        lineNumbers(), history(), drawSelection(), highlightActiveLine(), highlightActiveLineGutter(), bracketMatching(), EditorView.lineWrapping,
        closeBrackets(), autocompletion({ override: [luauComplete], icons: false }),
        StreamLanguage.define(lua), syntaxHighlighting(syntax), theme, replayLine,
        EditorView.contentAttributes.of({ 'aria-label': label, 'aria-describedby': 'editor-help', spellcheck: 'false' }),
        keymap.of([{ key: 'Mod-Enter', run: () => { callbacks.current.onRun(); return true; } }, { key: 'Tab', run: acceptCompletion }, ...closeBracketsKeymap, ...completionKeymap, ...defaultKeymap, ...historyKeymap]),
        EditorView.updateListener.of(update => { if (update.docChanged) callbacks.current.onChange(update.state.doc.toString()); }),
      ] }),
    });
    editor.current = view;
    return () => { view.destroy(); editor.current = null; };
  }, []);
  useEffect(() => {
    const view = editor.current;
    if (view && view.state.doc.toString() !== value) view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } });
  }, [value]);
  useEffect(() => { editor.current?.contentDOM.setAttribute('aria-label', label); }, [label]);
  useEffect(() => { editor.current?.dispatch({ effects: setReplayLine.of(highlightLine) }); }, [highlightLine]);
  return <><div className="editor-host" ref={host} /><div className="code-keys" aria-label={t.symbols}>{['    ', '(', ')', '.', '=', '"', ':', '[', ']', '\n'].map(symbol=><button type="button" key={symbol} onFocus={event=>bringKeyIntoView(event.currentTarget)} aria-label={symbol==='    '?t.indent:symbol==='\n'?t.newline:`${t.insert} ${symbol}`} onClick={()=>{const view=editor.current;if(view){view.dispatch(view.state.replaceSelection(symbol));view.focus();}}}>{symbol==='    '?'⇥':symbol==='\n'?'↵':symbol}</button>)}</div></>;
}
