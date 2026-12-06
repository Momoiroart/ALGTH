// The choice card (fastx phase 1): pick the output, tick every true sentence, pick the program, or fill one tile. It
// knows the options, never which is right: the answer goes to the server, and each judged option then shows its note.
import { useRef, type CSSProperties, type FocusEvent, type ReactNode } from 'react';
import { Check, X } from 'lucide-react';
import { Prose } from './Prose.tsx';
import './question-media.css';
import { OrderLines } from './OrderLines.tsx';
import { useScrollStop } from './scrollStop.ts';
import { fill } from '../trace-core.ts';
import type { Locale } from '../types.ts';
import type { PyCopy } from '../pysteps/copy.ts';
import type { PyAsk } from '../pysteps/types.ts';

type Choice = Extract<PyAsk, { kind: 'choice' }>;

/** An HKICO paper-style card set: 5 cards, lettered A-E like the paper, so hint 2 can say "Answer: B" (POSN steps have 4 at most). */
export const paperCards = (ask: Choice) => ask.options.length === 5;
/** A paper card that is an outcome, not printed output ("None of the above", "Runtime Error", "Error: invalid syntax"):
 * body text, not the code font (Relief 20 Oct P1). */
export const plainCard = (text: string) => /^(?:None of the above|No Output|Runtime Error|Error(?:: [a-z ]+)?)$/.test(text);
/** An output card whose Thai differs from its English is a sentence about the run ("An error", Q-3's
 * "Runtime Error (เกิดข้อผิดพลาดตอนรัน)"), never printed output: real output is the same in both languages.
 * Only for output cards: a tile's Thai gloss ("3 (คี่ บวก)") is still a value (Relief 27 Oct). */
export const outcomeCard = (text?: { en: string; th: string }) => !!text && text.th !== text.en;

/** Every option a short value in both languages (a number or a word, 6 characters at most), never code or a sentence:
 * REWORK sets them as tiles, all in one row from 600 px, 3 + 2 on a phone (Relief 31 Oct 07:02, lesson-rework.css). */
export const shortCards = (ask: Choice) => (ask.mode === 'output' || ask.mode === 'tile') && ask.options.length > 1
  && ask.options.every(option => !option.code && !option.media && [option.text?.en, option.text?.th].every(text => !!text?.trim() && text.trim().length <= 6));

/** A tile set's longest value in this language, in characters: from 600 px each tile is at least that wide, so a value is
 * never cut (Relief H8 item 1, 10 Nov 01:43, lesson-rework.css). */
// H8b (Relief 10 Nov 04:10, major 1): under 600 px a set whose longest value has 3 characters or more is `data-tile-wide`,
// 2 tiles per row, so a value never spills out of its tile at 390 or 360 (3 per row leave about 47 px for the value).
export const tileWidth = (ask: Choice, locale: Locale) => Math.max(1, ...ask.options.map(option => [...(option.text?.[locale] ?? '').trim()].length));

/** A paper set of printed outputs where one runs over several lines (py3's loops print a column of numbers): one full-width
 * row per card stacks taller than the answer column beside the stage, so from 600 px REWORK sets them side by side, 3 + 2
 * (Relief H8 item 2, 10 Nov 01:43, lesson-rework.css). Short values stay tiles. */
export const multiLineCards = (ask: Choice) => paperCards(ask) && ask.mode === 'output' && !shortCards(ask)
  && ask.options.some(option => !option.code && (option.text?.en ?? '').trim().includes('\n'));

/** A paper set whose every card is one short line (18 characters at most in this language): the lesson's task zone sets
 * them two to a row where two fit, as the mock's answer cards stand (Relief 14 Nov P1 #6: card C cut under "More below"
 * at 1920 with the five cards one per row). Many-line sets keep their own layout. */
export const pairCards = (ask: Choice, locale: Locale) => paperCards(ask) && !multiLineCards(ask)
  && ask.options.every(option => { if (option.media) return false; const text = (option.code ?? option.text?.[locale] ?? '').trim(); return !!text && !text.includes('\n') && [...text].length <= 18; });

