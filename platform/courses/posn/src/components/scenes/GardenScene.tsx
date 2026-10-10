// The nested-loops module's scene, "Garden rows" (PLATFORM_STATE_AND_PLAN §3): the outer loop plants a row, the inner
// loop drops a seed in it. A table with a start column for both loops (one table row per inner pass) groups its rows by
// the outer value: one garden row per outer value, one seed per inner pass, labelled with the child's inner value. A table
// of outer passes (the inner loop runs inside one table row) plants one garden row per table row, labelled with the
// chosen column's value. The seed of the chosen row sprouts when its value fits, wilts to look again. Only the child's own
// values are drawn (never the computer's run), up to the chosen row, in a window of the latest rows.
import { Boxed } from '../Prose.tsx';
import { sourceName } from '../CodeStage.tsx';
import { norm } from '../../trace-core.ts';
import type { GameSceneProps } from './index.ts';

/** The garden rows shown at once: the chosen row's and the ones before it. */
const ROW_WINDOW = 4;
/** The most seeds drawn in a row; more say "+n". */
const SEED_WINDOW = 12;

type Mood = 'fits' | 'look' | 'idle';

/** A seed, a sprout once it fits, a drooping sprout to look again. */
function Plant({ mood, size = 1 }: { mood: Mood; size?: number }) {
  return (
    <svg className="trace-garden-plant" data-mood={mood} viewBox="0 0 32 32" width={Math.round(28 * size)} height={Math.round(28 * size)} aria-hidden="true" focusable="false">
      <ellipse cx="16" cy="28" rx="11" ry="3.5" fill="#6b4a2b"/>
      {mood === 'idle' && <ellipse cx="16" cy="24" rx="4" ry="3" fill="#e8c27a" stroke="#141a2b" strokeWidth="1.5"/>}
      {mood !== 'idle' && <path d={mood === 'fits' ? 'M16 27 L16 12' : 'M16 27 Q17 18 22 16'} stroke="#3f9d55" strokeWidth="2.5" fill="none" strokeLinecap="round"/>}
      {mood === 'fits' && <>
        <path d="M16 17 Q9 14 8 8 Q14 9 16 15 Z" fill="#7ee2a0" stroke="#141a2b" strokeWidth="1.2"/>
        <path d="M16 15 Q23 12 24 6 Q18 7 16 13 Z" fill="#7ee2a0" stroke="#141a2b" strokeWidth="1.2"/>
        <circle cx="16" cy="9" r="3.4" fill="#ffd36e" stroke="#141a2b" strokeWidth="1.2"/>
      </>}
      {mood === 'look' && <path d="M22 16 Q26 18 25 22 Q21 21 22 16 Z" fill="#c9b27a" stroke="#141a2b" strokeWidth="1.2"/>}
    </svg>
  );
}

export function GardenMarker({ happy }: { happy: boolean }) {
  return <Plant mood={happy ? 'fits' : 'idle'} size={0.7}/>;
}

