import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { boxed } from '../../box.ts';
import { posn2564q2 } from '../../lessons/theory2564.ts';
import { cFamily, cRecipe } from '../../stage/c.ts';
import { deriveRounds, isCharVar, lessonLines, paperRows } from '../../trace-core.ts';
import { copyFor } from '../shared.ts';
import { GameStage } from '../GameStage.tsx';
import { sceneFor } from './index.ts';
import { TrainScene, arrayLiterals, indexName } from './TrainScene.tsx';

describe('the arrays-and-strings game: the letter train (PLATFORM_STATE_AND_PLAN §3)', () => {
  it('reads the array the code prints and the name that indexes it', () => {
    expect(arrayLiterals(["char str[] = {'A','K','F','C'};", 'int x,y,sum = 0;'])).toEqual([{ name: 'str', items: ['A', 'K', 'F', 'C'] }]);
    expect(indexName(['int i = 3 - x;', "int n = str[i]-'A';"], 'str')).toBe('i');
    expect(sceneFor('posn-arrays-strings')).toMatchObject({ Scene: TrainScene, fitsCue: 'beep', roundCue: 'clack' });
  });
  it('lights the carriage at the child’s own i, and never shows n worked out from the array (2564 Q2)', async () => {
    const { lesson, trace } = boxed(posn2564q2, await posn2564q2.trace());
    const code = lessonLines(lesson); const rounds = deriveRounds(trace, lesson.table, code); const recipe = cRecipe(lesson, code);
    const real = rounds.rows.map(round => lesson.table.columns.map(column => round.cells[column.id]?.value ?? ''));
    const i = recipe.cells.findIndex(cell => cell.target === 'i'); const n = recipe.cells.findIndex(cell => cell.target === 'n');
    // The child wrote round 2's i (from the real run) and has not written n yet.
    const own = real[1].map((value, c) => (c === n || c > n ? '' : value));
    const rows = paperRows(rounds, lesson.table, [own]);
    const html = renderToStaticMarkup(createElement(GameStage, {
      id: lesson.id, locale: 'en', t: copyFor('en', lesson), example: lesson.table.example, recipe, family: cFamily, rows, row: 1, col: n,
      chars: new Set(trace.vars.filter(name => isCharVar(trace, name))), charTargets: lesson.table.columns.map(column => isCharVar(trace, column.var)),
      onPick: () => undefined, module: lesson.module, code,
    }));
    expect(html).toContain('class="trace-game-scene trace-train"');
    // Four carriages (the lit one included), one of them lit.
    expect(html.match(/class="trace-train-car"/g)?.length).toBe(4);
    expect(html.match(/data-lit="true"/g)?.length).toBe(1);
    expect(html).toMatch(new RegExp(`class="trace-train-car" data-lit="true"[^>]*>.*?\[${real[1][i]}\]`));
    // n is still blank: its tag says ?, and the right n (real[1][n]) appears nowhere in the train.
    const train = html.slice(html.indexOf('class="trace-train-track"'));
    expect(train).not.toContain(`>${real[1][n]}<`);
    expect(html).toContain('aria-label="n = ?');
  });
});

