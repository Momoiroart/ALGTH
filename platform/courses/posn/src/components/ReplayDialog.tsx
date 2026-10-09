// "Computer's turn": a native modal that replays the recorded MSVC run step by step, never past the
// current gate (example, hints, the learner's own paper, or everything after a pass / Show one answer).
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronsRight, CircleCheck, CircleX, Grid3x3, IterationCw, Pause, Play, SkipBack, SkipForward, StepBack, StepForward, X } from 'lucide-react';
import { BOX } from '../box.ts';
import { nameList } from '../copy.ts';
import { loopJump, replayKey } from '../jumps.ts';
import { drawable, drawPrinted, screenOverflows, screenScrolls, type Drawing } from '../draw.ts';
import { checkLamp, narrate, roundOf } from '../narrate.ts';
import { belowZero, boxBeforeLastRow, fill, isCharVar, lines, literal, norm, reach, rowLoop, seekTarget, show, type Reason } from '../trace-core.ts';
import type { CValue, Worksheet } from '../types.ts';
import { CodeView } from './CodeView.tsx';
import { ComputerTable } from './ComputerTable.tsx';
import { PatternStrips } from './PatternStrips.tsx';
import { Boxed, Prose } from './Prose.tsx';
import { compilerName, longCode, type Ctx, type PlayerCopy } from './shared.ts';
import { MEDIUM, useMedia, WIDE } from './useMedia.ts';

/**
 * The note where the replay pauses. cut: the free replay stops before the example row's last step (reach); boxEarly:
 * the box's stop comes before the last row (an inner loop's bound). Relief's 01:40 and 08:28 P3s.
 */
const pauseReason = (t: PlayerCopy, reason: Exclude<Reason, 'all'>, where: { cut: boolean; boxEarly: boolean }) =>
  reason === 'example' ? (where.cut ? t.pausedExampleCut : t.pausedExample) : reason === 'hint1' ? t.pausedHint1 : reason === 'hint2' ? t.pausedHint2
    : reason === 'box' ? (where.boxEarly ? t.pausedBoxEarly : t.pausedBox) : reason === 'early' ? t.pausedEarly : reason === 'match' ? t.pausedMatch : t.pausedPaper;

/**
 * A char below 32 prints no letter (2566m Q5's ch_print is char 0 until line 12 runs), so a memory box shows its C
 * escape as code (\0, \n) and a screen reader hears "no letter (0)". Display only: show() and the marking are unchanged.
 */
const ESCAPES: Record<number, string> = { 0: '\\0', 7: '\\a', 8: '\\b', 9: '\\t', 10: '\\n', 11: '\\v', 12: '\\f', 13: '\\r' };
const isControl = (value: CValue | undefined): value is { t: 'char'; v: number } => value?.t === 'char' && value.v < 32;
const ControlChar = ({ t, code }: { t: PlayerCopy; code: number }) => (
  <><code translate="no" lang="en" dir="ltr" aria-hidden="true">{ESCAPES[code] ?? `\\x${code.toString(16).padStart(2, '0')}`}</code><span className="trace-sr">{fill(t.controlChar, { code })}</span></>
);
/**
 * "Draw it": the printed characters on squared paper, numbered rows and columns, every row as wide as the widest (the
 * cells nothing was printed in stay empty). Decoration for sighted learners: the Screen's text is what assistive
 * technology reads.
 */
function DrawGrid({ drawing }: { drawing: Drawing }) {
  const { rows, cols, cursor } = drawing;
  const columns = Array.from({ length: cols }, (_, c) => c);
  return (
    <span className="trace-draw" aria-hidden="true" translate="no" style={{ '--cols': cols } as CSSProperties}>
      <span className="trace-draw-corner"/>
      {columns.map(c => <span key={`c${c}`} className="trace-draw-num">{c + 1}</span>)}
      {rows.map((row, r) => [
        <span key={`r${r}`} className="trace-draw-num">{r + 1}</span>,
        ...columns.map(c => {
          const cell = row[c]; const here = r === cursor.row && c === cursor.col;
          return <span key={`${r}-${c}`} className="trace-draw-cell" data-kind={cell?.kind ?? 'empty'} data-fresh={cell?.fresh || undefined} data-cursor={here || undefined}>
            {cell?.kind === 'mark' ? cell.ch : cell?.kind === 'control' ? '·' : ''}
          </span>;
        }),
      ])}
    </span>
  );
}

