import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { lessonWords, ProseContext } from './components/Prose.tsx';
import { ReplayDialog } from './components/ReplayDialog.tsx';
import { copyFor, type Ctx } from './components/shared.ts';
import { traceCopy } from './copy.ts';
import { drawable, drawPrinted, screenScrolls, type Drawing } from './draw.ts';
import { traceLessons } from './lessons.ts';
import { deriveRounds, lessonLines, states } from './trace-core.ts';
import type { Reason } from './trace-core.ts';
import type { CompiledTrace, Locale, TraceLesson } from './types.ts';

// "Draw it" (the Owner's idea 3, 5 Oct): the replay's Screen on squared paper. Real compiled runs only.
const traceOf = (id: string) => JSON.parse(readFileSync(new URL(`./traces/${id}.trace.json`, import.meta.url), 'utf8')) as CompiledTrace;
const lessonOf = (id: string) => traceLessons.find(lesson => lesson.id === id)!;
/** The drawing as text: a mark, '.' for a space, '_' for an empty cell; '*' after a fresh cell, '|' marks the cursor. */
const picture = ({ rows, cols, cursor }: Drawing) => rows.map((row, r) => Array.from({ length: cols }, (_, c) => {
  const cell = row[c];
  return `${r === cursor.row && c === cursor.col ? '|' : ''}${cell ? (cell.kind === 'space' ? '.' : cell.kind === 'control' ? '?' : cell.ch) : '_'}${cell?.fresh ? '*' : ''}`;
}).join(''));

describe('the squared paper', () => {
  it('one cell per printed character; each line a row; spaces dotted; every row as wide as the widest', () => {
    expect(picture(drawPrinted('B C\nD'))).toEqual(['B.C', 'D|__']);
    expect(drawPrinted('B C\nD').cols).toBe(3);
  });
  it('the cursor: after the last character, on a new row after a newline, and it widens the paper when it must', () => {
    expect(drawPrinted('AB').cursor).toEqual({ row: 0, col: 2 });
    expect(drawPrinted('AB').cols).toBe(3);
    expect(drawPrinted('AB\n').cursor).toEqual({ row: 1, col: 0 });
    expect(picture(drawPrinted('AB\n'))).toEqual(['AB', '|__']);
    expect(drawPrinted('').cursor).toEqual({ row: 0, col: 0 });
  });
  it('the characters this step printed are fresh, counted from the end (a newline is not a cell)', () => {
    expect(picture(drawPrinted('A B C ', 2))).toEqual(['A.B.C*.*|_']);
    expect(picture(drawPrinted('AB\nC', 3))).toEqual(['AB*', 'C*|_']);
    expect(picture(drawPrinted('AB', 0))).toEqual(['AB|_']);
    expect(picture(drawPrinted('AB', 99))).toEqual(['A*B*|_']);
    expect(picture(drawPrinted('AB', -1))).toEqual(['AB|_']);
  });
  it('a tab moves to the next stop of 8 with spaces; a carriage return is left out; a control character is a dot', () => {
    expect(picture(drawPrinted('ab\tc'))).toEqual(['ab......c|_']);
    expect(drawPrinted('\t').rows[0]).toHaveLength(8);
    expect(picture(drawPrinted('a\r\nb'))).toEqual(['a_', 'b|_']);
    expect(picture(drawPrinted('a\u0001b'))).toEqual(['a?b|_']);
  });
  it('every lesson’s whole output draws exactly the lines the computer prints', () => {
    for (const lesson of traceLessons) {
      const { stdout } = traceOf(lesson.id); const drawing = drawPrinted(stdout);
      const rows = drawing.rows.map(row => row.map(cell => cell.ch).join(''));
      expect(rows, lesson.id).toEqual(stdout.replace(/\r/g, '').split('\n').map(line => line.replace(/\t/g, '        ')));
    }
  });
});

describe('which lessons offer it', () => {
  it('every lesson of the "Nested loops and patterns" module, and no other', () => {
    const offered = traceLessons.filter(drawable).map(lesson => lesson.id);
    expect(offered).toEqual(traceLessons.filter(lesson => lesson.module === 'posn-nested-loops').map(lesson => lesson.id));
    expect(offered).toHaveLength(20);
    for (const id of ['posn-2564-q3', 'posn-2563-q3', 'posn-2567m-q5']) expect(offered, id).toContain(id);
    for (const id of ['posn-2560-q1', 'posn-2567m-q6', 'posn-2564-q2']) expect(offered, id).not.toContain(id);
  });
});

