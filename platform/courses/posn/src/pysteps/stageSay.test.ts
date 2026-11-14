import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Relief 14 Nov P1 #2: Pong's line sat inside the stage canvas and left 186 px of picture at 1366x768 (floor 240).
// It now sits first in the stage foot, so the canvas band (240-340 px) is all picture.
const player = readFileSync(new URL('../PyStepsPlayer.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const css = readFileSync(new URL('./lessonFlow.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');

describe('the stage keeps its whole canvas for the picture', () => {
  it('the flow scene has no say line inside it; the foot opens with it', () => {
    const scene = player.slice(player.indexOf('const flowScene = ('), player.indexOf('const flowSay ='));
    expect(scene.length).toBeGreaterThan(0);
    expect(scene).not.toMatch(/py-say/);
    const foot = player.slice(player.indexOf('<StageFrame label={f.stageZone}'), player.indexOf('</StageFrame>'));
    // P2: with the game in the stage the foot line waits for a verdict (the game has its own line).
    const say = '{!island && !(stageGame && !verdict) && flowSay}';
    expect(foot.indexOf(say)).toBeGreaterThan(-1);
    expect(foot.indexOf(say)).toBeLessThan(foot.indexOf('<div className="lf-result">'));
  });

  it('in the foot the line is in the flow (not the old absolute bubble) and uses the body type tokens', () => {
    const rule = css.split('}').find(each => each.includes('.kit-stage-foot > .py-say'));
    expect(rule).toBeDefined();
    expect(rule).toMatch(/position:\s*static/);
    expect(rule).toMatch(/font-size:\s*var\(--type-body\)/);
    expect(rule).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });
});