export function GardenScene({ t, locale, recipe, rows, names, at, row: r, col, example, target, current, view, source, ended, roundOf, onPick, soft }: GameSceneProps) {
  // An unchecked box cheers with the 'fits' mood, but its words stay saved / fits your pattern, never right (Relief 08:25 P1).
  const moodWord = (mood: string) => (mood === 'fits' ? `, ${soft === 'pattern' ? t.softPattern : soft === 'saved' ? t.softSaved : t.stageFits}` : mood === 'look' ? `, ${t.stageLook}` : '');
  const mood: Mood = view?.mark === 'fits' ? 'fits' : view?.mark === 'look' ? 'look' : 'idle';
  // Which loop plants and which seeds: a start column for each (2564 Q3's y then x), else the table's rows are the rows.
  const outer = recipe.loop?.outer;
  const outerCol = outer ? recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === outer) : -1;
  const inner = recipe.loop?.name;
  const innerCol = outer && inner ? recipe.cells.findIndex(cell => cell.kind === 'start' && cell.target === inner) : -1;
  const grouped = outerCol >= 0 && innerCol >= 0;
  const upTo = Math.min(r, rows.length - 1);
  // The garden rows up to the chosen table row, each with its seeds (one per table row) and the table rows they came from.
  const beds: { label: string; seeds: { row: number; value: string }[] }[] = [];
  for (let k = 0; k <= upTo; k++) {
    if (grouped) {
      // A blank outer value (not written yet) keeps its seed in the row before, rather than starting a new row (Relief P3).
      const written = norm(rows[k]?.[outerCol]);
      const last = beds.at(-1);
      if (!last || (written && last.label !== written)) beds.push({ label: written || '?', seeds: [] });
      beds.at(-1)!.seeds.push({ row: k, value: norm(rows[k]?.[innerCol]) || '?' });
    } else {
      beds.push({ label: roundOf(k), seeds: [{ row: k, value: norm(rows[k]?.[col]) || '?' }] });
    }
  }
  const shown = beds.slice(-ROW_WINDOW);
  return (
    <div className="trace-game-scene trace-garden" data-ended={ended || undefined}>
      {/* The variables as plant tags: the one being written speaks its sum, as the slimes do. */}
      <div className="trace-garden-tags">
        {names.map((name, k) => {
          const value = at(name); const isTarget = k === target; const own = isTarget ? mood : 'idle';
          const pick = recipe.cells.findIndex(cell => cell.target === name);
          return (
            <button key={name} type="button" className="trace-garden-tag" data-target={isTarget || undefined} data-mood={own} data-source={k === source || undefined}
              disabled={r < example} aria-label={`${name} = ${value || '?'}${moodWord(own)}`} onClick={() => onPick(r, pick)}>
              {isTarget && (
                <span className="trace-game-bubble" aria-hidden="true">
                  {view?.filled ? <code translate="no" lang="en" dir="ltr"><Boxed text={view.filled} locale={locale}/></code>
                    : view?.from ? sourceName(t, recipe.cells[view.from.column], roundOf(r + view.from.row))
                    : current.text ? <code translate="no" lang="en" dir="ltr"><Boxed text={current.text} locale={locale}/></code> : '?'}
                </span>
              )}
              <code className="trace-garden-name" translate="no" lang="en" dir="ltr" aria-hidden="true">{name}</code>
              <code className="trace-garden-value" key={`v-${value}`} data-changed={value ? '' : undefined} translate="no" lang="en" dir="ltr" aria-hidden="true">{value || '?'}</code>
            </button>
          );
        })}
      </div>
      {/* The garden: visual only (the tags above and the stage's live region speak); the latest rows, oldest first. */}
      <ol className="trace-garden-bed" aria-hidden="true">
        {beds.length > shown.length && <li className="trace-garden-more">⋮</li>}
        {shown.map((bed, b) => (
          <li key={`${bed.label}-${b}`} className="trace-garden-row" data-now={bed.seeds.some(seed => seed.row === upTo) || undefined}>
            <code className="trace-garden-label" translate="no" lang="en" dir="ltr">{grouped ? `${outer} = ${bed.label}` : bed.label}</code>
            <span className="trace-garden-seeds">
              {bed.seeds.length > SEED_WINDOW && <span className="trace-garden-count">+{bed.seeds.length - SEED_WINDOW}</span>}
              {bed.seeds.slice(-SEED_WINDOW).map(seed => {
                const now = seed.row === upTo;
                return (
                  <span key={seed.row} className="trace-garden-seed" data-now={now || undefined} data-given={seed.row < example || undefined}>
                    <span className="trace-garden-plant-box" key={now ? `${mood}-${seed.value}` : undefined}><Plant mood={now ? mood : seed.row < example ? 'fits' : 'idle'}/></span>
                    <code translate="no" lang="en" dir="ltr">{seed.value}</code>
                  </span>
                );
              })}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