/** The answer as the server hashes it: one id, or the ticked ids sorted and joined by commas. */
export const choiceAnswer = (picked: ReadonlySet<string>) => [...picked].sort().join(',');

const codeLines = (code: string) => code.replace(/\n$/, '').split('\n');
/** An option's code keeps its lines (white-space: pre) and scrolls sideways when they are wider than the card; then it is a
 * tab stop, so a keyboard can scroll it (axe scrollable-region-focusable). A click on it still picks the option: the label
 * only skips interactive content, and a tab stop is not. It has no role or name of its own (Relief 29 Oct 17:03): inside
 * the option's label, an aria-label would replace the code in the radio's name ("A The program"). */
function OptionCode({ text, children }: { text: string; children: ReactNode }) {
  const box = useRef<HTMLElement>(null); const scrolls = useScrollStop(box, text);
  return <code ref={box} tabIndex={scrolls ? 0 : undefined} translate="no" lang="en" dir="ltr">{children}</code>;
}
/** For a pick-the-program step: the 0-based lines that are not the same in every option (highlighted in each, so the
 * child compares only those, clarity list §2 L5 step 6). */
export const differingLines = (codes: readonly string[]) => {
  const split = codes.map(codeLines);
  const longest = Math.max(0, ...split.map(lines => lines.length));
  return new Set(Array.from({ length: longest }, (_, i) => i).filter(i => split.some(lines => lines[i] !== split[0]![i])));
};

/** `notes`: the options whose note shows (the player decides: the judged pick, or the wrongly ticked ones in a rescue). */
/** `order`: whether a program option shows its Order lines (the player holds them back until a pick-the-program step is answered). */
/** `judged`: the picked cards the verdict speaks for, right or wrong (round 2: the mark sits on the card, icon + colour + words). */
/** `marked` (O14): the right options "Show me how" marked; the child still picks them and presses Check. */
/** `test`: an HKICO full test. Its cards pair up as the English cards do, so a Thai gloss on one card ("Runtime Error
 * (เกิดข้อผิดพลาดตอนรัน)") wraps inside its card and never drops the Thai set to one card per row (Relief 18 Nov 14:03 N1). */
