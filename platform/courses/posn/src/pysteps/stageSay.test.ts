import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Relief 14 Nov P1 #2: Pong's line sat inside the stage canvas and left 186 px of picture at 1366x768 (floor 240).
// It now sits first in the stage foot, so the canvas band (240-340 px) is all picture.
const player = readFileSync(new URL('../PyStepsPlayer.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const css = readFileSync(new URL('./lessonFlow.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');

describe('the stage keeps its whole canvas for the picture', () => {
  it('the flow scene has no say line inside it; the foot opens with it', () => {
    const scene = player.slice(player.indexOf('const flowScene = ('), player.indexOf('const stageGame = lookup'));
    expect(scene.length).toBeGreaterThan(0);
    expect(scene).not.toMatch(/py-say/);
    const foot = player.slice(player.indexOf('<StageFrame label={f.stageZone}'), player.indexOf('</StageFrame>'));
    // C2 T2 (Owner 20 Nov): Pong face card opens the foot with hints, reactions and step ticks
    expect(foot.indexOf('{pongCard}')).toBeGreaterThan(-1);
    expect(foot.indexOf('{pongCard}')).toBeLessThan(foot.indexOf('<div className="lf-result">'));
    // G2 review #3: a code run's readings stay above Pong's ticks, never in the same foot space.
    expect(foot.indexOf('className="pc-game-slot"')).toBeLessThan(foot.indexOf('{pongCard}'));
    expect(css).toContain('.lf-stage .pc-game-slot > .pc-game > :is(ul, .trace-help) { position: static; inset: auto; z-index: auto;');
  });

  it('keeps the lookup game mounted on every step, hidden where the scene acts, so its round and coins wait (Relief 14 Nov P2 #6)', () => {
    expect(player).toContain('const stageGame = lookup\n');
    expect(player).toMatch(/<LookupGame key=\{lesson\.id\} hidden=\{!gameOn\}/);
    // The scene comes first (the canvas sizes its first child), the game after it, always in the same place in the tree.
    expect(player).toContain(': <>{!gameOn && flowScene}{stageGame}</>}');
    expect(player).toContain('const gameOn = lookup && !isCode && !showBeat && !seenNow;');
  });

  it('lets Pong play the Check in the game, and only a Check: every Check goes through judge, numbered (Relief 14 Nov P2 #2, r2 #8)', () => {
    expect(player).toContain('react={stageReact(verdict, lastCheck, say, shownTone)}');
    expect(player).toContain('const judge = (next: StepVerdict) => { setVerdict(next); setLastCheck(was => nextCheck(was, next)); };');
    // Every verdict a Check gives goes through judge; only opening a step (an old verdict, no Check) sets it directly.
    const direct = player.match(/setVerdict\((?!null\))[^)]/g) ?? [];
    expect(direct.length).toBeLessThanOrEqual(2);
  });

  it('in the foot the line is in the flow (not the old absolute bubble) and uses the body type tokens', () => {
    const rule = css.split('}').find(each => each.includes('.kit-stage-foot > .py-say'));
    expect(rule).toBeDefined();
    expect(rule).toMatch(/position:\s*static/);
    expect(rule).toMatch(/font-size:\s*var\(--type-body\)/);
    expect(rule).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });
});