/** A template with its one {key} filled by a node (fill() fills text only). */
const fillNode = (template: string, key: string, node: ReactNode) => {
  const [head, ...tail] = template.split(`{${key}}`);
  return <>{head}{node}{tail.join(`{${key}}`)}</>;
};

export function ReplayDialog({ ctx, gate, start, open, trap, mine, flag, drawn = false, onDraw, onTrap, onWatched, onClose }: {
  ctx: Ctx; gate: { limit: number; reason: Reason }; start: number;
  /** Not yet passed or revealed: no total, quiz stops apply. */
  open: boolean; trap: Worksheet['trap']; mine: string[][]; flag: { round: number; col: number } | null;
  /** "Draw it" on (the player keeps it between replays) and its toggle; only for a drawable lesson. */
  drawn?: boolean; onDraw?: () => void;
  onTrap: (value: 'ok' | 'shown') => void; onWatched: () => void; onClose: () => void;
}) {
  const { id, t, lesson, trace, rounds, memory, code, locale } = ctx; const table = lesson.table; const total = trace.steps.length;
  const ref = useRef<HTMLDialogElement>(null); const quizRef = useRef<HTMLInputElement>(null); const nextRef = useRef<HTMLButtonElement>(null);
  const [at, setAt] = useState(() => Math.max(0, Math.min(start, gate.limit)));
  const [playing, setPlaying] = useState(false); const [stopped, setStopped] = useState(false);
  const [guess, setGuess] = useState(''); const [wrong, setWrong] = useState(false); const [solved, setSolved] = useState('');
  const [allLines, setAllLines] = useState(false);
  // Phone: a code window and the computer's table folded; tablet: all code, table open; wide: a third column for the table.
  const medium = useMedia(MEDIUM); const wide = useMedia(WIDE);
  const watched = useRef(false);

  const stop = open && trap === '' ? lesson.quiz.find(quiz => quiz.at === at && quiz.at < gate.limit) : undefined;
  const canNext = at < gate.limit && !stop;
  useEffect(() => { const dialog = ref.current; if (dialog && !dialog.open) dialog.showModal(); }, []);
  useEffect(() => {
    if (!playing) return;
    if (!canNext) { setPlaying(false); setStopped(true); return; }
    const timer = setTimeout(() => setAt(value => value + 1), 900);
    return () => clearTimeout(timer);
  }, [playing, at, canNext]);
  useEffect(() => { if (!watched.current && gate.reason === 'all' && at === total) { watched.current = true; onWatched(); } }, [at, gate.reason, total, onWatched]);
  useEffect(() => { if (stop) quizRef.current?.focus(); }, [stop]);
  // Phone: the code window sits above the state, and the quiz focus scrolls the body down past it. Once no quiz stop is
  // showing, each step (and the step after Check / Show me) brings the running line back into view, with the lines
  // around it (scroll-margin in trace.css). A no-op while it is already in view. Only the body scrolls, and only up or
  // down: scrollIntoView would also scroll the code box sideways and undo CodeView's scroll to the running part.
  useEffect(() => {
    if (medium || stop) return;
    const body = ref.current?.querySelector<HTMLElement>('.trace-replay-body');
    const line = body?.querySelector<HTMLElement>('.trace-replay-code li[aria-current="step"]');
    if (!body || !line) return;
    const margin = parseFloat(getComputedStyle(line).scrollMarginTop) || 0;
    const view = body.getBoundingClientRect(); const box = line.getBoundingClientRect();
    if (box.top - margin < view.top) body.scrollTop -= view.top - (box.top - margin);
    else if (box.bottom + margin > view.bottom) body.scrollTop += Math.min(box.bottom + margin - view.bottom, box.top - margin - view.top);
  }, [at, stop, medium]);

  const go = (target: number) => { setPlaying(false); setStopped(false); setSolved(''); setWrong(false); setGuess(''); setAt(Math.max(0, Math.min(target, gate.limit))); };
  // Forward jumps (End, Go to the pause, the slider) land on an unanswered quiz stop instead of passing it.
  const seek = (target: number) => go(seekTarget(at, target, gate.limit, lesson.quiz.map(quiz => quiz.at), open && trap === ''));
  const next = () => { if (canNext) go(at + 1); };
  const back = () => go(at - 1);
  const nextRound = () => {
    if (!canNext) return;
    const round = rounds.rows.find(row => row.start >= at);
    const target = Math.min(round ? round.start + 1 : gate.limit, gate.limit);
    const quiz = open && trap === '' ? lesson.quiz.find(item => item.at >= at && item.at < target) : undefined;
    go(quiz ? quiz.at : target);
  };
  // Reverse search: the ES2022 lib has no findLast.
  const previousRound = () => go([...rounds.rows].reverse().find(row => row.start < at - 1)?.start ?? 0);
  const togglePlay = () => {
    if (playing) { setPlaying(false); setStopped(true); return; }
    if (canNext) { setStopped(false); setSolved(''); setPlaying(true); }
  };
  // E7: "Finish this loop" plays the rest of the running inner loop, through seek() like End (null: no button).
  const loop = loopJump(lesson, trace, code, at);
  const loopTo = loop?.to ?? null; const canLoop = canNext && loopTo !== null;
  const finishLoop = () => { if (canNext && loopTo !== null) seek(loopTo); };
  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest('input, textarea, select') || screenScrolls(event.key, event.shiftKey, target.closest<HTMLElement>('.trace-screen[data-drawn]'))) return;
    const act = replayKey(event.key, event.shiftKey && !!loop, {
      next, back, nextRound, previousRound, finishLoop, start: () => go(0), end: () => seek(gate.limit),
    });
    if (act) { event.preventDefault(); act(); }
  };

  const step = at > 0 ? trace.steps[at - 1] : null;
  const now = at > 0 ? memory[at - 1] : {}; const prev = at > 1 ? memory[at - 2] : {};
  const r = at > 0 ? roundOf(rounds, at - 1) : -1;
  const sentence = step ? narrate(lesson, trace, rounds, at - 1, locale, memory) : t.beforeStart;
  const printed = trace.steps.slice(0, at).map(item => item.out ?? '').join('');
  // Idea 3: the same printed text on squared paper (draw.ts); this step's own characters are highlighted.
  const canDraw = drawable(lesson) && !!onDraw; const drawing = canDraw && drawn && printed ? drawPrinted(printed, [...(step?.out ?? '')].length) : null;
  // The drawn Screen is a tab stop only while its paper is wider than it shows (Relief's 15:15 P3 5): measured after each
  // step that prints, and again whenever the Screen changes size (a resize, a turned tablet, the layout around it).
  const screenRef = useRef<HTMLOutputElement>(null); const [screenWide, setScreenWide] = useState(false);
  const drawnText = drawing ? printed : null;
  useLayoutEffect(() => {
    const box = screenRef.current;
    if (drawnText === null || !box) return; // not drawn: no stop whatever was measured (tabIndex below)
    const measure = () => setScreenWide(screenOverflows(box));
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [drawnText]);
  // The latest checked condition (the table's loop, another loop or an if), labelled by its role.
  const lamp = checkLamp(lesson, trace, rounds, at, locale, memory);
  const lampLine = (
    <p className="trace-lamp" data-state={lamp ? String(lamp.state) : undefined}>
      {lamp ? (lamp.state ? <CircleCheck size={18} aria-hidden="true"/> : <CircleX size={18} aria-hidden="true"/>) : null}
      <strong>{lamp?.label ?? t.loopCheck}:</strong> {lamp ? <Prose text={lamp.text}/> : '—'}
    </p>
  );
  const status = open ? fill(t.stepN, { n: at }) : fill(t.stepNofM, { n: at, m: total });
  // E15: the row's own loop variable (y in a row of the loop on line 7).
  const rowVar = r >= 0 ? rowLoop(table, rounds.rows[r]).var : table.round.var;
  const roundText = r >= 0 ? fill(t.roundNow, { round: r + 1, var: rowVar, value: literal(memory[rounds.rows[r].start][rowVar]) }) : '';
  const reasonText = at === gate.limit && gate.reason !== 'all'
    ? pauseReason(t, gate.reason, { cut: reach(rounds, gate.limit).cut, boxEarly: boxBeforeLastRow(rounds, gate.limit) })
    : at === total ? fill(t.ended, { output: lines(trace.stdout, lesson.spacing).join(' / ') }) : '';
  const sliderText = step ? fill(t.sliderText, { n: at, line: step.line, round: r >= 0 ? r + 1 : '–' }) : t.beforeStart;
  // E21: the variables whose values the boxes hide until the answer is right or shown (box.ts maskBoxes), in the
  // paper's order.
  const hidden = (lesson.boxes ?? []).map(box => box.var).filter(name => trace.steps.some(item => item.set?.[name]?.t === 'hidden'));

  const quizMemory = stop ? memory[stop.at - 1] ?? {} : {};
  const quizValues: Record<string, string> = stop ? { ...Object.fromEntries(trace.vars.map(name => [name, show(quizMemory[name])])), before: show(quizMemory[stop.var]) } : {};
  const right = stop ? show(memory[stop.at][stop.var]) : '';
  // A char answer is a letter: a text keyboard, and 'A' is read as A (norm).
  const letter = !!stop && isCharVar(trace, stop.var);
  const finish = (how: 'ok' | 'shown') => {
    if (!stop) return;
    const message = `${fill(t.quizRight, { value: right })} ${fill(stop.why[locale], quizValues)}`;
    onTrap(how); go(at + 1); setSolved(message);
    requestAnimationFrame(() => nextRef.current?.focus());
  };
  const check = () => { if (norm(guess) === right) finish('ok'); else setWrong(true); };

  return (
    // A long code line stacks the code above the state on iPad portrait, as the sheet does (Relief's 16:05 P3, trace.css).
    <dialog ref={ref} className="trace-replay" data-wide={wide || undefined} data-long-code={longCode(code) || undefined} aria-labelledby={`${id}-replay-title`} onClose={onClose} onKeyDown={onKeyDown}>
      <header className="trace-replay-head">
        <h2 id={`${id}-replay-title`}>{t.replayTitle}</h2>
        <p className="trace-replay-status"><Prose text={roundText ? `${status} · ${roundText}` : status}/></p>
        <button type="button" className="trace-btn" onClick={() => ref.current?.close()}><X size={18} aria-hidden="true"/><span>{t.close}</span></button>
      </header>
      <div className="trace-replay-body">
        <div className="trace-replay-code">
          <CodeView lines={code} firstLine={lesson.firstLine} active={step?.line ?? 0} hl={step?.hl} label={t.codeLabel} currentLabel={t.currentLine} labelLang={locale}
            around={medium || allLines ? undefined : 3}/>
          {!medium && <button type="button" className="trace-btn" onClick={() => setAllLines(value => !value)}>{allLines ? t.showFewerLines : t.showAllLines}</button>}
        </div>
        <div className="trace-replay-state">
          <dl className="trace-boxes" aria-label={t.boxes}>
            {trace.vars.map(name => {
              const value = now[name]; const changed = !!step?.set?.[name]; const old = prev[name];
              return (
                <div key={name} data-changed={changed || undefined}>
                  <dt><code translate="no" lang="en" dir="ltr">{name}</code></dt>
                  <dd>
                    {!value || value.t === 'unset' ? <><span aria-hidden="true">?</span><span className="trace-sr">{t.noValue}</span></>
                      // E21: a boxed variable's value, hidden until the answer is right, is drawn as the paper's box.
                      : value.t === 'hidden' ? <Boxed text={BOX} locale={locale}/>
                      : isControl(value) ? <ControlChar t={t} code={value.v}/> : <span translate="no">{show(value)}</span>}
                    {changed && old && old.t !== 'unset' && old.t !== 'hidden' && <small>{isControl(old) ? fillNode(t.was, 'old', <ControlChar t={t} code={old.v}/>) : fill(t.was, { old: show(old) })}</small>}
                  </dd>
                </div>
              );
            })}
          </dl>
          {hidden.length > 0 && <p className="trace-help"><Prose text={fill(t.hiddenNote, { names: nameList(locale, hidden) })}/></p>}
          {/* With "Finish this loop", the lamp and the button share one dock (sticky on a phone, so the button never
              covers the lamp that shows where it landed); without it the lamp stands alone, as before. */}
          {loop ? (
            <div className="trace-lamp-dock">
              {lampLine}
              <button type="button" className="trace-btn trace-loop-end" aria-keyshortcuts="Shift+ArrowRight" aria-disabled={!canLoop || undefined} onClick={finishLoop}>
                <IterationCw size={18} aria-hidden="true"/><span>{fill(t.finishLoop, { line: loop.line })}</span>
              </button>
            </div>
          ) : lampLine}
          <div className="trace-screen-box">
            <div className="trace-screen-head">
              <span id={`${id}-screen`}>{t.screen}</span>
              {canDraw && <button type="button" className="trace-btn" aria-pressed={drawn} onClick={onDraw}><Grid3x3 size={18} aria-hidden="true"/><span>{t.drawIt}</span></button>}
            </div>
            {/* Drawn: the text stays for screen readers, and the squares (the same characters) are hidden from them. The
                paper may scroll sideways on a phone, so while it does the drawn screen is a tab stop, named "Screen", whose
                own sideways keys scroll it (screenScrolls; axe scrollable-region-focusable; Relief's 12:23 item 2). When it
                all shows, it is no stop (screenWide, Relief's 15:15 P3 5), yet still focusable (-1): a step back or a resize
                may make it fit while it has focus, and focus must stay inside the dialog, where its keys work. */}
            <output ref={screenRef} className="trace-screen" data-drawn={drawing ? '' : undefined} tabIndex={canDraw && drawn ? (drawing && screenWide ? 0 : -1) : undefined} aria-labelledby={`${id}-screen`}>{printed
              ? <span translate="no" lang="en" dir="ltr" className={drawing ? 'trace-sr' : undefined}>{printed.replace(/\n/g, '↵\n')}</span>
              : t.nothingPrinted}{drawing && <DrawGrid drawing={drawing}/>}</output>
            {drawing && <p className="trace-help">{t.drawLegend}</p>}
          </div>
          <div className="trace-say" aria-live={playing ? 'off' : 'polite'} aria-busy={playing || undefined}>
            <p className="trace-narration"><Prose text={stopped && !playing ? fill(t.pausedAt, { n: at, sentence }) : sentence}/></p>
            {reasonText && <p className="trace-pause"><Prose text={reasonText}/></p>}
            {solved && <p className="trace-quiz-done"><Prose text={solved}/></p>}
          </div>
          {stop && (
            <form className="trace-quiz" aria-labelledby={`${id}-quiz-title`} onSubmit={event => { event.preventDefault(); check(); }}>
              <h3 id={`${id}-quiz-title`}><Prose text={t.quizTitle}/></h3>
              <p><Prose text={fill(stop.prompt[locale], quizValues)}/></p>
              <label htmlFor={`${id}-quiz`}><Prose text={fill(t.quizAnswer, { var: stop.var })}/></label>
              {letter && <p id={`${id}-quiz-help`} className="trace-help"><Prose text={t.quizLetterHelp}/></p>}
              {/* The lesson's keyboard rule (belowZero), never this answer's sign; a letter is a capital, like every letter to write. */}
              <input id={`${id}-quiz`} ref={quizRef} value={guess} inputMode={letter || belowZero(rounds, table) ? 'text' : 'numeric'} autoComplete="off" autoCorrect="off" autoCapitalize={letter ? 'characters' : undefined} spellCheck={false} maxLength={12}
                aria-invalid={wrong || undefined} aria-describedby={letter ? `${id}-quiz-help ${id}-quiz-note` : `${id}-quiz-note`} onChange={event => { setGuess(event.target.value); setWrong(false); }}/>
              <p id={`${id}-quiz-note`} className="trace-error" aria-live="polite">{wrong ? <Prose text={fill(stop.notYet[locale], quizValues)}/> : null}</p>
              <div className="trace-row">
                <button type="submit" className="trace-btn" data-primary="">{t.quizCheck}</button>
                <button type="button" className="trace-btn" onClick={() => finish('shown')}>{t.quizShow}</button>
              </div>
            </form>
          )}
          {!wide && (
            <>
              <details className="trace-computer" open={medium}>
                <summary>{t.computerTable}</summary>
                <ComputerTable ctx={ctx} at={at} mine={mine} flag={flag} caption={t.computerTable}/>
              </details>
              {/* Outside the folded table, so a phone shows the patterns without opening it (Owner, 9 Oct 05:17). */}
              <PatternStrips ctx={ctx} at={at} named={gate.reason === 'all'}/>
            </>
          )}
          <p className="trace-help"><Prose text={fill(t.replaySource, { compiler: compilerName(trace) })}/></p>
        </div>
        {wide && <div className="trace-replay-table"><ComputerTable ctx={ctx} at={at} mine={mine} flag={flag} caption={t.computerTable}/><PatternStrips ctx={ctx} at={at} named={gate.reason === 'all'}/></div>}
      </div>
      <div className="trace-controls">
        <button type="button" className="trace-btn trace-ctl" aria-disabled={at === 0 || undefined} onClick={() => go(0)}><SkipBack size={20} aria-hidden="true"/><span className="trace-ctl-label">{t.start}</span></button>
        <button type="button" className="trace-btn trace-ctl" aria-disabled={at === 0 || undefined} onClick={back}><StepBack size={20} aria-hidden="true"/><span className="trace-ctl-label">{t.back}</span></button>
        <button type="button" className="trace-btn trace-ctl" aria-pressed={playing} aria-disabled={(!playing && !canNext) || undefined} onClick={togglePlay}>
          {playing ? <Pause size={20} aria-hidden="true"/> : <Play size={20} aria-hidden="true"/>}<span className="trace-ctl-label">{t.play}</span>
        </button>
        <button type="button" ref={nextRef} className="trace-btn trace-ctl" aria-disabled={!canNext || undefined} onClick={next}><StepForward size={20} aria-hidden="true"/><span className="trace-ctl-label">{t.next}</span></button>
        <button type="button" className="trace-btn trace-ctl" aria-disabled={!canNext || undefined} onClick={nextRound}><ChevronsRight size={20} aria-hidden="true"/><span className="trace-ctl-label">{t.nextRound}</span></button>
        <button type="button" className="trace-btn trace-ctl" aria-disabled={at === gate.limit || !!stop || undefined} onClick={() => seek(gate.limit)}><SkipForward size={20} aria-hidden="true"/><span className="trace-ctl-label">{gate.reason === 'all' || gate.limit === total ? t.end : t.toPause}</span></button>
        <input type="range" className="trace-slider" min={0} max={gate.limit} value={at} aria-label={t.replayLabel} aria-valuetext={sliderText}
          onChange={event => seek(Number(event.target.value))}/>
      </div>
    </dialog>
  );
}
