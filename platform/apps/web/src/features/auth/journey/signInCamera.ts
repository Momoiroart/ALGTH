import { Vector3 } from 'three';

/** The renderer occupies only the visible sign-in pane, without form occlusion. Mok is large and centred in the
 *  mist, as in the target picture (gate S #5): the camera stands closer than the whole-island view. */
export function signInCamera(island: Vector3, aspect: number, fov = 48) {
  if (aspect > 1.4) {
    // A shallow band needs a foreground portrait, not the desktop's whole-island distance. The target sits high
    // enough that the top of Mok's bob stays inside the band (gate S #5).
    const target = island.clone().add(new Vector3(-.4, 1.7, 1.4));
    const distance = 4.6 / (2 * Math.tan(fov * Math.PI / 360));
    const offset = new Vector3(3.8, 3.4, 10).normalize().multiplyScalar(distance);
    return { target, position: target.clone().add(offset) };
  }
  const target = island.clone().add(new Vector3(-.2, 1.5, 1.1));
  const distance = Math.max(7, 6.4 / (2 * Math.tan(fov * Math.PI / 360) * Math.max(.2, aspect)));
  return { target, position: target.clone().add(new Vector3(2.8, 2.4, distance)) };
}
