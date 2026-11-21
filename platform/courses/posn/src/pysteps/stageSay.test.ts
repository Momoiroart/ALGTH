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

  // G2 item 5 / C2 1-2 (Relief 09:41): at 1440 the readings still sat 40 px up behind the canvas and over Pong's title. The
  // rework rule makes .pc-game a size container (container-type: size, with :not(#rw)), so its auto height is 0 and the
  // readings, centred on that 0 px line, spilled out both ways. In the flow foot it is a plain box that takes their height.
  // The foot's own copy of the sprite stage is 0 px there (the canvas has the real one, in .trek-3d); only its loose pins
  // showed (the stray dot), so the flow foot does not draw it.
  it('the stage foot gives the readings their own height and draws no second sprite stage', () => {
    expect(css).toMatch(/\.lf-stage \.pc-game-slot > \.pc-game:not\(#lf\) \{[^}]*container-type: normal;[^}]*height: auto;/);
    expect(css).toMatch(/\.lf-stage \.pc-game-slot > \.pc-game > \.sprite-stage \{ display: none; \}/);
    // G2 item 5: the box sign over the scene (whole name, SceneBeat layout.whole) wraps up to 220 px, never clipped with an
    // ellipsis, and stays 110 px in from each canvas edge so its first letters are not off the canvas (it read "x posi… = …").
    expect(css).toMatch(/\.lf-stage \.beat-in \.beat-sign:not\(#lf\) \{[^}]*left: clamp\(110px, var\(--x\), calc\(100% - 110px\)\);[^}]*max-width: 220px;/);
    expect(css).toMatch(/\.lf-stage \.beat-in \.beat-sign code \{[^}]*overflow: visible;[^}]*text-overflow: clip;[^}]*white-space: pre-wrap;/);
    // G2 item 6 (seen at 2560 TH): what the program printed ("70 ↵ x: 70, y: 0, direc…") was cut with "…" in Pong's
    // speech; on the flow stage it wraps (pre-wrap keeps the printed spaces) instead.
    expect(css).toMatch(/\.lf-stage \.beat-in \.beat-print:not\(#lf\) span \{[^}]*overflow: visible;[^}]*text-overflow: clip;[^}]*white-space: pre-wrap;/);
    // The canvas keeps its sprite stage.
    expect(css).toContain('.lf-stage .trek .trek-3d > .sprite-stage { width: 100%; height: 100%; min-height: 0; }');
  });

  it('keeps the lookup game mounted on every step, hidden where the scene acts, so its round and coins wait (Relief 14 Nov P2 #6)', () => {
    expect(player).toContain('const stageGame = lookup\n');
    expect(player).toMatch(/<LookupGame key=\{lesson\.id\} hidden=\{!gameOn\}/);
    // The scene comes first (the canvas sizes its first child), the game after it, always in the same place in the tree.
    expect(player).toContain(': <>{!gameOn && flowScene}{stageGame}</>}');
    expect(player).toMatch(/const gameOn = (lookup|\(lookup \|\| !!camp\)|\(lookup \|\| !!camp \|\| !!tent\)|\(lookup \|\| !!camp \|\| !!tent \|\| !!oasis\)|\(lookup \|\| !!camp \|\| !!tent \|\| !!oasis \|\| !!workshop\)|\(lookup \|\| !!camp \|\| !!tent \|\| !!oasis \|\| !!workshop \|\| !!shipyard\)|\(lookup \|\| !!camp \|\| !!tent \|\| !!oasis \|\| !!workshop \|\| !!shipyard \|\| !!yard\)) && !isCode && !showBeat && !seenNow;/);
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

// G2 item 6 (seen in hkico-sc 1440/1366): in a normal lesson Pong's card said "his trail does not mark or complete this
// test" (the full test's note was the fallback). A lesson has its own warm line; only a full test keeps the test note.
describe("Pong's line names a test only in a test", () => {
  it('falls back to the lesson line outside a full test (EN + TH)', async () => {
    expect(player).toContain('(island ? (islandReplay ? island.mission[locale] : island.locked[locale]) : fullTest ? stageNote : f.pongIdle)');
    const { pyCopy } = await import('./copy.ts');
    const flow = (locale: 'en' | 'th') => (pyCopy[locale] as unknown as { flow: Record<string, string> }).flow;
    expect(flow('en').pongIdle).toBe('Run your code and watch the stage. I cheer for every step you get right.');
    expect(flow('th').pongIdle).toBe('ลองรันโค้ดแล้วดูบนเวทีนะ ป๋องจะเชียร์ทุกขั้นที่ทำถูก');
    expect(flow('en').pongIdle).not.toMatch(/test/i);
  });
});