export function ChoiceCard({ id, ask, picked, onPick, notes, locale, t, disabled, order = true, judged, marked, test = false, letterOnce = false }: {
  id: string; ask: Choice; picked: ReadonlySet<string>; onPick: (next: Set<string>) => void; notes: ReadonlySet<string>; locale: Locale; t: PyCopy; disabled: boolean; order?: boolean; judged?: ReadonlyMap<string, 'right' | 'wrong'>; marked?: ReadonlySet<string>; test?: boolean;
  /** The nine HKICO paper sets only (QA 14:54): an option whose text is just its own letter is said once, by the letter. */
  letterOnce?: boolean;
}) {
  const many = !!ask.many;
  const howMany = many && ask.count ? fill(ask.mode === 'program' ? t.pickCountProgram : t.pickCount, { n: ask.count }) : many ? t.pickMany : t.pickOne;
  const letters = paperCards(ask); const tiles = shortCards(ask); const pairs = pairCards(ask, test ? 'en' : locale);
  const differ = ask.mode === 'program' ? differingLines(ask.options.map(option => option.code ?? '')) : new Set<number>();
  const toggle = (option: string) => {
    if (!many) return onPick(new Set([option]));
    const next = new Set(picked); if (next.has(option)) next.delete(option); else next.add(option); onPick(next);
  };
  // H8b (Relief 10 Nov 04:10, minor 6): the radio sits at the card's top, so focusing it scrolled only the radio into view and
  // a tall card's last lines stayed under the action row (834 TH py3-l4, 1366x657 py3-l5). The whole card comes into view;
  // the page's scroll-padding (the row's height) and the step's keep it clear of the row. 'nearest' moves nothing in view.
  const showCard = (event: FocusEvent<HTMLInputElement>) => event.currentTarget.closest?.('li')?.scrollIntoView?.({ block: 'nearest' });
  return (
    <fieldset className="py-choice" data-mode={ask.mode} data-paper={letters || undefined} data-tiles={tiles || undefined} data-tile-wide={(tiles && tileWidth(ask, locale) >= 3) || undefined} data-lines={multiLineCards(ask) || undefined} data-pairs={pairs || undefined} disabled={disabled}>
      <legend className="trace-sr">{howMany}</legend>
      <p className="trace-help" aria-hidden="true">{howMany}</p>
      {/* G2 item 6: paired cards carry their longest value, so a card is never narrower than its value needs (lessonFlow.css). */}
      <ul style={tiles ? { '--tile-ch': tileWidth(ask, locale) } as CSSProperties : pairs ? { '--pair-ch': Math.max(...ask.options.map(option => [...(option.code ?? option.text?.[test ? 'en' : locale] ?? '').trim()].length)) } as CSSProperties : undefined}>
        {ask.options.map((option, index) => {
          const on = picked.has(option.id); const mark = judged?.get(option.id);
          // Relief O14 review: the input points at the tag, so a screen reader hears which card is the answer.
          const tag = !mark && marked?.has(option.id) ? `${id}-${option.id}-marked` : undefined;
          return (
            <li key={option.id} data-picked={on || undefined} data-judged={mark} data-marked={marked?.has(option.id) || undefined}>
              {tag && <span id={tag} className="py-marked">{t.shownTab}</span>}
              {mark &&<span className="py-judged" aria-hidden="true">{mark === 'right' ? <Check size={16} strokeWidth={3}/> : <X size={16} strokeWidth={3}/>}</span>}
              <label>
                <input type={many ? 'checkbox' : 'radio'} name={`${id}-choice`} checked={on} onChange={() => toggle(option.id)} aria-describedby={tag} data-testid={`choice-${option.id}`} onFocus={showCard}/>
                {letters && <span className="py-option-letter" translate="no">{'ABCDE'[index]}</span>}
                {option.media ? <span className="py-option-media">{option.text && <Prose text={option.text[locale]}/>}<img src={option.media.src} width={option.media.width} height={option.media.height} alt={option.media.alt[locale]} decoding="async"/><span>{option.media.description[locale]}</span></span>
                  : option.code ? <span className="py-option-program">{option.text && <span className="py-option-caption"><Prose text={option.text[locale]}/></span>}
                  <OptionCode text={option.code}>{codeLines(option.code).map((line, i) => <span key={i} className="py-code-line" data-differs={differ.has(i) || undefined}>{line || ' '}{differ.has(i) && <span className="trace-sr"> ({t.differs})</span>}{'\n'}</span>)}</OptionCode>{order && <OrderLines code={option.code} t={t} lines={false}/>}</span>
                  // HKICO papers (Engineer2 14:40): a text that is only this option's own letter is said once, by the letter.
                  : letterOnce && letters && ['en', 'th'].every(l => (option.text?.[l as 'en'] ?? '').trim().toUpperCase() === 'ABCDE'[index]) ? null
                  : letters && (plainCard(option.text?.en ?? '') || (ask.mode === 'output' && outcomeCard(option.text))) ? <span className="py-option-plain">{option.text?.[locale]}</span>
                  : ask.mode === 'tile' || (ask.mode === 'output' && !outcomeCard(option.text)) ? <OptionCode text={option.text?.[locale] ?? ''}>{option.text?.[locale]}</OptionCode>
                  : <span><Prose text={option.text?.[locale] ?? ''}/></span>}
                {letterOnce && option.description && <span className="trace-sr"> {option.description[locale]}</span>}
              </label>
              {mark && <span className="trace-sr">{mark === 'right' ? t.judgedRight : t.judgedWrong}</span>}
              {notes.has(option.id) && <p className="py-note"><Prose text={option.note[locale]}/></p>}
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