function replay(use: TraceLesson, at: number, { drawn = false, toggle = true, locale = 'en' as Locale, limit = Number.POSITIVE_INFINITY, reason = 'all' as Reason } = {}) {
  const run = traceOf(use.id); const code = lessonLines(use);
  const ctx: Ctx = { id: use.id, locale, t: copyFor(locale, use), lesson: use, trace: run, rounds: deriveRounds(run, use.table, code), memory: states(run), code };
  return renderToStaticMarkup(createElement(ProseContext.Provider, { value: { locale, words: lessonWords(use, run, code), learner: '' } },
    createElement(ReplayDialog, { ctx, gate: { limit: Math.min(limit, run.steps.length), reason }, start: at, open: reason !== 'all', trap: 'ok', mine: [], flag: null, drawn, onDraw: toggle ? () => undefined : undefined,
      onTrap: () => undefined, onWatched: () => undefined, onClose: () => undefined })));
}
const screen = (html: string) => html.match(/<div class="trace-screen-box">[\s\S]*?<\/output>(?:<p class="trace-help">[^<]*<\/p>)?<\/div>/)?.[0] ?? '';
const cells = (html: string) => [...html.matchAll(/<span class="trace-draw-cell" data-kind="([a-z]+)"( data-fresh="true")?( data-cursor="true")?>([^<]*)<\/span>/g)]
  .map(([, kind, fresh, cursor, ch]) => `${cursor ? '|' : ''}${kind === 'space' ? '.' : kind === 'empty' ? '_' : ch}${fresh ? '*' : ''}`);

describe('in Computer’s turn', () => {
  const q3 = lessonOf('posn-2564-q3'); const run = traceOf(q3.id); const total = run.steps.length;
  const firstOut = run.steps.findIndex(step => step.out) + 1;
  it('the toggle sits beside "Screen", pressed or not, with its icon hidden; the text alone until it is on', () => {
    const off = screen(replay(q3, firstOut));
    expect(off).toContain(`<button type="button" class="trace-btn" aria-pressed="false"><svg`);
    expect(off).toContain(`<span>${traceCopy.en.drawIt}</span></button>`);
    expect(off).not.toContain('trace-draw');
    expect(off, 'not drawn: the text wraps, nothing to scroll, no tab stop').toContain(`<output class="trace-screen" aria-labelledby="${q3.id}-screen">`);
    expect(screen(replay(q3, firstOut, { drawn: true }))).toContain('aria-pressed="true"');
    expect(screen(replay(q3, firstOut, { locale: 'th' }))).toContain(`<span>${traceCopy.th.drawIt}</span>`);
  });
  it('on: the same characters on squared paper, hidden from screen readers, which keep the text; the legend under it', () => {
    const html = screen(replay(q3, total, { drawn: true }));
    // A tab stop named "Screen" while drawn, since the paper may scroll sideways on a phone (Relief's 12:23 item 2).
    expect(html).toContain(`<output class="trace-screen" data-drawn="" tabindex="0" aria-labelledby="${q3.id}-screen">`);
    expect(html).toMatch(/<span translate="no" lang="en" dir="ltr" class="trace-sr">B C D E ↵/);
    expect(html).toContain('<span class="trace-draw" aria-hidden="true" translate="no" style="--cols:8">');
    expect(cells(html).join('')).toBe('B.C.D.E.C.D.E.F.D.E.F.G.E.F.G.H.F.G.H.I.|________');
    expect(html).toContain(`<p class="trace-help">${traceCopy.en.drawLegend}</p>`);
  });
  it('step by step: only what is printed so far, with this step’s characters highlighted', () => {
    const html = screen(replay(q3, firstOut, { drawn: true }));
    const out = run.steps[firstOut - 1]!.out!;
    expect(cells(html).filter(cell => cell.endsWith('*')).map(cell => cell.replace('|', '').replace('*', ''))).toEqual([...out].map(ch => (ch === ' ' ? '.' : ch)));
    expect(cells(html).join('')).not.toContain('C');
  });
  it('never past the gate: before a pass the paper holds what the replay may show, never the whole output', () => {
    const limit = firstOut + 3;
    const gated = replay(q3, total, { drawn: true, limit, reason: 'hint1' });
    const shown = run.steps.slice(0, limit).map(step => step.out ?? '').join('');
    expect(cells(screen(gated)).filter(cell => !cell.startsWith('_') && !cell.startsWith('|_')).length).toBe(shown.replace(/\n/g, '').length);
    expect(run.stdout.replace(/\s/g, '').length).toBeGreaterThan(shown.replace(/\s/g, '').length);
  });
  it('nothing printed yet: the words, no paper; a lesson outside the module or a player without the toggle: no button', () => {
    const before = screen(replay(q3, 0, { drawn: true }));
    expect(before).toContain(traceCopy.en.nothingPrinted);
    expect(before).not.toContain('trace-draw');
    const loops = lessonOf('posn-2560-q1');
    expect(screen(replay(loops, traceOf(loops.id).steps.length, { drawn: true }))).not.toMatch(/aria-pressed|trace-draw/);
    expect(screen(replay(q3, total, { drawn: true, toggle: false }))).not.toMatch(/aria-pressed|trace-draw/);
  });
});

