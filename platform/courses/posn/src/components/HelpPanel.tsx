// Hints are open from the start: two hints, then "Show one answer" (confirmed; costs the no-hint bonus and half the
// practice points; after a pass it opens at once and costs nothing: TracePlayground's showAnswer).
import { useEffect, useState, type RefObject } from 'react';
import { Eye, Lightbulb, Play } from 'lucide-react';
import { BOX } from '../box.ts';
import { gridPartName } from '../copy.ts';
import { matrixLines, productGrids, productOf } from '../grid.ts';
import { expectedSets, namedSets, partName, setText } from '../sets.ts';
import { fill, lines } from '../trace-core.ts';
import { ComputerTable } from './ComputerTable.tsx';
import { PatternStrips } from './PatternStrips.tsx';
import { EmptyState } from './EmptyState.tsx';
import { Prose } from './Prose.tsx';
import type { Ctx } from './shared.ts';
import type { Locale } from '../types.ts';

/**
 * A hint as short lines, one sentence each (the Owner, 9 Oct: "make the word on hint more readable both th and eng").
 * English sentences end at . ? or ! before a space; Thai marks a sentence end only with a space, so the lessons write
 * a line break there, and ? or ! also ends one. Never inside a quoted string (printf("%d. ")).
 */
export function hintSentences(text: string, locale: Locale): string[] {
  const end = locale === 'th' ? /[?!]/ : /[.?!]/;
  const out: string[] = [];
  for (const line of text.split('\n')) {
    let from = 0;
    for (let k = 1; k < line.length - 1; k++) {
      if (!end.test(line[k - 1]) || line[k] !== ' ' || (line.slice(0, k).split('"').length - 1) % 2) continue;
      out.push(line.slice(from, k)); from = k + 1;
    }
    out.push(line.slice(from));
  }
  return out.map(sentence => sentence.trim()).filter(Boolean);
}

