// Builder's preview of the H0 block engine (not part of the app): every sample in both looks, with what the runner
// prints, then the sprite samples in the Scratch-style look beside their stage.
// Serve: node ../../apps/web/node_modules/vite/bin/vite.js courses/posn/scripts/blocks-preview (from platform).
import { createRoot } from 'react-dom/client';
import { BlockView } from '../../src/blocks/BlockView.tsx';
import { runBlocks } from '../../src/blocks/run.ts';
import { runSprite } from '../../src/blocks/sprite.ts';
import { SpriteStage, stageText } from '../../src/blocks/SpriteStage.tsx';
import { samples, spriteSamples } from '../../src/blocks/samples.ts';
import '../../src/trace.css';

// 25a: one run each, Pong part-way to the oasis after an up-then-right walk.
const walked = { sprite: { x: 40, y: 60, direction: 90, saying: '' }, strokes: [], walks: [[[0, 0], [0, 60], [40, 60]]] as [number, number][][] };
const desertSamples = [
  { id: 'l1', title: 'sc1-l1 lantern (unchanged)', world: 'lantern' as const, goal: { x: 100, y: 60, direction: 90 }, run: walked },
  { id: 'l2', title: "sc1-l2 Pong's trail walk (dock)", world: 'dock' as const, goal: { x: 100, y: 60, direction: 90 }, run: walked },
  // repeat 4 { move 60; turn right 90 }: a square, back at the start, one stone per round.
  { id: 'l3', title: "sc1-l3 Pong's glowing trail (path)", world: 'path' as const, goal: { x: 100, y: 60, direction: 90 },
    run: { sprite: { x: 0, y: 0, direction: 0, saying: '' }, strokes: [], walks: [[[0, 0], [60, 0], [60, -60], [0, -60], [0, 0]]] as [number, number][][] } },
  // set d to 90, set steps to 3: dusk over the sand and a board for each variable on the camp's post.
  { id: 'l4', title: "sc1-l4 Pong's numbers at dusk (fireflies)", world: 'fireflies' as const, goal: { x: 100, y: 60, direction: 90 }, run: walked,
    vars: { d: 90, steps: 3 } },
];

createRoot(document.getElementById('root')!).render(
  <main style={{ fontFamily: 'system-ui', padding: 16, maxWidth: 960, margin: '0 auto', display: 'grid', gap: 24 }}>
    <h1>Block engine preview</h1>
    {samples.map(sample => (
      <section key={sample.id} data-sample={sample.id} style={{ display: 'grid', gap: 8 }}>
        <h2>{sample.title}</h2>
        {(['blockly', 'scratch'] as const).map(look => <BlockView key={look} program={sample.program} look={look} label={`${sample.title} (${look})`}/>)}
        <p>Output: <code>{runBlocks(sample.program).output.join(' ')}</code></p>
      </section>
    ))}
    <h1>Sprite stage</h1>
    {spriteSamples.map(sample => {
      const run = runSprite(sample.program);
      return (
        <section key={sample.id} data-sample={sample.id} style={{ display: 'grid', gap: 8 }}>
          <h2>{sample.title}</h2>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', alignItems: 'start' }}>
            <BlockView program={sample.program} look="scratch" label={sample.title}/>
            <SpriteStage run={run} label={`${sample.title}, the stage`}/>
          </div>
          <p>Stage: <code>{stageText(run)}</code></p>
        </section>
      );
    })}
    <h1>2D desert (25a)</h1>
    <p>The HKICO Scratch desert in 2D, the fallback when the 3D desert cannot run. sc1-l1 (lantern) as it was, then sc1-l2 (dock): the compass in the sand, the needle along Pong's direction, the lit number he faces and his tracks; sc1-l3 (path): a glowing stone where each move ended, numbered in order; sc1-l4 (fireflies): dusk over the sand and a wooden board at camp for each variable.</p>
    {desertSamples.map(sample => (['en', 'th'] as const).map(locale => (
      <section key={`${sample.id}-${locale}`} data-sample={`desert-${sample.id}-${locale}`} style={{ display: 'grid', gap: 8 }}>
        <h2>{sample.title} · {locale.toUpperCase()}</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'start' }}>
          {[480, 277, 128].map(width => (
            <div key={width} data-width={width} style={{ width, maxWidth: '100%' }}>
              <SpriteStage run={sample.run} label={`${sample.title}, ${width} px`} world={sample.world} step="write" goal={sample.goal} locale={locale} desert size={width}
                vars={sample.vars}/>
              <small>{width} px</small>
            </div>
          ))}
        </div>
      </section>
    )))}
  </main>,
);