describe('the player keeps it between replays, never saved; the styles', () => {
  const player = readFileSync(new URL('./TracePlayground.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  it('one state in the player, handed to every replay', () => {
    expect(player).toContain('const [drawn, setDrawn] = useState(false);');
    expect(player).toContain('drawn={drawn} onDraw={() => setDrawn(value => !value)}');
    expect(player.match(/setDrawn/g)).toHaveLength(2);
  });
  it('a space is dotted, a fresh cell filled, the cursor a thick dashed edge, never colour alone; the paper scrolls inside the screen only', () => {
    expect(css).toContain('.trace-draw-cell[data-kind=space]{border-style:dotted;');
    expect(css).toContain('.trace-draw-cell[data-cursor]{border:2px dashed #b9c8ff}');
    expect(css).toContain('.trace-screen[data-drawn]{overflow-x:auto}');
    expect(css).toContain('grid-template-columns:auto repeat(var(--cols),minmax(14px,1.75em))');
  });
  it('a space this step printed stays dotted: the fresh rule fills the cell and never sets the edge’s style', () => {
    expect(css).toContain('.trace-draw-cell[data-fresh]{background:#3d4f8a;border-color:#b9c8ff}');
    const fresh = css.match(/\.trace-draw-cell\[data-fresh\]\{[^}]*\}/g)!;
    expect(fresh).toHaveLength(1);
    expect(fresh[0]).not.toMatch(/border-style|border:/);
  });
  it('the paper is never wider than the screen, so its cells shrink toward 14 px before it scrolls (Relief’s 12:23 item 2)', () => {
    const rule = css.match(/\.trace-draw\{[^}]*\}/)![0];
    expect(rule).toContain('width:max-content;max-width:100%;');
    expect(rule).not.toContain('max-width:none');
    // The screen box is a grid item of the replay's state column: without min-width:0 its automatic minimum is the
    // paper's full width, which widens the column, so max-width:100% never bites (the 12:23 re-review's P2).
    expect(css).toContain('.trace-screen-box{display:grid;gap:4px;min-width:0}');
    expect(css).toContain('.trace-replay-state{display:grid;gap:12px;align-content:start;min-width:0}');
  });
});

describe('the legend names each cell by how it looks (Relief’s 12:23 item 1)', () => {
  it('English: a dotted edge, shaded, a thick dashed edge; no "outlined" (every cell has an edge), no "filled" (every printed square holds a character)', () => {
    expect(traceCopy.en.drawLegend).toBe('Each square holds one printed character. Squares with dotted edges are spaces; shaded squares were just printed; the square with the thick dashed edge is where the next character goes.');
    expect(traceCopy.en.drawLegend).not.toMatch(/outlined|highlighted|filled/);
  });
  it('Thai: ขอบจุด is a space, ระบายสี was just printed, ขอบประหนา is the next cell; เส้นประ never names the space again', () => {
    expect(traceCopy.th.drawLegend).toBe('หนึ่งช่องคือหนึ่งตัวอักษรที่พิมพ์ ช่องขอบจุดคือเว้นวรรค ช่องที่ระบายสีเพิ่งพิมพ์ออกมา และช่องขอบประหนาคือตำแหน่งของตัวถัดไป');
    expect(traceCopy.th.drawLegend).not.toMatch(/เส้นประคือ|ที่มีกรอบ|ไฮไลต์/);
  });
  it('the Thai legend is under the drawn screen in a Thai replay', () => {
    const q3 = lessonOf('posn-2564-q3');
    expect(screen(replay(q3, traceOf(q3.id).steps.length, { drawn: true, locale: 'th' }))).toContain(`<p class="trace-help">${traceCopy.th.drawLegend}</p>`);
  });
});

describe('the drawn screen’s own keys', () => {
  const wide = { scrollWidth: 600, clientWidth: 320 }; const fits = { scrollWidth: 320, clientWidth: 320 };
  it('scrolls itself with plain left and right only, and only while it is wider than it shows', () => {
    for (const key of ['ArrowLeft', 'ArrowRight']) expect(screenScrolls(key, false, wide), key).toBe(true);
    // Browsers scroll Home and End up and down, never sideways: they stay the replay's Start and End.
    for (const key of ['Home', 'End', 'PageUp', 'PageDown', 'ArrowUp', ' ']) expect(screenScrolls(key, false, wide), key).toBe(false);
    expect(screenScrolls('ArrowRight', true, wide), 'Shift+right stays "Finish this loop"').toBe(false);
    expect(screenScrolls('ArrowLeft', true, wide), 'Shift+left stays the replay’s').toBe(false);
    expect(screenScrolls('ArrowRight', false, fits), 'nothing to scroll: the replay steps as before').toBe(false);
    expect(screenScrolls('ArrowRight', false, null), 'focus elsewhere').toBe(false);
  });
  it('the replay asks it before its step keys, with Shift', () => {
    const dialog = readFileSync(new URL('./components/ReplayDialog.tsx', import.meta.url), 'utf8');
    expect(dialog).toContain("if (target.closest('input, textarea, select') || screenScrolls(event.key, event.shiftKey, target.closest<HTMLElement>('.trace-screen[data-drawn]'))) return;");
  });
});