describe('the letter train in real 3D (v3 plan §2.3, P5)', () => {
  const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  it('mounts only on the main copy in full mode, through the shared gate; a server render keeps the flat track', async () => {
    const scene = read('./TrainScene.tsx');
    expect(scene).toContain("const [want3dHere] = useState(() => island3d('train'));");
    expect(scene).toContain("void import('./train3d.ts')");
    expect(scene).not.toMatch(/^import [^;]*from 'three'/m);
  });
  it('reads only the view the scene holds (letters, the child index, the Director-held mood), and places cars by position in the array alone', async () => {
    const renderer = read('./train3d.ts');
    expect((renderer.match(/^import[^;]*;/gm) ?? []).map(line => line.match(/from '([^']+)'/)?.[1])).toEqual(['three', './beat.ts', './cast3d.ts', './gardenWorld.ts', './stage3d.ts', './trainWorld.ts']);
    const { carX } = await import('./train3d.ts');
    expect([0, 1, 2, 3].map(carX)).toEqual([0, 1.46, 2.92, 4.38].map(x => expect.closeTo(x, 6) as unknown as number));
    // The act is the same for every value: Tao's load and the crate with the child's text; the react reads the mood only.
    expect(renderer).toContain("if (next.phase === 'act' && before?.phase !== 'act') { playTao('load', 2.2); loadCrate(slot, next.ticket); blinkLamp(slot, LAMP_SCAN, TICKET_MS); }");
    // The Owner 00:53/00:55: GPT's Meshy engine, open cart and station art (no roof slab, gold bar or code-made buildings);
    // the station is the authored environment, required: no code-built island and no older station library behind it
    // (Relief 13 Oct 21:23: no old version ships once a rework exists).
    expect(renderer).not.toMatch(/CUTS|CART_SKIP|ROOF|trimmed|station\.glb|IcosahedronGeometry\(0\.85|gatePosts|gateBeam/);
    expect(renderer).not.toMatch(/mergeStationArt|buildGround|buildDusk|urls\.station|station-library|environment\?/);
    expect(renderer).toContain("try { if (!urls.environment) throw new Error('train-environment-missing'); environment = mountTrainEnvironment(stage, await loadModel(urls.environment)); }");
    expect(read('./TrainScene.tsx')).not.toMatch(/station-library|stationLow/);
    expect(read('./TrainScene.tsx')).toContain("carriage: SHARED_MODEL_URLS.carriage");
    // The Owner 22:1x: no lamp on the carts; a detector gate at the station that the car in play rolls into, its lamp and
    // strips blinking amber while it checks and green with the beep (coral for look again), the result held before the
    // next car rolls in; more scenery above Low.
    expect(renderer).not.toMatch(/lampMesh|LAMP_DX/);
    expect(renderer).toContain('const to = GATE_X - carX(k); if (to === alignTo) return;');
    expect(renderer).toContain("hold = { mark: 'fits', until: performance.now() + JOLT_MS + HOLD_MS };");
    expect(renderer).toContain("gateState = blink ? (blink.color === LAMP_SCAN ? 'scan' : 'beep') : mark ?? '';");
    expect(read('./TrainScene.tsx')).toContain("useEffect(() => { if (stops > whistled.current && !quiet && want3d) cue('whistle'); whistled.current = stops; }, [stops]);");
    expect(renderer).toContain("if (next.mood === 'fits') { if (!playTao('fits', 1)) taoNod(); if (!pulling) jolt(slot); lit.set(slot, 'fits'); hooks.cue = 'beep'; blinkLamp(slot, LAMP_FITS, JOLT_MS); hold = { mark: 'fits', until: performance.now() + JOLT_MS + HOLD_MS }; }\n        else if (next.mood === 'look') { lit.set(slot, 'look'); if (!pulling) rollBack(); playTao('timetable', 2); hooks.cue = 'look'; hold = { mark: 'look', until: performance.now() + JOLT_MS + HOLD_MS }; }");
    // The story (the Owner 18:40): box k = car k by layout; a stop reached (a round with no look again) pulls the train on.
    const scene = read('./TrainScene.tsx');
    // Relief 19:06: the beat follows the committed box (row, column, text) after Enter or Tab; stops count settled fitting
    // rounds (sprout) and are held until the beat is over; a fixed round changed back never unloads; the world slides +x.
    expect(scene).toContain('const slot = (beat ? beat.col : col) % carCount;');
    expect(scene).toContain("const ticket = beat ? norm(rows[beat.row]?.[beat.col] ?? '') : '';");
    // Relief 19:23: stops are the rows that have sprouted, counted once at idle (never dip, never pull twice).
    expect(scene).toContain("if (phase === 'idle' && model) for (const each of model.rounds) if (each.sprout) sprouted.current.add(each.row);");
    expect(scene).toContain('const stops = sprouted.current.size;');
    // Relief 19:23 P2: one live 3D train; the phone/tablet pin draws it while the main copy lets go.
    expect(scene).toContain("const [want3dHere] = useState(() => island3d('train'));");
    expect(scene).toContain('const want3d = want3dHere && !pinnedAway;');
    expect(read('../../trace.css')).toContain('.trace-player:has(.trace-train[data-three]){--trace-game-strip:228px}');
    // A pull clears only the crates that were there when it started.
    expect(renderer).toContain('const leaving = crates.slice();');
    // Relief 19:33 P2 2: the stop's cargo and lanterns come from the table (both copies, a remount and a revisit agree),
    // held through a beat; the 3D syncs them at idle, outside a pull.
    expect(scene).toContain('if (phase === \'idle\') heldCargo.current = { cargo: cargoNow, lanterns: lanternsNow };');
    expect(renderer).toContain('if (next.phase !== \'idle\' || pulling) return;');
    // Relief 19:33 P2 1: a tablet pins once the game's scene is out of view, even with its round dots still showing.
    // Relief 19:59 P2 1: with hysteresis (pin under 140 px of the game, unpin only past 220), so it cannot pin and unpin in a loop.
    expect(read('../../TracePlayground.tsx')).toContain('setGameOut(was => seen < (was ? GAME_BACK_PX : GAME_SEEN_PX));');
    // Relief 19:59 P2 2: after a pull the round that left keeps no cargo, even while focus stays on it.
    expect(renderer).toContain('const gone = next.round === departed;');
    expect(renderer).not.toContain('world.position.x = STOP');
    expect(renderer).toContain('departed = before.round; arrived = false; const due = cheerUntil; const id = ++pullWait;');
    // A round's cheer comes first: the pull waits for it (Relief 14 Oct 07:31).
    expect(renderer).toContain('if (performance.now() >= due) pullOn();');
    // The new train for a departed round lights nothing, not even the focused car (review of 27bfa41f).
    // TrainScene: a car's lantern is its box's mark (look again, else fits, else none).
    expect(scene).toContain("return marks.includes('look') ? 'look' as const : marks.includes('fits') ? 'fits' as const : '' as const;");
    // The Owner 20:1x/20:2x: open wagons (GPT's overnight cart has no roof), the train leaves and a new empty one rolls in,
    // and the lanterns show the mark: green for fits, coral for look again.
    expect(renderer).toContain("template.traverse(node => { const mesh = node as THREE.Mesh; if (mesh.isMesh) carParts.push(");
    expect(renderer).toContain('const e = (t - 0.5) / 0.5; shift = LEAVE * (1 - e) * (1 - e);');
  });
  it('the cast is the Owner-approved model, byte-identical to its source and pinned by hash', () => {
    const provenance = JSON.parse(read('./island-assets/provenance.json')) as { files: Record<string, { bytes: number; sha256: string }> };
    for (const [file, pin] of Object.entries(provenance.files)) {
      const shared = file === 'train-engine.glb' ? 'engine.glb' : file === 'train-cart.glb' ? 'cart.glb' : null;
      const bytes = readFileSync(new URL(shared ? `../../../../../packages/lantern-art/assets/models/${shared}` : `./island-assets/${file}`, import.meta.url));
      expect(bytes.length, file).toBe(pin.bytes);
      expect(createHash('sha256').update(bytes).digest('hex'), file).toBe(pin.sha256);
    }
  });
});

describe('the Longan Meadow in real 3D (v3 plan §2.3, P5)', () => {
  const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  it('mounts only on the main copy in full mode with room for the ring (phones keep the flat slimes)', () => {
    const scene = read('./SlimeScene.tsx');
    expect(scene).toContain("const [want3d] = useState(() => !quiet && island3d('meadow'));");
    expect(scene).toContain('setRoomy((sceneRef.current?.clientWidth ?? 0) >= MEADOW_MIN_PX)');
    expect(scene).toContain('const on3d = want3d && roomy && names.length <= 4 && !failed;');
    expect(scene).toContain("void import('./meadow3d.ts')");
    // Relief 18:24/18:48: the act aims at the committed slime in every phase; 3D shows only once every slime is laid out.
    expect(scene).toContain('const meadowView: MeadowView = { count: names.length, actor: commit ? commitSlime : target, source: operation.source, operation: operation.kind, moods: names.map((_, k) => moodOf(k)), phase, ended, cheer, won: won || finale > 0, friend };');
    expect(scene).toContain('const shown3d = on3d && ready && !!layout && layout.slimes.length === names.length;');
    const renderer = read('./meadow3d.ts');
    expect(renderer).toContain('if (!layout.slimes.length) return;');
    expect(renderer).toContain('if (!disposed && building === pending) onLost();');
    expect(read('../../trace.css')).toContain('.trace-slimes[data-three] .trace-game-slot{position:absolute;animation-name:none;transform:translate(-50%,-100%);z-index:1}');
    // A standalone translate is dropped by the production CSS minifier (Relief 18:48): position with transform only.
    expect(read('../../trace.css')).not.toMatch(/^\.trace-slimes\[data-three\][^{]*\{[^}]*[;{]translate:/m);
    expect(scene).not.toMatch(/^import [^;]*from 'three'/m);
  });
  it('places each slime by its index and the count alone (identical before any value is written), and reads only the meadow view', async () => {
    const { ringSpot } = await import('./meadow3d.ts');
    const spots = [0, 1, 2].map(k => ringSpot(k, 3, false));
    expect(spots).toEqual([0, 1, 2].map(k => ringSpot(k, 3, false)));
    expect(spots.every(spot => Math.abs(spot.x) >= 1.6)).toBe(true);
    // Fits steps into the ring: nearer Wun than the outer spot.
    expect(Math.hypot(ringSpot(0, 3, true).x, ringSpot(0, 3, true).z + 1.6)).toBeLessThan(Math.hypot(spots[0]!.x, spots[0]!.z + 1.6));
    const renderer = read('./meadow3d.ts');
    expect((renderer.match(/^import[^;]*;/gm) ?? []).map(line => line.match(/from '([^']+)'/)?.[1])).toEqual(['three', './beat.ts', './cast3d.ts', './dusk.ts', './gardenWorld.ts', './stage3d.ts', './meadowWorld.ts']);
    // The act delivers the entry (including output, which has no target slime); the react reads the mood only.
    expect(renderer).toContain("if (next.phase === 'act' && before?.phase !== 'act') deliver(next);");
    // The react is by the mark only: a named reaction clip when the model carries it, else the nearest clip or a coded squash.
    expect(renderer).toContain("if (mood === 'fits') { if (!playFirst(wun, ['fits'])) wun.play('count', { speed: 2.5 }); if (slime && !playFirst(slime.cast, ['fits'])) pop(slime.cast.root, 0.3, 320); }");
    expect(renderer).toContain("else if (mood === 'look') { playFirst(wun, ['look']); if (!slime || !playFirst(slime.cast, ['look'])) wobble(next.actor); }");
  });
});

// Gate A finding 1 (the Owner 14 Oct: "when you got sequence right no celebration from character"): a round finished right
// reaches every scene's characters, and the lesson won or ended plays the big celebration.
describe('the celebration when a round is right (A9, the fifth moment)', () => {
  const read = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8');
  it('the frame raises one cheer per round finished right, with the round sound, and hands it and the goal to the scene', () => {
    const frame = read('../GameStage.tsx');
    expect(frame).toContain('setCheer(count => count + 1); setCheering(true);');
    expect(frame).toContain('cheer={cheer} won={won}');
    expect(frame).toContain('data-cheer={cheering || won || undefined}');
  });
  it('Wun and the slimes, Captain Tao, and Tumtum with Mok each cheer for it; won counts as finished', () => {
    const meadow = read('./meadow3d.ts'), train = read('./train3d.ts'), garden = read('./garden3d.ts'), scene = read('./GardenScene.tsx');
    for (const source of [meadow, train]) {
      expect(source).toContain('const finished = !!next.ended || !!next.won;');
      expect(source).toContain('(next.cheer ?? 0) > (before.cheer ?? 0)');
    }
    expect(meadow).toContain("fitted(wun, 'celebrate', ROUND_CHEER_MS)");
    expect(train).toContain("taoFitted('celebrate')");
    expect(garden).toContain('cheerJump(1); nudge(lantern, 0.3, 420);');
    // A remount never replays an old round's cheer.
    expect(scene).toContain('if (cheer > cheered.current) view.current?.cheer(); cheered.current = cheer;');
  });
  it('the still scenes hold a mark for the cheer; the hop needs motion allowed: never in calm, and Lite plays it from liteMotion.css', () => {
    const css = readFileSync(new URL('../../trace.css', import.meta.url), 'utf8');
    expect(css).toContain('.trace-game[data-cheer]>.trace-game-scene:not([data-three])::before{content:"★ ★ ★"');
    expect(css).toContain('html:not([data-motion=calm]):not([data-lite]) .trace-game[data-cheer]>.trace-game-scene:not([data-three]) .revised-friend-art:not([data-friend=mok]){animation:trace-cheer-hop');
    expect(css).toContain('html:not([data-motion="calm"]):not([data-lite]) .trace-confetti i{animation');
    // Lite A (PLAN item 4): Lite plays the cheer and the confetti one-shots, but still no garden breathing on a slow machine.
    const lite = readFileSync(new URL('../liteMotion.css', import.meta.url), 'utf8');
    expect(lite).toContain('html[data-lite]:not([data-reduced]) .trace-game[data-cheer]>.trace-game-scene:not([data-three]) .revised-friend-art:not([data-friend=mok]):not(.lite2d>img){animation:trace-cheer-hop');
    expect(lite).toContain('html[data-lite]:not([data-reduced]) .trace-confetti i{animation:trace-confetti');
    expect(css).not.toMatch(/html:not\(\[data-motion=calm\]\) [^{]*\.garden-breathe\{animation/);
  });
});
