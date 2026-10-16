// The marked hand-in: one heading (focused, so it is announced once), the checks in words and icons,
// and, when not yet right, where the paper and the computer first differ. Seeing that costs hint 1
// (Owner, 28 Sep): until a hint is used the card offers it with its cost instead.
import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { ArrowDown, Check, CheckCircle2, Crosshair, Lightbulb, Play, RotateCcw, X } from 'lucide-react';
import { gridPartName } from '../copy.ts';
import { matrixCells, matrixLines, productGrids } from '../grid.ts';
import { answerParts, boxesFirstWrap, boxesOctal, boxesWrap, partName } from '../sets.ts';
import { boxLeavesRows, fill, isCharVar, quoteIf, type Pause } from '../trace-core.ts';
import { Prose } from './Prose.tsx';
import { columnName, pointsText, type Ctx } from './shared.ts';

export function diffText(ctx: Ctx, pause: NonNullable<Pause>, limit: number): string {
  const { t, lesson, trace, rounds } = ctx; const line = trace.steps[limit]?.line ?? '';
  // A cell whose value is written before its row starts stops there (a printed letter set at the end of the row before,
  // a value set before the row's check): the card says so, not "just before line …" alone (Relief's 01:40 P3).
  const early = 'round' in pause && limit < (rounds.rows[pause.round]?.start ?? -1);
  switch (pause.kind) {
    case 'wrong': {
      // A letter is quoted like C ("your paper says 'I'"), so it never reads as a word: in a char column, and in a
      // printed column (E16 at: 'out') when the paper has one letter there.
      const column = lesson.table.columns[pause.col];
      const letter = isCharVar(trace, column.var) || (column.at === 'out' && /^[A-Za-z]$/.test(pause.mine));
      return fill(early ? t.diffWrongEarly : t.diffWrong, { round: pause.round + 1, column: columnName(t, column), mine: quoteIf(letter, pause.mine), line });
    }
    case 'empty': return fill(early ? t.diffEmptyEarly : t.diffEmpty, { round: pause.round + 1, column: columnName(t, lesson.table.columns[pause.col]), line });
    // The paper's last row is cut short when the next row's value is written at its end (reach): "after your last row"
    // would not be true.
    case 'missing': return fill(pause.round > 0 && limit <= (rounds.rows[pause.round - 1]?.end ?? -1) ? t.diffMissingInside : t.diffMissing, { rows: pause.round, line });
    // The check that ends the loop: the replay may stop earlier, before passes outside every row (2565 Q3's line 12).
    case 'extra': return fill(t.diffExtra, { round: pause.round + 1, line: pause.line });
    // The printf's own line: the replay may stop earlier, before a line that changes what it prints (2566e Q6's line 12).
    case 'output': return fill(t.diffOutput, { line: pause.line });
    case 'blank': return t.diffBlank;
    // E17: an extra row stopped at the box's stop is told without its number (it would count the computer's rows). A
    // stop at or before the last row's start leaves rows uncompared (2567m Q8, and 2567m Q4's row 17; Relief's 08:28
    // and 10:04 P3s).
    case 'box': return pause.extra ? t.diffBoxExtra : boxLeavesRows(rounds, limit) ? t.diffBoxEarly : t.diffBox;
  }
}

