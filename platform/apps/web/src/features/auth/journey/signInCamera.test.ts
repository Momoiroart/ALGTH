import { expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { signInCamera } from './signInCamera';

it('frames the island and its friend inside the actual desktop/tablet/phone pane', () => {
  for (const [width, height] of [[821, 824], [620, 692], [834, 240], [390, 219]]) {
    for (let stop = 0; stop < 6; stop++) {
      const origin = new Vector3(stop % 2 ? 7.5 : -7.5, 0, -stop * 25);
      const frame = signInCamera(origin, width! / height!);
      const camera = new PerspectiveCamera(48, width! / height!, .1, 240);
      camera.position.copy(frame.position); camera.lookAt(frame.target); camera.updateMatrixWorld();
      // Check the island's foreground and the full friend-height envelope, not only its target.
      for (const [x, y, z] of [[-3, .3, 1], [3, .3, 1], [-.8, .3, 2.7], [-.8, 3.5, 2.7]]) {
        const point = origin.clone().add(new Vector3(x, y, z)).project(camera);
        expect(Math.abs(point.x)).toBeLessThan(.95);
        expect(Math.abs(point.y)).toBeLessThan(.95);
        expect(point.z).toBeLessThan(1);
      }
      expect(origin).toEqual(new Vector3(stop % 2 ? 7.5 : -7.5, 0, -stop * 25));
    }
  }
});

it('uses the height of a shallow scene band for a close view, rather than shrinking the subject to fit its width', () => {
  for (const [width, height] of [[834, 240], [390, 219], [844, 96]]) {
    const origin = new Vector3(7.5, 0, -50), aspect = width! / height!;
    const frame = signInCamera(origin, aspect);
    const camera = new PerspectiveCamera(48, aspect, .1, 240);
    camera.position.copy(frame.position); camera.lookAt(frame.target); camera.updateMatrixWorld();
    const feet = origin.clone().add(new Vector3(-.8, .3, 2.7)).project(camera);
    const head = origin.clone().add(new Vector3(-.8, 2.8, 2.7)).project(camera);
    // At least half the band's height belongs to the friend, not empty sea.
    expect((head.y - feet.y) / 2).toBeGreaterThan(.5);
  }
});

it('preserves the accepted desktop framing', () => {
  const origin = new Vector3(7.5, 0, -50);
  for (const [aspect, z] of [[821 / 824, -39.2], [620 / 692, -38.54581588378662]]) {
    const frame = signInCamera(origin, aspect!);
    expect(frame.target).toEqual(origin.clone().add(new Vector3(0, 1.35, .8)));
    expect(frame.position.x).toBeCloseTo(11.3);
    expect(frame.position.y).toBeCloseTo(4.75);
    expect(frame.position.z).toBeCloseTo(z!);
  }
});
