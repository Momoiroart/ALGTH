import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { kitMood, kitSpriteMeta } from './kitSprite';

// A WebP's canvas width is in its VP8X chunk (24-bit, minus one) for these extended files.
function webpWidth(path: string): number {
  const b = readFileSync(new URL(path, import.meta.url));
  expect(b.toString('ascii', 0, 4)).toBe('RIFF');
  expect(b.toString('ascii', 12, 16)).toBe('VP8X');
  return 1 + b.readUIntLE(24, 3);
}

describe('Kit the Knight sprite strips', () => {
  it.each(['idle', 'walk', 'cheer', 'look-again', 'plant', 'torch'] as const)('%s strip width = frames x frame width', (clip) => {
    expect(webpWidth(`./art/kit-${clip}.webp`)).toBe(kitSpriteMeta.clips[clip]!.frames * kitSpriteMeta.width);
  });
  it('reacts: ready before the first tap, happy on a win or a lit lantern, oops on a bump, else idle', () => {
    expect(kitMood({ won: false, taps: 0, bump: false, cheered: false })).toBe('ready');
    expect(kitMood({ won: true, taps: 6, bump: false, cheered: false })).toBe('happy');
    expect(kitMood({ won: false, taps: 3, bump: false, cheered: true })).toBe('happy');
    expect(kitMood({ won: false, taps: 3, bump: true, cheered: false })).toBe('oops');
    expect(kitMood({ won: false, taps: 3, bump: false, cheered: false })).toBe('idle');
  });
});
