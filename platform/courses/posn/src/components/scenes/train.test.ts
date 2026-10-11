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
    expect((renderer.match(/^import[^;]*;/gm) ?? []).map(line => line.match(/from '([^']+)'/)?.[1])).toEqual(['three', './beat.ts', './cast3d.ts', './dusk.ts', './gardenWorld.ts', './stage3d.ts']);
    const { carX } = await import('./train3d.ts');
    expect([0, 1, 2, 3].map(carX)).toEqual([0, 1.46, 2.92, 4.38].map(x => expect.closeTo(x, 6) as unknown as number));
    // The act is the same for every value: Tao's load and the crate with the child's text; the react reads the mood only.
    expect(renderer).toContain("if (next.phase === 'act' && before?.phase !== 'act') { playTao('load', 2.2); loadCrate(slot, next.ticket); blinkLamp(slot, LAMP_SCAN, TICKET_MS); }");
    // The Owner 20:5x: the corner posts and the engine's thin cab roof are cut (copies, by height), the detector lamp sits on
    // the back of each cart, and the train whistles once as it leaves a stop.
    expect(renderer).toContain("const CUTS: Record<string, number> = { 'engine-ink': 1.55 };");
    // The Owner 00:0x: no gold bar around the carts (the trim is left off), and GPT's station stands behind the track above
    // Low (its own water, foam, grass, rocks and small cart hidden), in place of the code-made house.
    expect(renderer).toContain("const CART_SKIP = new Set(['carriage-teal', 'carriage-gold']);");
    expect(renderer).toContain("const STATION_SKIP = new Set(['train-water', 'train-foam', 'train-grass', 'train-rock', 'train-car']);");
    expect(renderer).toContain("low ? Promise.resolve(null) : loadModel(urls.station)");
    expect(renderer).toContain('group.add(station); rich.push(station);');
    expect(renderer).not.toMatch(/station house|houseWall|chimney/);
    expect(read('./TrainScene.tsx')).toContain("station: new URL('./island-assets/station.glb', import.meta.url).href");
    // The Owner 22:1x: no lamp on the carts; a detector gate at the station that the car in play rolls into, its lamp and
    // strips blinking amber while it checks and green with the beep (coral for look again), the result held before the
    // next car rolls in; more scenery above Low.
    expect(renderer).not.toMatch(/lampMesh|LAMP_DX/);
    expect(renderer).toContain('const to = GATE_X - carX(k); if (to === alignTo) return;');
    expect(renderer).toContain("hold = { mark: 'fits', until: performance.now() + JOLT_MS + HOLD_MS };");
    expect(renderer).toContain("gateState = blink ? (blink.color === LAMP_SCAN ? 'scan' : 'beep') : mark ?? '';");
    expect(read('./TrainScene.tsx')).toContain("useEffect(() => { if (stops > whistled.current && !quiet && want3d) cue('whistle'); whistled.current = stops; }, [stops]);");
    expect(renderer).toContain("if (next.mood === 'fits') { if (!pulling) jolt(slot); lit.set(slot, 'fits'); hooks.cue = 'beep'; blinkLamp(slot, LAMP_FITS, JOLT_MS); hold = { mark: 'fits', until: performance.now() + JOLT_MS + HOLD_MS }; }\n        else if (next.mood === 'look') { lit.set(slot, 'look'); if (!pulling) rollBack(); playTao('timetable', 2); hooks.cue = 'look'; hold = { mark: 'look', until: performance.now() + JOLT_MS + HOLD_MS }; }");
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
    expect(read('../../trace.css')).toContain('.trace-player:has(.trace-train[data-three]){--trace-game-strip:176px}');
    // A pull clears only the crates that were there when it started.
    expect(renderer).toContain('const leaving = crates.slice(); let swapped = false;');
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
    expect(renderer).toContain('if (before && next.stops > before.stops) { departed = before.round; arrived = false; pullOn(); }');
    // The new train for a departed round lights nothing, not even the focused car (review of 27bfa41f).
    expect(renderer).toContain('template.getObjectByName(ROOF)?.removeFromParent();');
    // TrainScene: a car's lantern is its box's mark (look again, else fits, else none).
    expect(scene).toContain("return marks.includes('look') ? 'look' as const : marks.includes('fits') ? 'fits' as const : '' as const;");
    // The Owner 20:1x/20:2x: the roof slab is left off (it read as a black line), the train leaves and a new empty one
    // rolls in, and the lanterns show the mark: green for fits, coral for look again.
    expect(renderer).toContain("if (mesh.isMesh && !CART_SKIP.has(mesh.name)) carParts.push(");
    expect(renderer).toContain('const e = (t - 0.5) / 0.5; shift = LEAVE * (1 - e) * (1 - e);');
  });
  it('the cast is the Owner-approved model, byte-identical to its source and pinned by hash', () => {
    const provenance = JSON.parse(read('./island-assets/provenance.json')) as { files: Record<string, { bytes: number; sha256: string }> };
    for (const [file, pin] of Object.entries(provenance.files)) {
      const bytes = readFileSync(new URL(`./island-assets/${file}`, import.meta.url));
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
    expect(scene).toContain("void import('./meadow3d.ts')");
    // Relief 18:24/18:48: the act aims at the committed slime in every phase; 3D shows only once every slime is laid out.
    expect(scene).toContain('const meadowView: MeadowView = { count: names.length, actor: commitSlime >= 0 ? commitSlime : target, moods: names.map((_, k) => moodOf(k)), phase };');
    expect(scene).toContain('const shown3d = on3d && ready && !!layout && layout.slimes.length === names.length;');
    const renderer = read('./meadow3d.ts');
    expect(renderer).toContain('if (!layout.slimes.length) return;');
    expect(renderer).toContain('.catch(() => onLost());');
    expect(read('../../trace.css')).toContain('.trace-slimes[data-three] .trace-game-slot{position:absolute;animation-name:none;transform:translate(-50%,-100%);z-index:1}');
    // A standalone translate is dropped by the production CSS minifier (Relief 18:48): position with transform only.
    expect(read('../../trace.css')).not.toMatch(/^\.trace-slimes\[data-three\][^{]*\{[^}]*[;{]translate:/m);
    expect(scene).not.toMatch(/^import [^;]*from 'three'/m);
  });
  it('places each slime by its index and the count alone (identical before any value is written), and reads only the meadow view', async () => {
    const { ringSpot } = await import('./meadow3d.ts');
    const spots = [0, 1, 2].map(k => ringSpot(k, 3, false));
    expect(spots).toEqual([0, 1, 2].map(k => ringSpot(k, 3, false)));
    expect(spots[1]!.x).toBeCloseTo(0, 6);
    // Fits steps into the ring: nearer Wun than the outer spot.
    expect(Math.hypot(ringSpot(0, 3, true).x, ringSpot(0, 3, true).z + 1.6)).toBeLessThan(Math.hypot(spots[0]!.x, spots[0]!.z + 1.6));
    const renderer = read('./meadow3d.ts');
    expect((renderer.match(/^import[^;]*;/gm) ?? []).map(line => line.match(/from '([^']+)'/)?.[1])).toEqual(['three', './beat.ts', './cast3d.ts', './dusk.ts', './gardenWorld.ts', './stage3d.ts']);
    // The act is the same for every value (that slime hops); the react reads the mood only.
    expect(renderer).toContain("if (next.phase === 'act' && before?.phase !== 'act' && next.actor >= 0) hop(next.actor);");
    expect(renderer).toContain("if (mood === 'fits') wun.play('count', { speed: 2.5 });\n      else if (mood === 'look') wobble(next.actor);");
  });
});
