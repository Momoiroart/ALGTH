import { Vector3 } from 'three';

/** Keep the tall lighthouse between the portrait masthead and bottom caption. */
export function beaconArrivalCamera(island: Vector3) {
  const target = island.clone().add(new Vector3(0, 2.15, 0));
  return { target, position: target.clone().add(new Vector3(3.2, 1.65, 19)) };
}
