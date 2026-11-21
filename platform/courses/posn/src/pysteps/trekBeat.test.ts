// Q7 G2: Pong acts the run's line on the trail (trekBeat.ts). The beat comes only from the line the player builds from the
// runner's real steps; each kind is its own move and clip, and the beats hang on Pong (the bubble at his head, the sign at
// his paws).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { anchorMoved, castAnchor, stillAnchor, trekBeat, trekLayout } from './trekBeat.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('trekBeat', () => {
  it('gives each beat kind its own move and one of Pong’s own clips', () => {
    const of = (kind: string, ok?: boolean) => trekBeat({ key: `3:${kind}`, kind, ok, alt: false });
    expect(of('var')).toEqual({ key: '3:var', move: 'carry', clip: 'hop', alt: false });
    expect(of('test', true)).toMatchObject({ move: 'nod', clip: 'hop' });
    expect(of('test', false)).toMatchObject({ move: 'tilt', clip: 'pop-point' });
    expect(of('round')).toMatchObject({ move: 'lap', clip: 'hop' });
    expect(of('print')).toMatchObject({ move: 'speak', clip: 'wave' });
    expect(of('error')).toMatchObject({ move: 'wobble', clip: 'pop-point' });
    const moves = ['var', 'round', 'print', 'error'].map(kind => of(kind)!.move).concat(of('test', true)!.move, of('test', false)!.move);
    expect(new Set(moves).size).toBe(6);
  });

  it('is quiet for an idle line or no line, and keeps the line’s key and alternation', () => {
    expect(trekBeat(undefined)).toBeUndefined();
    expect(trekBeat({ key: '0:idle', kind: 'idle', alt: false })).toBeUndefined();
    expect(trekBeat({ key: '5:print', kind: 'print', alt: true })).toMatchObject({ key: '5:print', alt: true });
  });

  it('only plays clips the Pong model has', () => {
    const clips = read('../blocks/scratchAssets.test.ts');
    for (const clip of ['hop', 'wave', 'pop-point']) expect(clips).toContain(`'${clip}'`);
  });
});

describe('the beats hang on Pong', () => {
  it('reads the flat still’s head and paws in the scene', () => {
    const at = stillAnchor({ left: 110, top: 20, width: 100, height: 100 }, { left: 10, top: 10 });
    expect(at.head.x).toBeCloseTo(157); expect(at.head.y).toBeCloseTo(19);
    expect(at.paws.x).toBeCloseTo(157); expect(at.paws.y).toBeCloseTo(60);
  });

  it('moves the 3D head and body box from the canvas into the scene', () => {
    const at = castAnchor({ x: 50, y: 20 }, { x: 30, y: 30, w: 40, h: 60 }, { left: 100, top: 40 }, { left: 20, top: 10 });
    expect(at).toEqual({ head: { x: 130, y: 50 }, paws: { x: 130, y: 90 } });
    expect(castAnchor({ x: 50, y: 20 }, null, { left: 0, top: 0 }, { left: 0, top: 0 }).paws).toEqual({ x: 50, y: 60 });
  });

  it('lays out again only for a move of 2 px or more', () => {
    const a = { head: { x: 10, y: 10 }, paws: { x: 10, y: 40 } };
    expect(anchorMoved(a, { head: { x: 11.5, y: 10 }, paws: { x: 10, y: 41 } })).toBe(false);
    expect(anchorMoved(a, { head: { x: 12, y: 10 }, paws: { x: 10, y: 40 } })).toBe(true);
    expect(anchorMoved(null, a)).toBe(true);
    expect(anchorMoved(a, null)).toBe(true);
    expect(anchorMoved(null, null)).toBe(false);
  });

  it('acts on the page: the flat moves under the walk, still under reduced motion, the 3D clip once per line', () => {
    const css = read('./trek.css');
    for (const move of ['carry', 'nod', 'tilt', 'lap', 'speak', 'wobble']) {
      expect(css).toContain(`html:not([data-reduced]) .trek-pong[data-beat=${move}]{animation:trek-${move} `);
      const frames = css.match(new RegExp(`@keyframes trek-${move}\\{.*\\}`))![0];
      // The separate properties only: the walk's left and transform run on under the move.
      expect(frames).not.toMatch(/transform|left:/);
    }
    // Moves only with motion allowed; a False test and an error keep a still lean.
    expect(css).toMatch(/@media \(prefers-reduced-motion:no-preference\)\{\s*html:not\(\[data-reduced\]\) \.trek-pong\[data-beat=carry\]/);
    expect(css).toContain('.trek-pong[data-beat=tilt]{rotate:');
    expect(css).toContain('.trek-pong[data-beat=wobble]{rotate:');
    // Relief G2 note o2: a move with a still lean ends on it, so the animation's fill keeps the lean (tilt -6deg, wobble 6deg).
    expect(css).toMatch(/@keyframes trek-tilt\{.*100%\{rotate:calc\(var\(--trek-turn\) \* -6deg\)\}\}/);
    expect(css).toMatch(/@keyframes trek-wobble\{.*80%,100%\{rotate:calc\(var\(--trek-turn\) \* 6deg\)\}\}/);
    // The trail takes back the bubble and the sign from the flat stage's chip row, in a scene taller than one row.
    expect(css).toContain(".py-scene-flat.trek~.scene-beat .beat-in>.beat-print[data-wun='3d']");
    expect(css).toContain('.py-scene-flat.trek~.scene-beat-slot>.scene-beat .beat-in>.beat-sign{position:absolute');
    const desert = read('../blocks/desert3d.ts');
    expect(desert).toMatch(/if \(disposed \|\| beat\.key === acted\) return;\s*acted = beat\.key;\s*if \(reduced \|\| !cast\.pong \|\| desert\.pose\(\)\.moving \|\| gesture\.pong\) return;/);
    const stage = read('../blocks/Stage3D.tsx');
    expect(stage).toContain('if (frame.settled && frame.anchors.pong.on) pongAt.current?.(frame.anchors.pong, frame.boxes.pong, canvas);');
    const player = read('../PyStepsPlayer.tsx');
    // G2 item 5: the placed layout is the same; on the lesson-flow stage it also says the sign has room (whole names).
    expect(player).toContain('const placedBeat = trek ? (trailAnchor ? trekLayout(trailAnchor) : undefined) : on3d && ready3d ? layout3d : undefined;');
    expect(player).toContain("const beatLayout = placedBeat && !done && !!step && layout !== 'revise' ? { ...placedBeat, whole: true } : placedBeat;");
    expect(player).toContain('beat={trekBeat(line)} onAnchor={setTrailAnchor}');
  });

  it('gives SceneBeat Pong for Wun and every slime', () => {
    const a = { head: { x: 1, y: 2 }, paws: { x: 3, y: 4 } };
    expect(trekLayout(a)).toEqual({ wun: { x: 1, y: 2 }, slimes: [{ x: 3, y: 4 }, { x: 3, y: 4 }, { x: 3, y: 4 }] });
  });
});
