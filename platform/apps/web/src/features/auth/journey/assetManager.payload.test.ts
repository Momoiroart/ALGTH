// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { expect, it, vi } from 'vitest';
import type { WebGLRenderer } from 'three';
import { createJourneyAssets } from './assetManager';
import { createModelDecoder, MODEL_FILES, type ModelName } from './models';

// Only image decoding is substituted: the budget reads dimensions, not pixels.
async function imageDimensions(blob: Blob) {
  const b = Buffer.from(await blob.arrayBuffer());
  if (blob.type === 'image/png') return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (blob.type === 'image/webp') {
    switch (b.toString('ascii', 12, 16)) {
      case 'VP8X': return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
      case 'VP8 ': return { width: b.readUInt16LE(26) & 16383, height: b.readUInt16LE(28) & 16383 };
      case 'VP8L': {
        const bits = b.readUInt32LE(21);
        return { width: 1 + (bits & 16383), height: 1 + ((bits >>> 14) & 16383) };
      }
    }
  }
  if (blob.type === 'image/jpeg') {
    for (let i = 2; i < b.length;) {
      if ([192, 193, 194].includes(b[i + 1]!)) return { width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5) };
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  throw new Error(`Unsupported test image: ${blob.type}`);
}

it.each([2, 4] as const)('activates stop %i using the shipped GLBs', async index => {
  vi.stubGlobal('self', globalThis);
  vi.stubGlobal('createImageBitmap', imageDimensions);
  const decoder = createModelDecoder();
  const read = async (name: ModelName) => Uint8Array.from(await readFile(new URL(
    name === 'traveller'
      ? '../../../../../../packages/lantern-art/assets/models/explorer.glb'
      : `./assets/${MODEL_FILES[name]}`,
    import.meta.url,
  ))).buffer;
  const manager = createJourneyAssets({} as WebGLRenderer, { ...decoder, read });
  try {
    await manager.core;
    await expect(manager.activate(index)).resolves.toMatchObject({ index });
  } finally {
    manager.dispose();
    vi.unstubAllGlobals();
  }
});
