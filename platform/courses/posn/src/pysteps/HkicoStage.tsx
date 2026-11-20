import { useEffect, useState } from 'react';
import { DesertStage } from '../blocks/Stage3DSlot.tsx';
import { SpriteStage } from '../blocks/SpriteStage.tsx';
import type { BlockRunResult, StageFrame } from '../blocks/program.ts';
import type { BlockProgram } from '../blocks/run.ts';
import { stage3dOf, worldOf } from '../blocks/world.ts';
import { shown } from '../blocks/scratch3d.ts';
import type { Locale } from '../types.ts';
import type { PyRunnerStep } from './types.ts';
import { hkicoIsland, islandCopy, islandFrame } from './islands-hkico.ts';
import './hkico-stage.css';

export interface IslandReplay {
  program: BlockProgram;
  steps: readonly PyRunnerStep[];
  input?: readonly string[];
  /** The already executed authorized replay; public recorded Learn runners omit it. */
  result?: BlockRunResult;
  at: number;
}

/** Only receives public Learn programs or an explicitly opened, authorized replay.
 * No answer, goal, check callback or independent playback clock belongs here. */
/** Before any replay the stage shows the empty desert with the sprite home at the centre (x 0, y 0, facing right):
 * no program, no answer, nothing of the step. */
const home: StageFrame = { sprite: { x: 0, y: 0, direction: 90, saying: '' }, strokes: [], walks: [] };

/** `bare` (C2, Owner 20 Nov): inside the lesson's stage zone the game is the whole zone. No heading or story text over it
 * (the story is Pong's line in the stage foot), the desert shows before a replay too, and the readings are one slim row
 * under the picture, inside the frame, never over it. Without `bare` (the stacked phone/card flow) it is unchanged. */
export function HkicoStage({ lesson, locale, replay, bare }: { lesson: string; locale: Locale; replay?: IslandReplay; bare?: boolean }) {
  // C4: a 'board' island (Blockly) has no sprite to draw; its runner is the board, so it never runs or draws a stage here.
  const found = hkicoIsland(lesson);
  const island = found?.mechanic === 'board' ? undefined : found;
  const code = replay && JSON.stringify(replay.program);
  const input = replay?.input?.join('\n') ?? '';
  const supplied = replay?.result;
  const [loaded, setLoaded] = useState<{ code: string; input: string; result?: BlockRunResult }>();
  useEffect(() => {
    if (!island || !code || supplied) return;
    let cancelled = false;
    void import('../blocks/program.ts').then(({ runProgram }) => {
      if (cancelled) return;
      const result = runProgram(code, input, 'scratch', true);
      if (!cancelled) setLoaded({ code, input, result });
    }).catch(() => { if (!cancelled) setLoaded({ code, input }); });
    return () => { cancelled = true; };
  }, [island, code, input, supplied]);
  if (!island) return null;
  const t = islandCopy[locale];
  const current = code && loaded?.code === code && loaded.input === input ? loaded : undefined;
  const run = supplied ?? current?.result;
  // A partial/failed trace is not represented as a successful finished route.
  const frame = replay && run?.kind === 'ok' && !run.traceCut && run.frames && run.steps
    ? islandFrame(run.frames, run.steps, replay.steps, replay.at) : undefined;
  const previous = frame && replay && replay.at > 0 ? run?.frames?.[replay.at - 1] : undefined;
  const ended = !!frame && replay!.steps[replay!.at].line === 0;
  // C3: only a lesson with a 3D world (sc1-l1, and sc1-l2 from Q5) gets the desert; the others keep their own 2D world, as their code steps do.
  const Stage = stage3dOf(lesson) ? DesertStage : SpriteStage;
  if (bare) {
    const reading = frame && <dl className="hkico-bare-reading" lang={locale}>
      <div><dt>{t.position}</dt><dd translate="no">x: {shown(frame.sprite.x)}, y: {shown(frame.sprite.y)}</dd></div>
      {island.mechanic !== 'coordinates' && <div><dt>{t.direction}</dt><dd translate="no">{shown(frame.sprite.direction)}</dd></div>}
      {previous && <div><dt>{t.change}</dt><dd translate="no">x: {shown(frame.sprite.x - previous.sprite.x)}, y: {shown(frame.sprite.y - previous.sprite.y)}</dd></div>}
    </dl>;
    return <div className="hkico-bare" data-fit="" aria-label={island.title[locale]} data-mechanic={island.mechanic} data-replay={frame ? '' : undefined}>
      <div className="hkico-bare-game">
        <Stage run={frame ?? home} label={island.title[locale]} world={worldOf(lesson)} locale={locale} ended={ended} vars={frame ? replay?.steps?.[replay.at]?.vars : undefined}/>
      </div>
      {reading}
      {replay && !frame && <p className="trace-sr" role="status">{supplied || current ? t.unavailable : t.loading}</p>}
    </div>;
  }
  return <section className="hkico-island" aria-label={island.title[locale]} data-mechanic={island.mechanic}>
    <h3>{island.title[locale]}</h3>
    <p>{replay ? island.mission[locale] : island.locked[locale]}</p>
    {!replay ? null : !frame ? <p role="status">{supplied || current ? t.unavailable : t.loading}</p> : <>
      <Stage run={frame} label={island.title[locale]} world={worldOf(lesson)} locale={locale} ended={ended} vars={replay?.steps?.[replay.at]?.vars}/>
      <div className="hkico-island-reading">
        <p>{ended ? t.end : t.before}</p>
        <dl>
          <div><dt>{t.position}</dt><dd translate="no">x: {shown(frame.sprite.x)}, y: {shown(frame.sprite.y)}</dd></div>
          {island.mechanic !== 'coordinates' && <div><dt>{t.direction}</dt><dd translate="no">{shown(frame.sprite.direction)}</dd></div>}
          {previous && <div><dt>{t.change}</dt><dd translate="no">x: {shown(frame.sprite.x - previous.sprite.x)}, y: {shown(frame.sprite.y - previous.sprite.y)}</dd></div>}
        </dl>
      </div>
      <p className="trace-help">{island.learn[locale]}</p>
    </>}
  </section>;
}
