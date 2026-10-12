import { Vector3 } from 'three';

/** Dock arrival only: the voyage boat waits 7.5 m east of the island origin.
 * Keep the landing and passenger together without moving the rail or its boat.
 * The existing portrait view offset still reserves the lower scene for captions.
 */
export function dockArrivalCamera(island: Vector3, aspect: number, fov = 48) {
  const target = island.clone().add(new Vector3(4, 1.1, 1.1));
  const distance = Math.max(14, 10.2 / (2 * Math.tan(fov * Math.PI / 360) * aspect));
  return { target, position: target.clone().add(new Vector3(4.5, 3, distance)) };
}
