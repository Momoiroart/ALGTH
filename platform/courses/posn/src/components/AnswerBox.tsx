// The answer box: the only thing that is marked, like the real paper. E16: a sets answer (lesson.answer) has one box
// per part ("4.1 A ∩ B = …"), each written as one line of the answer, and a live "read as {G, L, V}" under each. E17: a
// number answer (the box's value, or the sum of what a line prints) is one short box for one whole number. E19: a grid
// answer has one box per part too ("2.1 the determinant = …"), each one number or one letter. E20: a product answer is a
// grid of boxes, one per cell of the product, each named by its row and column for a screen reader. E21: a boxes answer
// has one input per box in the code, labelled like the paper's answer lines ("ch = …"), each written as one line.
import { useCallback, useState, type RefObject } from 'react';
import { Send } from 'lucide-react';
import { gridPartName } from '../copy.ts';
import { matrixCells, matrixNext, matrixText, productGrids } from '../grid.ts';
import { answerParts, expectedSets, readSet, setText } from '../sets.ts';
import { fill, lines } from '../trace-core.ts';
import { Prose } from './Prose.tsx';
import { pointsText, type Ctx } from './shared.ts';

/** The text has letters, and every one is a capital. */
const capitalsOnly = (text: string) => /[A-Z]/.test(text) && !/[a-z]/.test(text);

