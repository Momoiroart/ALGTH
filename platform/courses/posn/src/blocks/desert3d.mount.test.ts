// Desert C0: mountDesert on the real shared loop (packages/stage3d loop.ts), whose idle() draws a frame at once. Node has
// no WebGL, so three's renderer draws nothing (as loop.test.ts fakes it) and the models never arrive (the stand-ins stay).
// Relief 31 Oct 20:39 B1: loop.idle() above frame() threw "Cannot access 'frame' before initialization" at mount, and the
// lesson showed the 2D stage instead of the 3D desert.
import { describe, expect, it, vi } from 'vitest';
import { mountDesert, type DesertFrame } from './desert3d.ts';

vi.mock('three', async importOriginal => {
  const three = await importOriginal<typeof import('three')>();
  class WebGLRenderer {
    outputColorSpace = ''; toneMapping = 0; toneMappingExposure = 1; info = { render: { triangles: 0, calls: 0 } };
    setPixelRatio() {} setSize() {} render() {} forceContextLoss() {} dispose() {}
  }
  return { ...three, WebGLRenderer };
});
vi.mock('../components/scenes/cast3d.ts', () => ({ loadCast: () => new Promise(() => {}), loadModel: () => new Promise(() => {}) }));

const fakeCanvas = () => ({ clientWidth: 800, clientHeight: 600, dataset: {} as Record<string, string>, addEventListener() {}, removeEventListener() {} }) as unknown as HTMLCanvasElement;

describe('mountDesert on the shared loop (Relief 31 Oct 20:39 B1)', () => {
  it('draws its first frame from idle() during the mount: the overlay gets its points, and the 3D stage stays', () => {
    const frames: DesertFrame[] = []; const onReady = vi.fn(), onLost = vi.fn();
    const view = mountDesert(fakeCanvas(), { onFrame: frame => frames.push(frame), onReady, onLost });
    try {
      expect(frames.length).toBeGreaterThan(0);
      expect(onReady).toHaveBeenCalledTimes(1); expect(onLost).not.toHaveBeenCalled();
      const [first] = frames;
      for (const name of ['pong', 'nana', 'camp', 'feet'] as const) {
        expect(Number.isFinite(first!.anchors[name].x) && Number.isFinite(first!.anchors[name].y)).toBe(true);
      }
      // The models are still loading: no cast boxes yet, only the stand-ins.
      expect(first!.boxes.pong).toBeNull(); expect(first!.boxes.nana).toBeNull();
      // No miss before a run: no cross to keep the labels off.
      expect(first!.boxes.cross).toBeNull();
    } finally { view.dispose(); }
  });
});