export function ResultCard({ ctx, attempts, answer, checks, headingRef, paper, unlocked, diffRef, lessonPassed, finish, onUnlock, onWatch, onGoTo, onWatchAll, onRecap }: {
  ctx: Ctx; attempts: number; answer: string; checks: { label: string; passed: boolean }[]; headingRef: RefObject<HTMLHeadingElement | null>;
  paper: { limit: number; pause: Pause } | null;
  /** Hint 1 (or more) is used: the first difference is shown. */
  unlocked: boolean; diffRef: RefObject<HTMLHeadingElement | null>;
  /** The lesson is passed: the full replay and the recap are offered here too, not only at the bottom. */
  lessonPassed: boolean;
  /** The app's next step (finishSlot) once the lesson is passed, right under the score, near the card's top. A hand-in
   * scrolls the card's top into view before the step arrives, so the step lands on screen; at the card's foot it fell
   * just below the screen edge (Relief's 2 Oct 15:03 P1). */
  finish?: ReactNode;
  onUnlock: () => void; onWatch: () => void; onGoTo: () => void; onWatchAll: () => void; onRecap: () => void;
}) {
  const { id, t, lesson, locale } = ctx; const passed = checks.every(check => check.passed);
  // The handed-in answer as its own block, every line starting at the same left edge, so its shape (rows, a
  // staircase of spaces) is shown as written. Where spaces count, each is a · (like the worked answer). E16: each set
  // after its part, "4.1 A ∩ B = G", and — for a part left blank (the block is code, so no word in either language).
  // E19: each grid part's answer after its name, a list in the reader's language ("2.1 the determinant = 0").
  // E20: the matrix as written, its columns lined up, — for a box left empty. E21: each box's value after its variable,
  // "ch = 'B'", like the paper's answer lines.
  const exact = lesson.spacing === 'exact'; const sets = lesson.answer?.kind === 'sets' ? lesson.answer : undefined;
  const grid = lesson.answer?.kind === 'grid' ? lesson.answer : undefined;
  const product = lesson.answer?.kind === 'product' ? lesson.answer : undefined;
  const size = product ? productGrids(product, ctx.trace) : null;
  const boxes = lesson.answer?.kind === 'boxes' ? lesson.answer : undefined; const codeBoxes = lesson.boxes ?? [];
  const echo = sets ? answerParts(answer, sets.parts.length).map((part, k) => `${partName(sets.parts[k])} = ${part.trim() || '—'}`).join('\n')
    : boxes ? answerParts(answer, codeBoxes.length).map((part, k) => `${codeBoxes[k].var} = ${part.trim() || '—'}`).join('\n')
    : size ? matrixLines(matrixCells(answer, size.left.length, size.right[0]?.length ?? 0))
    : exact ? answer.replace(/ /g, '·') : answer;
  // E21: a step that is not right but wraps around to it (j − m = 257 prints the same letters with MSVC) is not yet,
  // and the card says why (the Owner, 3 Oct).
  const wrap = boxes ? boxesWrap(lesson, ctx.trace, answer) : null;
  // A first box that only wraps around to the first letter gets its own note (Relief's 09:05 P3).
  const wrapFirst = boxes ? boxesFirstWrap(lesson, ctx.trace, answer) : null;
  // A box written with a leading 0 is read in base 8 (066 is 54, 010 is 8; 08 is no number), which is why a value that
  // looks right is not yet (Relief's 10:04 P3).
  const octal = boxes && !passed ? boxesOctal(lesson, ctx.trace, answer) : null;
  return (
    <section className="trace-result" aria-labelledby={`${id}-result`} data-passed={passed || undefined}>
      <h3 id={`${id}-result`} tabIndex={-1} ref={headingRef}>{passed ? <CheckCircle2 className="trace-result-icon" size={26} aria-hidden="true"/> : <RotateCcw className="trace-result-icon" size={26} aria-hidden="true"/>}{fill(t.resultTitle, { n: attempts })} <Prose text={passed ? t.exact : t.notYet}/></h3>
      <p className="trace-score">{fill(t.score, { got: passed ? lesson.points : 0, points: pointsText(t, lesson.points) })}</p>
      {lessonPassed && finish && <FinishSlot>{finish}</FinishSlot>}
      {answer.trim() ? (
        <div className="trace-echo-box">
          <p id={`${id}-echo`} className="trace-echo-label">{exact ? t.yourAnswerSpaces : t.yourAnswer}</p>
          {grid ? (
            <ul className="trace-echo trace-echo-parts" aria-labelledby={`${id}-echo`}>
              {answerParts(answer, grid.parts.length).map((part, k) => (
                <li key={k}><Prose text={gridPartName(locale, grid.parts[k])}/> = <span translate="no" lang="en" dir="ltr">{part.trim() || '—'}</span></li>
              ))}
            </ul>
          ) : <pre className="trace-echo" aria-labelledby={`${id}-echo`} translate="no" lang="en" dir="ltr">{echo}</pre>}
        </div>
      ) : <p>{t.yourAnswer} {t.emptyAnswer}</p>}
      <ul className="trace-checks">
        {checks.map(check => (
          <li key={check.label} data-passed={check.passed || undefined}>
            {check.passed ? <Check size={18} strokeWidth={3} aria-hidden="true"/> : <X size={18} strokeWidth={3} aria-hidden="true"/>}
            {/* Prose: a sets part's label names the sets ("4.1 A ∩ B"), which Thai shows as code. */}
            <span><Prose text={check.label}/>: <strong>{check.passed ? t.right : t.notYetShort}</strong></span>
          </li>
        ))}
      </ul>
      {boxes && wrapFirst !== null && (
        <p className="trace-help trace-wrap" role="note"><Prose text={fill(t.boxesWrapFirst, { value: wrapFirst, first: boxes.first })}/></p>
      )}
      {boxes && wrap !== null && (
        <p className="trace-help trace-wrap" role="note"><Prose text={fill(t.boxesWrap, { a: boxes.step[0], b: boxes.step[1], value: wrap, first: boxes.first })}/></p>
      )}
      {octal && (
        <p className="trace-help trace-wrap" role="note"><Prose text={`${fill(octal.octal === null ? t.boxesOctalBad : t.boxesOctal, { var: octal.var, value: octal.value, octal: octal.octal ?? '', decimal: octal.decimal })}${octal.wraps ? '' : ` ${t.boxesOctalAdvice}`}`}/></p>
      )}
      {paper?.pause && !unlocked && (
        <div className="trace-diff-locked">
          <button type="button" className="trace-btn" aria-describedby={`${id}-diff-cost`} onClick={onUnlock}><Lightbulb size={18} aria-hidden="true"/>{t.diffUnlock}</button>
          <p id={`${id}-diff-cost`} className="trace-help">{t.diffCost}</p>
        </div>
      )}
      {paper?.pause && unlocked && (
        <div id={`${id}-diff`} className="trace-diff">
          {/* E17: a replay stopped for the box is not at a difference, so the card says where it stops instead. */}
          <h4 tabIndex={-1} ref={diffRef}>{paper.pause.kind === 'box' ? t.diffTitleBox : t.diffTitle}</h4>
          <p><Prose text={diffText(ctx, paper.pause, paper.limit)}/></p>
          <p className="trace-help">{paper.pause.kind === 'box' ? t.pauseRuleBox : 'early' in paper.pause && paper.pause.early ? t.pauseRuleEarly : t.pauseRule}</p>
          <div className="trace-row">
            <button type="button" className="trace-btn" onClick={onWatch}><Play size={18} aria-hidden="true"/>{t.watchToThere}</button>
            <button type="button" className="trace-btn" onClick={onGoTo}><Crosshair size={18} aria-hidden="true"/>{t.goToBox}</button>
          </div>
          <p className="trace-help">{t.fixAgain}</p>
        </div>
      )}
      {lessonPassed && (
        <div className="trace-row">
          <button type="button" className="trace-btn" data-primary="" onClick={onWatchAll}><Play size={18} aria-hidden="true"/>{t.watchComputer}</button>
          <a className="trace-link" href={`#${id}-explain`} onClick={event => { event.preventDefault(); onRecap(); }}><ArrowDown size={18} aria-hidden="true"/>{t.seeRecap}</a>
        </div>
      )}
    </section>
  );
}

/**
 * The app's "You did it" card inside the result. It arrives after the pass is saved, so once it is on the page its last
 * line is scrolled into the side column's view (Relief 15:52: in Thai the name wraps and the last line sat under the
 * column's scroll edge). The wrapper itself has no box (display: contents).
 */
function FinishSlot({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const last = ref.current?.lastElementChild;
    if (last && typeof last.scrollIntoView === 'function') last.scrollIntoView({ block: 'nearest' });
  }, []);
  return <div ref={ref} className="trace-result-finish">{children}</div>;
}
