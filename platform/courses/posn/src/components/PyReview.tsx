// Card 8: the Python and block lessons' done review as the trace review's numbered cards (Explain): Remember, Rule and
// example (the lesson's first hint, never the second, which walks the answer), Your code explained (a run the lesson
// stepped through: what each line did last and the values it changed), Watch out (the trap card) and Words.
// "Before a test" keeps Remember and Watch out. Remember carries a still of the lesson's own game (Q-M6B-1 a): the friends'
// end pose, or a Scratch lesson's stage where that run ends.
import { lazy, Suspense, useState } from 'react';
import type { BlockProgram } from '../blocks/run.ts';
import { worldOf, type World } from '../blocks/world.ts';
import { traceCopy } from '../copy.ts';
import { fill } from '../trace-core.ts';
import type { PyCopy } from '../pysteps/copy.ts';
import type { PyProgram } from '../pysteps/lessons.ts';
import type { PyRunnerStep, PyStepsLesson } from '../pysteps/types.ts';
import type { Locale } from '../types.ts';
import { BeforeTest } from './BeforeTest.tsx';
import { HintBody, keepMai } from './HintBody.tsx';
import { FlatCast } from './FlatCast.tsx';
import { CodeBlock, debugNotes } from './LineRunner.tsx';
import { runLog } from './PyRunLog.tsx';
import { Prose } from './Prose.tsx';
import { TermChips } from './TermChips.tsx';
import { TrapTiles } from './TrapCard.tsx';

type Programs = Readonly<Record<string, PyProgram>>;
type Runners = Readonly<Record<string, readonly PyRunnerStep[]>>;

// The stage still loads the sprite code only when a Scratch lesson's review shows it, as the player's own stage does.
const StageStill = lazy(() => Promise.all([import('../blocks/sprite.ts'), import('../blocks/SpriteStage.tsx')]).then(([{ runSprite }, { SpriteStage }]) => ({
  default: ({ blocks, ...stage }: { blocks: BlockProgram; label: string; world?: World; locale: Locale }) => <SpriteStage run={runSprite(blocks)} {...stage}/>,
})));
const IDLE = { kind: 'idle' } as const;

/** The run the review explains: the first whose program has the trap's line, else the lesson's last run (null: none). */
export function reviewRun(lesson: PyStepsLesson, programs: Programs, runners: Runners) {
  const runs = lesson.steps.flatMap(step => {
    const program = step.runner ? programs[step.runner] : undefined;
    const steps = step.runner ? runners[step.runner] : undefined;
    return program?.code && steps?.length ? [{ code: program.code, steps, blocks: program.blocks }] : [];
  });
  const trap = lesson.trap.code.trim();
  const lineOf = (code: string) => code.split('\n').findIndex(line => line.trim() === trap) + 1;
  const run = runs.find(each => lineOf(each.code) > 0) ?? runs.at(-1);
  return run ? { ...run, trapLine: lineOf(run.code) || undefined } : null;
}

/** The program's own variables whose first value differs from the one it ends with (a call's locals are left out). */
export function runChanges(steps: readonly PyRunnerStep[]) {
  const main = steps[0]?.frame;
  const first = new Map<string, string>();
  for (const step of steps) if (step.frame === main) for (const [name, value] of Object.entries(step.vars)) if (!first.has(name)) first.set(name, value);
  const last = steps.at(-1)?.vars ?? {};
  return [...first].flatMap(([name, from]) => (name in last && last[name] !== from ? [{ name, from, to: last[name]! }] : []));
}

export function PyReview({ id, lesson, locale, t, programs, runners }: {
  id: string; lesson: PyStepsLesson; locale: Locale; t: PyCopy; programs: Programs; runners: Runners;
}) {
  const tc = traceCopy[locale];
  const [beforeTest, setBeforeTest] = useState(false);
  const run = reviewRun(lesson, programs, runners);
  const notes = run ? [...debugNotes(runLog(run.steps, run.code, undefined, t), run.steps.length, run.steps.length - 1)].sort(([a], [b]) => a - b) : [];
  const changes = run ? runChanges(run.steps) : [];
  const stage = lesson.language === 'scratch' ? run?.blocks : undefined;
  return <>
    <BeforeTest id={id} on={beforeTest} onToggle={() => setBeforeTest(on => !on)}/>
    {/* The review as numbered cards (CSS counts them), as the trace review. */}
    <div className="review-cards">
      <div className="review-card" data-kind="remember"><h3>{tc.recapTitle}</h3><p><Prose text={keepMai(lesson.recap[locale])}/></p>
        {!beforeTest && <div className="review-picture" data-kind={stage ? 'stage' : 'cast'}>
          {stage ? <Suspense fallback={null}><StageStill blocks={stage} label={t.stage} world={worldOf(lesson.id)} locale={locale}/></Suspense> : <FlatCast pose="glow" beat={IDLE}/>}
        </div>}
      </div>
      {!beforeTest && <div className="review-card" data-kind="rule"><h3>{tc.ruleTitle}</h3><HintBody hint={lesson.hints[0]} locale={locale}/></div>}
      {!beforeTest && run && (notes.length > 0 || changes.length > 0) && <div className="review-card" data-kind="code">
        <h3>{tc.codeNotesTitle}</h3>
        <CodeBlock code={run.code} current={run.trapLine} label={t.code}/>
        {notes.length > 0 && <ul className="review-notes">{notes.map(([line, note]) => <li key={line}><b>{fill(tc.trapLine, { n: line })}</b> {note}</li>)}</ul>}
        {changes.length > 0 && <>
          <h4 id={`${id}-values`}>{tc.valuesTitle}</h4>
          <table className="review-values" aria-labelledby={`${id}-values`}>
            <thead><tr><th scope="col">{tc.valueName}</th><th scope="col">{tc.valueFirst}</th><th scope="col">{tc.valueAfter}</th></tr></thead>
            <tbody>{changes.map(({ name, from, to }) => <tr key={name}><th scope="row"><code translate="no" lang="en">{name}</code></th><td><code translate="no" lang="en">{from}</code></td><td><code translate="no" lang="en">{to}</code></td></tr>)}</tbody>
          </table>
        </>}
      </div>}
      <div className="review-card trace-trap" data-kind="trap" role="group" aria-labelledby={`${id}-trap-title`}>
        <h3 id={`${id}-trap-title`}>{tc.watchOutTitle}</h3>
        <TrapTiles card={lesson.trap}/>
      </div>
      {!beforeTest && <TermChips id={id} texts={[lesson.recap.en, lesson.hints[0].en, lesson.trap.trap.en, lesson.trap.rule.en]}/>}
    </div>
  </>;
}
