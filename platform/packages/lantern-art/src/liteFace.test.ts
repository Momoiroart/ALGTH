import { readFileSync, statSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LITE_FACE, LiteFriend2D, liteMood, type LiteMood } from './liteFace';
import { Friend } from './revised';
import type { FriendState } from './friendState';

const FRIENDS = ['wun', 'young', 'tumtum', 'tao', 'mok'] as const;
const STATES: FriendState[] = ['idle', 'watching', 'cheering', 'puzzled', 'encouraging'];
const asset = (file: string) => new URL(`../assets/lite-2d/${file}`, import.meta.url);

describe('the Lite 2D friends (card 1 A0)', () => {
  it('maps the five states onto the sheet\'s moods, a win proud, encouraging the ready face', () => {
    expect(STATES.map(state => liteMood(state))).toEqual([
      { mood: 'ready', pose: 'standing' }, { mood: 'watching', pose: 'standing' }, { mood: 'cheering', pose: 'action' },
      { mood: 'puzzled', pose: 'standing' }, { mood: 'ready', pose: 'standing' }]);
    expect(liteMood('cheering', true)).toEqual({ mood: 'proud', pose: 'action' });
    expect(liteMood('watching', true).mood).toBe('watching');
  });
  it('keeps the full look\'s Friend markup unchanged outside Lite (the server renders the full look)', () => {
    const html = renderToStaticMarkup(createElement(Friend, { id: 'wun', state: 'puzzled' }));
    expect(html).toMatch(/<span class="friend" data-state="puzzled" aria-hidden="true"><img [^>]*data-friend="wun" data-pose="look"[^>]*\/><\/span>$/);
    expect(html).not.toContain('lite2d');
  });
  it('draws every friend in every mood as a decorative body and face with no text a reader hears', () => {
    for (const friend of FRIENDS) for (const [state, win] of [['idle', false], ['watching', false], ['cheering', false], ['puzzled', false], ['cheering', true]] as const) {
      const html = renderToStaticMarkup(createElement(LiteFriend2D, { friend, state, win, fx: true }));
      const mood: LiteMood = liteMood(state, win).mood;
      expect(html).toContain(`class="lite2d" data-friend="${friend}" data-mood="${mood}"`);
      expect(html).toMatch(/<img [^>]*alt=""[^>]*\/>/);
      expect(html).toContain('<svg class="lite2d-face" viewBox="0 0 320 320" aria-hidden="true">');
      // The ? is drawn in an svg; nothing else is text.
      expect(html.replace(/<text[^>]*>\?<\/text>/g, '').replace(/<[^>]*>/g, '')).toBe('');
    }
  });
  it('gives each mood its own marks only with fx', () => {
    const marks = (state: FriendState, win = false, fx = true) => renderToStaticMarkup(createElement(LiteFriend2D, { friend: 'wun', state, win, fx }));
    expect(marks('puzzled')).toContain('lite2d-q');
    expect(marks('cheering').match(/lite2d-spark/g)).toHaveLength(3);
    expect(marks('cheering', true).match(/lite2d-conf/g)).toHaveLength(10);
    expect(marks('idle')).not.toContain('lite2d-fx');
    expect(marks('puzzled', false, false)).not.toContain('lite2d-fx');
  });
  it('uses the same face anchors as the art scripts', () => {
    const json = JSON.parse(readFileSync(new URL('../../../scripts/art/lite-2d/face-anchors.json', import.meta.url), 'utf8'));
    for (const friend of FRIENDS) for (const pose of ['standing', 'action'] as const) {
      const { eyes, mouth, tilt } = json[friend][pose];
      expect(LITE_FACE[friend][pose]).toEqual({ eyes, mouth, tilt });
    }
  });
  it('moves only under Lite with motion allowed, once per mood within 0.9 s over calm mode, never on a loop, transform and opacity only', () => {
    const css = readFileSync(new URL('./lite2d.css', import.meta.url), 'utf8');
    expect(css).not.toMatch(/infinite/);
    const animated = css.split(/\r?\n/).filter(line => /animation:/.test(line));
    expect(animated).toHaveLength(8);
    for (const line of animated) {
      expect(line).toMatch(/^ {2}html\[data-lite\]:not\(\[data-reduced\]\) /);
      // Lite turns calm motion on, whose !important rule would cut every move to 0.01 ms (Relief 27 Oct 21:58 FIX 1).
      expect(line).toMatch(/ both!important\}$/);
      expect(Number(line.match(/ (\d*\.?\d+)s /)![1])).toBeLessThanOrEqual(0.9);
    }
    expect(css).toContain('@media (prefers-reduced-motion:no-preference){');
    for (const frames of css.match(/@keyframes[^{]+\{.*\}\}/g) ?? []) expect(frames.replace(/@keyframes [\w-]+/, '')).not.toMatch(/(?:^|[{;])(?!transform|opacity)[a-z-]+:/);
    // The still device holds the leaning and the kind tilt as poses.
    expect(css).toContain('html[data-lite][data-reduced] .lite2d[data-mood=puzzled]{transform:rotate(-9deg) translateX(-2%)}');
  });
  it('keeps each body small and the Meadow (Wun and the young slimes) under 30 KB', () => {
    const manifest = JSON.parse(readFileSync(asset('manifest.json'), 'utf8')) as { assets: { file: string; bytes: number }[] };
    expect(manifest.assets).toHaveLength(10);
    for (const row of manifest.assets) expect(statSync(asset(row.file)).size).toBe(row.bytes);
    const meadow = manifest.assets.filter(row => /^(wun|young)-/.test(row.file)).reduce((sum, row) => sum + row.bytes, 0);
    expect(meadow).toBeLessThan(30 * 1024);
    for (const row of manifest.assets) expect(row.bytes).toBeLessThan(16 * 1024);
  });
});
