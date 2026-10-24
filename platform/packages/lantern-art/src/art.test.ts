import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { FriendArt, IslandArt, IslandBackdrop, LanternMark, type Friend, type Island, type Pose } from './index';
import approved from './approved-masters.json';

const render = renderToStaticMarkup;
const islands: Island[] = ['meadow', 'garden', 'train'];
const friends: Friend[] = ['wun', 'young', 'mok', 'tumtum', 'tao'];
const poses: Pose[] = ['idle', 'fits', 'look', 'retreat', 'away'];

describe('approved dependency-only Lantern masters', () => {
  it('preserves every approved character and scenery path, colour, pose and attachment point', () => {
    const source = readFileSync(new URL('./index.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const functions = source.split(/(?=(?:export )?function |export type IslandArtProps)/);
    expect(Object.keys(approved.functions)).toContain('IslandArt');
    for (const [name, hash] of Object.entries(approved.functions)) {
      const body = functions.find(part => part.startsWith(`function ${name}(`) || part.startsWith(`export function ${name}(`));
      expect(body, name).toBeDefined();
      const canonical = body!.replace(/^export /, '').trim();
      expect(createHash('sha256').update(canonical).digest('hex'), name).toBe(hash);
    }
  });

  it('has no account, course, animation or backend dependency', () => {
    const source = readFileSync(new URL('./index.tsx', import.meta.url), 'utf8');
    expect([...source.matchAll(/from ['"]([^'"]+)['"]/g)].map(match => match[1])).toEqual(['react']);
    expect(source).not.toMatch(/\b(?:fetch|localStorage|sessionStorage|window|document|gsap)\b|onClick=|onKeyDown=/);
  });

  it('labels meaningful marks and characters, and hides decorative copies', () => {
    for (const component of [
      createElement(LanternMark), createElement(FriendArt, { friend: 'wun' }),
    ]) {
      const html = render(component);
      expect(html).toContain('aria-hidden="true"');
      expect(html).not.toContain('role="img"');
    }
    for (const component of [
      createElement(LanternMark, { label: 'Synthetic lantern' }),
      createElement(FriendArt, { friend: 'wun', label: 'Synthetic friend' }),
    ]) {
      const html = render(component);
      expect(html).toContain('role="img"');
      expect(html).toMatch(/aria-label="Synthetic (?:lantern|friend)"/);
      expect(html).not.toContain('aria-hidden="true"');
    }
  });

  it('uses only the supplied explorer, with no invented learner identity', () => {
    for (const island of islands) for (const mobile of [false, true]) {
      const props = { island, mobile, label: 'Synthetic island' };
      const absent = render(createElement(IslandArt, props));
      expect(absent).not.toContain('data-explorer-slot');
      expect(absent).not.toContain('explorer-avatar');
      const supplied = render(createElement(IslandArt, {
        ...props, explorer: createElement('circle', { 'data-own-explorer': 'synthetic', cx: 100, cy: 100, r: 10 }),
      }));
      expect(supplied.match(/data-own-explorer/g)).toHaveLength(1);
      expect(supplied).toContain('data-explorer-slot="true"');
      expect(supplied).not.toContain('data-existing-avatar');
    }
  });

  it('can render the still scenery without actors for scene-owned HTML wrappers', () => {
    for (const island of islands) for (const mobile of [false, true]) {
      const html = render(createElement(IslandBackdrop, { island, mobile, label: 'Synthetic scenery' }));
      expect(html).not.toMatch(/data-friend|data-explorer-slot/);
      expect(html).toContain('data-layer="distant-hills"');
      expect(html).toContain('role="img"');
    }
  });

  it('keeps local gradient IDs unique across repeated characters, poses and backdrops', () => {
    const html = render(createElement(Fragment, {},
      ...friends.flatMap(friend => poses.map(pose => createElement(FriendArt, { friend, pose, key: `${friend}-${pose}` }))),
      ...islands.flatMap(island => [false, true].map(mobile => createElement(IslandBackdrop, { island, mobile, label: 'Synthetic', key: `${island}-${mobile}` }))),
    ));
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const ref of html.matchAll(/url\(#([^)]*)\)/g)) expect(ids).toContain(ref[1]);
    expect(html).not.toMatch(/<(?:animate|animateTransform|image|script|foreignObject)\b|(?:href|src)="https?:/);
    expect(html).not.toMatch(/tabindex=|contenteditable=/);
  });
});
