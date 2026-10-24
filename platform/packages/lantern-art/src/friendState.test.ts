import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FRIEND_PRIORITY, MOOD_STATE, pickFriendState } from './friendState';
import { Friend, stateStill } from './revised';

describe('the five friend states', () => {
  it('picks the highest-priority state that applies, idle when none', () => {
    expect(FRIEND_PRIORITY).toEqual(['cheering', 'puzzled', 'encouraging', 'watching', 'idle']);
    expect(pickFriendState('watching', 'puzzled', 'encouraging')).toBe('puzzled');
    expect(pickFriendState(false, 'encouraging', null, 'watching')).toBe('encouraging');
    expect(pickFriendState('watching', 'cheering')).toBe('cheering');
    expect(pickFriendState()).toBe('idle');
    expect(pickFriendState(false, null, undefined)).toBe('idle');
  });
  it('maps each Wun pose onto one state (speak is watching with a bubble, not a sixth state)', () => {
    expect(MOOD_STATE).toEqual({ idle: 'idle', lean: 'watching', watch: 'watching', speak: 'watching', glow: 'cheering', cheer: 'cheering', puzzled: 'puzzled', encouraging: 'encouraging' });
  });
});

describe('the Friend', () => {
  it('is decorative, carries its state and adds no text of its own', () => {
    const html = renderToStaticMarkup(createElement(Friend, { id: 'wun', state: 'puzzled' }));
    expect(html).toMatch(/<span class="friend" data-state="puzzled" aria-hidden="true"><img [^>]*data-friend="wun" data-pose="look"[^>]*\/><\/span>$/);
    expect(html.replace(/<[^>]*>/g, '')).toBe('');
    expect(html).not.toContain('data-cutout');
  });
  it('poses encouraging under the new look only', () => {
    const rules = readFileSync(new URL('./friend.css', import.meta.url), 'utf8').split('\n').filter(line => line.includes('encouraging') && line.includes('{'));
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules) expect(rule).toMatch(/^html\[data-look=v2\] /);
  });
  it('ships with no per-state cutouts until GPT\'s stills are approved (P2 checker)', () => {
    expect(stateStill).toEqual({});
  });
  it('the cutout rule turns off the pose, never the step hop', () => {
    expect(readFileSync(new URL('./friend.css', import.meta.url), 'utf8')).toContain('.friend[data-cutout]:not([data-hop]){transform:none!important}');
  });
  it('uses a per-state cutout over the base still and marks it', () => {
    stateStill.tao = { cheering: '/tao-cheer.webp' };
    try {
      const html = renderToStaticMarkup(createElement(Friend, { id: 'tao', state: 'cheering', className: 'x' }));
      expect(html).toContain('class="friend x" data-state="cheering" data-cutout=""');
      expect(html).toContain('src="/tao-cheer.webp"');
      expect(renderToStaticMarkup(createElement(Friend, { id: 'tao', state: 'idle' }))).not.toContain('tao-cheer');
    } finally { delete stateStill.tao; }
  });
});
