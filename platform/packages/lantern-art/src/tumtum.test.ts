import { createHash } from 'node:crypto';
import manifest from '../assets/tumtum/manifest.json';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { TUMTUM_CELL, TUMTUM_DIRECTOR, tumtumFrame, tumtumSheet, tumtumUrls, type TumtumClip } from './tumtum';

// Tumtum's B' sprites (GPT G1 e7643cea): the renderer's view of the manifest.
const clips: TumtumClip[] = ['idle', 'dig', 'plant', 'drip', 'fits', 'look'];

describe('Tumtum sprites (B′)', () => {
  it('picks the last sample at or before the time; idle loops, a finite clip holds its end pose', () => {
    const idle = tumtumSheet('idle');
    expect(tumtumFrame('idle', 0)).toEqual(idle.frames[0]);
    expect(tumtumFrame('idle', idle.durationMs + 1)).toEqual(idle.frames[0]);
    expect(tumtumFrame('idle', idle.durationMs - 1)).toEqual(idle.frames.at(-1));
    for (const clip of clips.filter(each => each !== 'idle')) {
      const sheet = tumtumSheet(clip);
      expect(tumtumFrame(clip, -50), clip).toEqual(sheet.frames[0]);
      expect(tumtumFrame(clip, sheet.durationMs * 5), clip).toEqual(sheet.frames.at(-1));
      // Every frame sits inside its atlas, one cell each.
      for (const frame of sheet.frames) {
        expect(frame.w, clip).toBe(TUMTUM_CELL); expect(frame.h, clip).toBe(TUMTUM_CELL);
        expect(frame.x + frame.w, clip).toBeLessThanOrEqual(sheet.atlas[0]); expect(frame.y + frame.h, clip).toBeLessThanOrEqual(sheet.atlas[1]);
      }
    }
  });
  it('maps the Director: step and outer dig then plant in 480 ms, work drips in 360 ms, react 240 ms; saved and pattern rest', () => {
    expect(TUMTUM_DIRECTOR.step).toEqual(['dig', 'plant']);
    expect(TUMTUM_DIRECTOR.outer).toEqual(['dig', 'plant']);
    expect(TUMTUM_DIRECTOR.work).toEqual(['drip']);
    expect(tumtumSheet('dig').durationMs + tumtumSheet('plant').durationMs).toBe(TUMTUM_DIRECTOR.stepActMs);
    expect(tumtumSheet('drip').durationMs).toBe(TUMTUM_DIRECTOR.workActMs);
    expect([tumtumSheet('fits').durationMs, tumtumSheet('look').durationMs]).toEqual([TUMTUM_DIRECTOR.reactMs, TUMTUM_DIRECTOR.reactMs]);
    expect(TUMTUM_DIRECTOR.react).toEqual({ fits: 'fits', look: 'look', saved: 'poster', pattern: 'poster' });
  });
  it('pins the revised source and the seven runtime sprite files', () => {
    const source = new URL('../../../apps/web/src/features/auth/journey/assets/characters-r2/tumtum.glb', import.meta.url);
    expect(createHash('sha256').update(readFileSync(source)).digest('hex')).toBe(manifest.animationOnlyDerivative.sha256);
    expect(manifest.animationOnlyDerivative.spriteSourceSha256).toBe(manifest.spriteSource.sha256);
    expect(manifest.animationOnlyDerivative.spritesRebaked).toBe(false);
    for (const name of ['poster.webp', ...clips.map(clip => `${clip}.webp`)]) {
      const bytes = readFileSync(new URL(`../assets/tumtum/${name}`, import.meta.url));
      const pin = manifest.files[name as keyof typeof manifest.files];
      expect(bytes.length, name).toBe(pin.bytes);
      expect(createHash('sha256').update(bytes).digest('hex'), name).toBe(pin.sha256);
    }
  });
  it('every sheet the renderer asks for exists, and the runtime stays inside the Garden budget', () => {
    let bytes = 0;
    for (const url of tumtumUrls()) {
      const path = fileURLToPath(url);
      expect(existsSync(path), path).toBe(true);
      bytes += statSync(path).size;
    }
    expect(bytes).toBeLessThanOrEqual(600_000);
  });
});
