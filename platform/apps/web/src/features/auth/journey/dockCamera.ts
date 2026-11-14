import { Vector3 } from 'three';

/** Dock arrival only: the voyage boat waits 7.5 m east of the island origin.
 * Keep the landing and passenger together without moving the rail or its boat.
 * The existing portrait view offset still reserves the lower scene for captions.
 */
export function dockArrivalCamera(island: Vector3, aspect: number, fov = 48) {
  // Tablet portrait (768x1024 and the like) is too narrow for the landscape fit: the dock island fell off the left
  // edge. There the camera aims further left and fits a wider strip, so island, boat and landing all stay in view.
  // Phones keep the landscape fit: it is already the narrowest strip that holds both the landing and the boat.
  const tablet = aspect >= .6 && aspect < 1.2;
  const target = island.clone().add(new Vector3(tablet ? 2.6 : 4, 1.1, 1.1));
  const distance = Math.max(14, (tablet ? 13.5 : 10.2) / (2 * Math.tan(fov * Math.PI / 360) * aspect));
  return { target, position: target.clone().add(new Vector3(4.5, 3, distance)) };
}
