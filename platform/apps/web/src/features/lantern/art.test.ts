import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FriendArt, IslandArt, type Friend, type Island } from './art';

describe('static original art contract', () => {
  for (const mobile of [false, true]) it(`empty garden keeps a full soil plot (${mobile ? 'phone' : 'desktop'})`, () => {
    const html = renderToStaticMarkup(createElement(IslandArt, { island: 'garden', mobile, label: 'Synthetic empty garden' }));
    const view = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(html)!;
    const soil = /<rect data-layer="empty-soil"[^>]*width="([\d.]+)" height="([\d.]+)"/.exec(html)!;
    expect(Number(soil[1]) / Number(view[1])).toBeCloseTo(.63);
    expect(Number(soil[2]) / Number(view[2])).toBeGreaterThanOrEqual(.5);
    expect(html).toContain('data-zero-rows="true"');
    expect(html).not.toMatch(/data-(?:flower|plot-count|written-bed)/);
  });
  it('every island reuses all three existing learner identities in either composition', () => {
    for (const island of ['meadow', 'garden', 'train'] as Island[]) for (const kind of ['human', 'robot', 'alien'] as const) for (const mobile of [false, true]) {
      const html = renderToStaticMarkup(createElement(IslandArt, { island, mobile, kind, label: 'Synthetic art' }));
      expect(html).toContain(`data-existing-avatar="${kind}"`);
      expect(html).toContain(`data-kind="${kind}"`);
    }
  });
  it('the combined art masters are still vector shapes, with unique local references', () => {
    const friends: Friend[] = ['wun', 'young', 'mok', 'tumtum', 'tao'];
    const html = renderToStaticMarkup(createElement(Fragment, {},
      ...friends.map(friend => createElement(FriendArt, { friend, key: friend })),
      ...(['meadow', 'garden', 'train'] as Island[]).map(island => createElement(IslandArt, { island, key: island, label: 'Synthetic art' })),
    ));
    expect(html).not.toMatch(/<(?:animate|animateTransform|image|script|foreignObject)\b|(?:href|src)="https?:/);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const ref of html.matchAll(/url\(#([^)]*)\)/g)) expect(ids).toContain(ref[1]);
  });
});
