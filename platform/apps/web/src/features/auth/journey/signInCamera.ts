import { Vector3 } from 'three';

/** The renderer occupies only the visible sign-in pane, without form occlusion. */
export function signInCamera(island: Vector3, aspect: number, fov = 48) {
  if (aspect > 1.4) {
    // A shallow band needs a foreground portrait, not the desktop's whole-island distance.
    const target = island.clone().add(new Vector3(-.4, 1.5, 1.4));
    const distance = 5.5 / (2 * Math.tan(fov * Math.PI / 360));
    const offset = new Vector3(3.8, 3.4, 10).normalize().multiplyScalar(distance);
    return { target, position: target.clone().add(offset) };
  }
  const target = island.clone().add(new Vector3(0, 1.35, .8));
  const distance = Math.max(10, 8.5 / (2 * Math.tan(fov * Math.PI / 360) * Math.max(.2, aspect)));
  return { target, position: target.clone().add(new Vector3(3.8, 3.4, distance)) };
}