export function AnswerBox({ ctx, answer, answerRef, notice, error, saving, changed, onAnswer, onHandIn, onChoosePrediction }: {
  ctx: Ctx; answer: string; answerRef: RefObject<HTMLElement | null>; notice: '' | 'empty' | 'predict'; error: string;
  saving: boolean; changed: boolean; onAnswer: (value: string) => void; onHandIn: (skipNudge?: boolean) => void; onChoosePrediction: () => void;
}) {
  const { id, t, lesson, locale } = ctx; const [spaces, setSpaces] = useState(false);
  const sets = lesson.answer?.kind === 'sets' ? lesson.answer : undefined; const parts = sets ? answerParts(answer, sets.parts.length) : [];
  // E19: a grid answer has one box per part too, each one number or one letter.
  const grid = lesson.answer?.kind === 'grid' ? lesson.answer : undefined; const gridParts = grid ? answerParts(answer, grid.parts.length) : [];
  const number = lesson.answer?.kind === 'blank' || lesson.answer?.kind === 'printed-sum' ? lesson.answer.kind : undefined;
  // E20: as many rows as the left grid, as many columns as the right one's rows are long (the size, never the values).
  const product = lesson.answer?.kind === 'product' ? lesson.answer : undefined;
  const size = product ? productGrids(product, ctx.trace) : null;
  const cells = size ? matrixCells(answer, size.left.length, size.right[0]?.length ?? 0) : [];
  const productName = product ? product.name[locale] : '';
  // E21: one box per boxed variable, in the order of lesson.boxes.
  const boxes = lesson.answer?.kind === 'boxes' ? lesson.answer : undefined; const codeBoxes = boxes ? lesson.boxes ?? [] : [];
  const boxParts = boxes ? answerParts(answer, codeBoxes.length) : [];
  const printed = !lesson.answer;
  // Every letter the answer expects is a capital (the printed output, or the sets' members): a phone starts in capitals,
  // as the working space's letter columns do (Relief's 08:28 P3).
  const setCapitals = !!sets && capitalsOnly(expectedSets(sets, ctx.trace).flat().join(''));
  const read = lines(answer, lesson.spacing).map(line => line.replace(/ /g, '·')).join('↵\n');
  // The first box takes the skip link, "Go to this box" and the empty-answer focus.
  const attach = useCallback((node: HTMLElement | null) => { answerRef.current = node; }, [answerRef]);
  const [readBefore, readAfter] = t.setReads.split('{set}');
  return (
    <section className="trace-answer" aria-labelledby={`${id}-answer-title`} data-tour="answer">
      {/* The answer scroll (brief 3.9): the story label over "Final answer". */}
      <p className="trace-answer-story" aria-hidden="true">{t.answerStory}</p>
      <h3 id={`${id}-answer-title`}>{t.answerTitle}</h3>
      {sets ? (
        <fieldset className="trace-sets" aria-describedby={`${id}-answer-help ${id}-notice`}>
          <legend>{t.answerLabelSets}</legend>
          <p id={`${id}-answer-help`} className="trace-help">{t.answerHelpSets}</p>
          {sets.parts.map((part, k) => {
            const box = k ? `${id}-answer-${k}` : `${id}-answer`; const value = parts[k]; const set = readSet(value);
            return (
              <div className="trace-set" key={k}>
                <label htmlFor={box}>{part.label && <span className="trace-set-label">{part.label}</span>} <code translate="no" lang="en" dir="ltr">{part.expr}</code> =</label>
                <input id={box} ref={k ? undefined : attach} value={value} maxLength={200} translate="no" spellCheck={false} autoCapitalize={setCapitals ? 'characters' : 'off'} autoComplete="off" autoCorrect="off"
                  inputMode="text" aria-describedby={`${box}-read`} aria-invalid={notice === 'empty' ? true : undefined}
                  onChange={event => onAnswer(parts.map((old, j) => (j === k ? event.target.value.replace(/[\r\n]+/g, ' ') : old)).join('\n'))}/>
                <small id={`${box}-read`} className="trace-set-read">{set && <>{readBefore}<code translate="no" lang="en" dir="ltr">{setText(set)}</code>{readAfter}</>}</small>
              </div>
            );
          })}
        </fieldset>
      ) : grid ? (
        <fieldset className="trace-sets" aria-describedby={`${id}-answer-help ${id}-notice`}>
          <legend>{t.answerLabelGrid}</legend>
          <p id={`${id}-answer-help`} className="trace-help">{t.answerHelpGrid}{grid.parts.some(part => part.ask.of === 'centre' && part.ask.what === 'letter') && ` ${t.answerHelpGridLetter}`}</p>
          {grid.parts.map((part, k) => {
            const box = k ? `${id}-answer-${k}` : `${id}-answer`;
            // A count is never below 0, and gridProblems refuses a sum below 0: a number pad. A determinant can be
            // (2567m Q9's -6), and a centre can be a letter. A letter is marked as printed, so a phone starts in capitals.
            const pad = part.ask.of === 'sum' || part.ask.of === 'count';
            const letter = part.ask.of === 'centre' && part.ask.what === 'letter';
            return (
              <div className="trace-set" key={k}>
                <label htmlFor={box}><Prose text={gridPartName(locale, part)}/> =</label>
                <input id={box} ref={k ? undefined : attach} value={gridParts[k]} maxLength={12} translate="no" spellCheck={false} autoCapitalize={letter ? 'characters' : 'off'} autoComplete="off" autoCorrect="off"
                  inputMode={pad ? 'numeric' : 'text'} aria-invalid={notice === 'empty' ? true : undefined}
                  onChange={event => onAnswer(gridParts.map((old, j) => (j === k ? event.target.value.replace(/[\r\n]+/g, ' ') : old)).join('\n'))}/>
              </div>
            );
          })}
        </fieldset>
      ) : product ? (
        <fieldset className="trace-matrix" aria-describedby={`${id}-answer-help ${id}-notice`}>
          <legend><Prose text={fill(t.answerLabelProduct, { name: productName })}/></legend>
          <p id={`${id}-answer-help`} className="trace-help"><Prose text={fill(t.answerHelpProduct, { name: productName })}/></p>
          <table className="trace-matrix-boxes" role="presentation">
            <tbody>
              {cells.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => {
                    const box = r || c ? `${id}-answer-${r}-${c}` : `${id}-answer`;
                    // Enter moves on like the working space (matrixNext); the last box's key says Done.
                    const last = r === cells.length - 1 && c === row.length - 1; const next = matrixNext(id, r, c, cells.length, row.length);
                    return (
                      <td key={c}>
                        <input id={box} ref={r || c ? undefined : attach} value={cell} maxLength={8} translate="no" spellCheck={false} autoCapitalize="off" autoComplete="off" autoCorrect="off"
                          inputMode={lesson.answerInput === 'numeric' ? 'numeric' : 'text'} enterKeyHint={last ? 'done' : 'next'} aria-label={fill(t.matrixCell, { name: productName, row: r + 1, column: c + 1 })}
                          aria-invalid={notice === 'empty' ? true : undefined}
                          onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); document.getElementById(next)?.focus(); } }}
                          onChange={event => onAnswer(matrixText(cells.map((old, i) => (i === r ? old.map((value, j) => (j === c ? event.target.value.replace(/[\s,]+/g, '') : value)) : old))))}/>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </fieldset>
      ) : boxes ? (
        <fieldset className="trace-sets" aria-describedby={`${id}-answer-help ${id}-notice`}>
          <legend>{t.answerLabelBoxes}</legend>
          <p id={`${id}-answer-help`} className="trace-help">{t.answerHelpBoxes}</p>
          {codeBoxes.map((box, k) => {
            const input = k ? `${id}-answer-${k}` : `${id}-answer`;
            // The first letter's box is the char: a phone starts in capitals. Every box takes the text keyboard, since a
            // number box may be below 0 (m = -1, j = 0 is right too) and a phone's number pad has no minus key.
            const letter = box.var === boxes.first;
            return (
              <div className="trace-set" key={box.var}>
                <label htmlFor={input}><code translate="no" lang="en" dir="ltr">{box.var}</code> =</label>
                <input id={input} ref={k ? undefined : attach} value={boxParts[k]} maxLength={12} translate="no" spellCheck={false} autoCapitalize={letter ? 'characters' : 'off'} autoComplete="off" autoCorrect="off"
                  inputMode="text" aria-describedby={`${input}-read`} aria-invalid={notice === 'empty' ? true : undefined}
                  onChange={event => onAnswer(boxParts.map((old, j) => (j === k ? event.target.value.replace(/[\r\n]+/g, ' ') : old)).join('\n'))}/>
                {/* What this box takes, as C reads it (Relief's 09:05 P3): single quotes, never double. Its own id: the
                    first box's input is ${id}-answer, and ${id}-answer-help is the fieldset's help (Relief's 10:04 P3). */}
                <small id={`${input}-read`} className="trace-set-read">{letter ? t.answerHelpBoxChar : t.answerHelpBoxNumber}</small>
              </div>
            );
          })}
        </fieldset>
      ) : number ? (
        <>
          <label htmlFor={`${id}-answer`}>{number === 'blank' ? t.answerLabelBox : t.answerLabelSum}</label>
          <p id={`${id}-answer-help`} className="trace-help">{t.answerHelpNumber}</p>
          <input id={`${id}-answer`} ref={attach} className="trace-number" value={answer} maxLength={12} translate="no" spellCheck={false}
            autoCapitalize="off" autoComplete="off" autoCorrect="off" inputMode={lesson.answerInput === 'numeric' ? 'numeric' : 'text'}
            aria-describedby={`${id}-answer-help ${id}-notice`} aria-invalid={notice === 'empty' ? true : undefined}
            onChange={event => onAnswer(event.target.value)}/>
        </>
      ) : (
        <>
          <label htmlFor={`${id}-answer`}>{t.answerLabel}</label>
          <p id={`${id}-answer-help`} className="trace-help">{t.answerHelp}</p>
          <textarea id={`${id}-answer`} ref={attach} value={answer} rows={3} maxLength={2000} translate="no" spellCheck={false}
            autoCapitalize={capitalsOnly(ctx.trace.stdout) ? 'characters' : 'off'} autoComplete="off" autoCorrect="off" inputMode={lesson.answerInput === 'numeric' ? 'numeric' : 'text'}
            aria-describedby={`${id}-answer-help ${id}-notice`} aria-invalid={notice === 'empty' ? true : undefined}
            onChange={event => onAnswer(event.target.value)}/>
        </>
      )}
      <p id={`${id}-notice`} role="alert" className="trace-error">{notice === 'empty' ? t.writeFirst : ''}</p>
      <div className="trace-row trace-answer-tools">
        {printed && <label className="trace-check"><input type="checkbox" checked={spaces} onChange={event => setSpaces(event.target.checked)}/>{t.showSpaces}</label>}
        <details className="trace-marking">
          <summary>{fill(t.markSummary, { points: pointsText(t, lesson.points) })}</summary>
          <p className="trace-help"><Prose text={fill(sets ? t.markSchemeSets : grid ? t.markSchemeGrid : product ? t.markSchemeProduct : boxes ? t.markSchemeBoxes : number ? t.markSchemeNumber : lesson.spacing === 'exact' ? t.markSchemeExact : t.markScheme, { points: pointsText(t, lesson.points) })}/></p>
        </details>
      </div>
      {printed && spaces && <p className="trace-preview">{t.checkerReads} <code translate="no" lang="en" dir="ltr">{read || t.emptyAnswer}</code></p>}
      {/* Pinned to the bottom of a fitted side panel (the overhaul, audit P1-2): Hand in is always in view. */}
      <div className="trace-row trace-hand-in-row">
        <button type="button" id={`${id}-hand-in`} className="trace-btn" data-primary="" aria-disabled={saving || undefined} onClick={() => onHandIn()}>
          <Send size={18} aria-hidden="true"/>{saving ? t.handingIn : t.handIn}
        </button>
        {changed && <span className="trace-chip">{t.changedSince}</span>}
      </div>
      {notice === 'predict' && (
        <div className="trace-nudge" role="group" aria-labelledby={`${id}-nudge`}>
          <p id={`${id}-nudge`} role="alert">{t.nudge}</p>
          <div className="trace-row">
            <button type="button" className="trace-btn" onClick={onChoosePrediction}>{t.nudgeChoose}</button>
            <button type="button" className="trace-btn" onClick={() => onHandIn(true)}>{t.nudgeSkip}</button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="trace-error">{error}</p>}
    </section>
  );
}