export function HelpPanel({ ctx, hints, revealed, facts, hintReach, mine, workedRef, answerWaits = false, onReveal, onAskAnswer, onWatchHint, onWatchAll }: {
  ctx: Ctx; hints: number; revealed: boolean; facts: Record<string, string | number>;
  /**
   * A hand-in is saving: "Show one answer" waits, as Practise again does (Relief's 15:15 P3 1). Pressed then, it asked
   * with the before-a-pass cost and was recorded, although the pass being saved may make the server ignore it.
   */
  answerWaits?: boolean;
  /** The round each hint's replay reaches (1-based), and whether it stops just before that round ends (trace-core reach). */
  hintReach: { round: number; cut: boolean }[]; mine: string[][]; workedRef: RefObject<HTMLHeadingElement | null>;
  onReveal: () => void; onAskAnswer: () => void; onWatchHint: (index: number) => void; onWatchAll: () => void;
}) {
  const { id, t, lesson, locale, trace } = ctx; const locked = hints < 2; const waits = !locked && answerWaits;
  // One hint open at a time (audit part 2 P1-2): the newest one, and a switch back to the other once both are open.
  const [shown, setShown] = useState(Math.max(hints - 1, 0));
  useEffect(() => { setShown(Math.max(hints - 1, 0)); }, [hints]);
  // The Owner (3 Oct 11:41): hint 2 keeps the star, and Reveal hint 2 says that it is the full solution, in a lesson
  // whose hint 2 has math.
  const fullNext = hints === 1 && !!lesson.hints[1].math?.length;
  // A multi-line or exact-spacing output is also shown as printed (a sentence would collapse its rows and spaces);
  // in exact mode each space is a ·, so the spaces that count can be counted. E20: not for a product, whose worked
  // answer shows the printed grids under their names (A, B) anyway (Relief's 00:23 P3).
  const printed = lines(trace.stdout, lesson.spacing); const exact = lesson.spacing === 'exact';
  const screen = lesson.answer?.kind !== 'product' && (printed.length > 1 || exact) ? printed.map(line => (exact ? line.replace(/ /g, '·') : line)).join('\n') : '';
  // E16: each named set and each part's set, from the run ("A = {H, K, N}", "4.1 A ∩ B = {Q}").
  const answer = lesson.answer;
  const sets = answer?.kind === 'sets' ? [
    ...Object.entries(namedSets(answer, trace)).map(([name, set]) => `${name} = ${setText(set)}`),
    ...expectedSets(answer, trace).map((set, k) => `${partName(answer.parts[k])} = ${setText(set)}`),
  ].join('\n') : '';
  // E17: the box's line with the box filled in (ctx.code shows □ there), as printed.
  const blank = lesson.blank; const filled = blank ? (ctx.code[blank.line - 1] ?? '').replace(BOX, blank.text).trim() : '';
  // E21: each box's line with its box filled in, one under the other.
  const boxes = answer?.kind === 'boxes' ? (lesson.boxes ?? []).map(box => (ctx.code[box.line - 1] ?? '').replace(BOX, box.text).trim()).join('\n') : '';
  // E20: the two printed grids and their product, each under its name (A, B, AB), from the run.
  const product = answer?.kind === 'product' ? (() => {
    const grids = productGrids(answer, trace);
    return [[answer.left.name, grids.left], [answer.right.name, grids.right], [answer.name[locale], productOf(answer, trace)]] as const;
  })() : null;
  return (
    <section className="trace-hints" aria-labelledby={`${id}-hints`}>
      <h3 id={`${id}-hints`}>{t.hintsTitle} <small>{fill(t.hintsUsed, { n: hints })}</small></h3>
      {/* What hints cost, until nothing is left to open (audit part 2 P3-27). */}
      {!(hints === 2 && revealed) && <p className="trace-help">{t.hintCost}</p>}
      {/* No hint open yet (brief 3.7): the lantern, one sentence, and the first hint as the one action. */}
      {hints === 0 && <EmptyState vignette="bulb" text={t.hintsEmptyState} action={fill(t.revealHint, { n: 1 })} onAction={onReveal}/>}
      {hints > 1 && (
        <div className="trace-hint-switch" role="group" aria-label={t.hintsTitle}>
          {lesson.hints.slice(0, hints).map((_, i) => (
            <button key={i} type="button" className="trace-btn" aria-pressed={shown === i} aria-controls={`${id}-hint-${i}`} onClick={() => setShown(i)}>
              <Lightbulb size={18} aria-hidden="true"/>{fill(t.hintN, { n: i + 1 })}
            </button>
          ))}
        </div>
      )}
      {lesson.hints.slice(0, hints).map((hint, i) => (
        <div key={i} id={`${id}-hint-${i}`} className="trace-hint" hidden={i !== shown}>
          <h4><Lightbulb size={18} aria-hidden="true"/>{fill(t.hintN, { n: i + 1 })}</h4>
          <div className="trace-hint-text">{hintSentences(hint[locale], locale).map((line, k) => <p key={k}><Prose text={line} whole/></p>)}</div>
          {/* The related math as numbered steps (the Owner, 3 Oct): hint 2's are the full solution, filled from the run. A
              step that gives the printed rows ({screen}, exact spacing) shows them as the worked answer does: one row per
              line in the code font, a · for each space (Relief's 13:20 P3: in a sentence they ran together). */}
          {hint.math?.length ? (
            <ol className="trace-math" aria-label={fill(t.mathSteps, { n: i + 1 })}>
              {hint.math.map((step, k) => {
                const [text, rest] = step[locale].split('{screen}');
                return (
                  <li key={k}>
                    <Prose text={fill(text, facts)} whole/>
                    {rest !== undefined && <><pre className="trace-output" translate="no" lang="en" dir="ltr">{screen}</pre>{rest.trim() && <Prose text={fill(rest, facts)} whole/>}</>}
                  </li>
                );
              })}
            </ol>
          ) : null}
          <button type="button" className="trace-btn" onClick={() => onWatchHint(i)}><Play size={18} aria-hidden="true"/>{fill(hintReach[i].cut ? t.watchRoundCut : t.watchRound, { round: hintReach[i].round })}</button>
        </div>
      ))}
      <div className="trace-row">
        {hints > 0 && hints < 2 && <button type="button" className="trace-btn" onClick={onReveal} aria-describedby={fullNext ? `${id}-hint2-full` : undefined}><Lightbulb size={18} aria-hidden="true"/>{fill(t.revealHint, { n: hints + 1 })}</button>}
        {!revealed && (
          // Waiting, it points at Hand in, which reads "Handing in…" (no new words), and the player ignores it, as Practise
          // again does.
          <button type="button" className="trace-btn" aria-disabled={locked || waits || undefined} aria-describedby={locked ? `${id}-answer-locked` : waits ? `${id}-hand-in` : undefined}
            onClick={locked ? undefined : onAskAnswer}><Eye size={18} aria-hidden="true"/>{t.showAnswer}</button>
        )}
      </div>
      {fullNext && <p id={`${id}-hint2-full`} className="trace-help">{t.hint2Full}</p>}
      {!revealed && locked && <p id={`${id}-answer-locked`} className="trace-help">{t.showAnswerLocked}</p>}
      {revealed && (
        <div className="trace-worked">
          <h4 tabIndex={-1} ref={workedRef}>{t.workedTitle}</h4>
          <p><Prose text={fill(lesson.worked[locale], facts)}/></p>
          {blank && (
            <div className="trace-worked-screen">
              <p id={`${id}-worked-box`} className="trace-help">{fill(t.workedBoxLine, { n: blank.line })}</p>
              <pre className="trace-output" aria-labelledby={`${id}-worked-box`} translate="no" lang="en" dir="ltr">{filled}</pre>
            </div>
          )}
          {boxes && (
            <div className="trace-worked-screen">
              <p id={`${id}-worked-boxes`} className="trace-help">{t.workedBoxes}</p>
              <pre className="trace-output" aria-labelledby={`${id}-worked-boxes`} translate="no" lang="en" dir="ltr">{boxes}</pre>
            </div>
          )}
          {screen && (
            <div className="trace-worked-screen">
              <p id={`${id}-worked-screen`} className="trace-help">{exact ? t.workedScreenSpaces : t.workedScreen}</p>
              <pre className="trace-output" aria-labelledby={`${id}-worked-screen`} translate="no" lang="en" dir="ltr">{screen}</pre>
            </div>
          )}
          {sets && (
            <div className="trace-worked-screen">
              <p id={`${id}-worked-sets`} className="trace-help">{t.workedSets}</p>
              <pre className="trace-output" aria-labelledby={`${id}-worked-sets`} translate="no" lang="en" dir="ltr">{sets}</pre>
            </div>
          )}
          {answer?.kind === 'grid' && (
            <div className="trace-worked-screen">
              <p id={`${id}-worked-grid`} className="trace-help">{t.workedGrid}</p>
              <ul className="trace-output trace-worked-parts" aria-labelledby={`${id}-worked-grid`}>
                {answer.parts.map((part, k) => (
                  <li key={k}><Prose text={gridPartName(locale, part)}/> = <strong translate="no" lang="en" dir="ltr">{facts[`part${k + 1}`]}</strong></li>
                ))}
              </ul>
            </div>
          )}
          {product && (
            <div className="trace-worked-screen">
              <p id={`${id}-worked-product`} className="trace-help">{t.workedProduct}</p>
              <div className="trace-matrices" role="group" aria-labelledby={`${id}-worked-product`}>
                {product.map(([name, matrix]) => (
                  <figure key={name}>
                    <figcaption><Prose text={name}/></figcaption>
                    <pre className="trace-output" translate="no" lang="en" dir="ltr">{matrixLines(matrix)}</pre>
                  </figure>
                ))}
              </div>
            </div>
          )}
          <ComputerTable ctx={ctx} at={ctx.trace.steps.length} mine={mine} flag={null} caption={t.computerTable} fold/>
          <PatternStrips ctx={ctx} at={ctx.trace.steps.length} named/>
          <button type="button" className="trace-btn" onClick={onWatchAll}><Play size={18} aria-hidden="true"/>{t.watchComputer}</button>
        </div>
      )}
    </section>
  );
}
