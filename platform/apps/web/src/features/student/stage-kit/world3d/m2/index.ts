import * as T from 'three';
import type { WorldOptions } from '..';
import type { StagePicture } from '../../types';
import { stageSun } from '../lighting';
import { dressPath } from '../tiles';
import { stageLens, type CameraView } from '../camera';
import { needsRearView, rearMarker, normalizeProp, m2Assets, type M2Site, type M2Slot } from './assets';
import { buildVista } from './vista';

export { m2Assets, m2For, m2ContractSpecs, normalizeProp } from './assets';
export { createFantasyFloorPBR, createRoyalCarpetPBR, createSunSealPBR } from './fantasyFloors';

export function createM2(site: M2Site, options: WorldOptions) {
  const { scene, cols, rows, sun, full, kit, models, fit } = options;
  const lens = stageLens(scene, cols, rows, site === 'summit' ? 5.35 : kit, false, full, options.cameraView);
  stageSun(sun, cols, rows);
  sun.shadow.autoUpdate = false;
  const slots = m2Assets(site);

  function prop(key: M2Slot, height: number) {
    const i = slots.findIndex(s => s.slot === key);
    if (i < 0 || !models[i]) return undefined;
    const holder = normalizeProp(fit(models[i], height).holder, height);
    holder.name = 'm2-' + key;
    return holder;
  }

  const vista = buildVista(site, scene, cols, rows, prop);
  const summit = new T.Vector3();
  const inverse = new T.Quaternion();
  const corner = new T.Vector3();
  let revealRear = false;
  let viewW = 0;
  let viewH = 0;
  let viewMode: CameraView = options.cameraView ?? 'story';

  function tightenMobileStory() {
    if (viewW <= 0 || viewH < 300 || viewW >= viewH || viewMode !== 'story') return;
    const cam = lens.camera;
    const bottom = viewH - 164;
    const topSafe = 126;
    const currentCentre = cam.view ? viewH / 2 - cam.view.offsetY : viewH * 0.595;
    cam.updateMatrixWorld(true);

    let maxFrontY = -Infinity;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        corner.set((sx * cols) / 2, -0.21, (sz * rows) / 2).project(cam);
        const sy = (1 - corner.y) * 0.5 * viewH;
        if (sy > maxFrontY) maxFrontY = sy;
      }
    }

    const desiredClear = viewH < 700 ? 34 : 44;
    const shift = bottom - desiredClear - maxFrontY;
    const nextCentre = Math.min(viewH - 72, Math.max(topSafe + 40, currentCentre + shift));
    cam.setViewOffset(viewW, viewH, 0, viewH / 2 - nextCentre, viewW, viewH);
    cam.updateMatrixWorld(true);

    // Enforce >=28px tray clearance across all board sizes and pitches
    let postMaxY = -Infinity;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        corner.set((sx * cols) / 2, -0.21, (sz * rows) / 2).project(cam);
        const sy = (1 - corner.y) * 0.5 * viewH;
        if (sy > postMaxY) postMaxY = sy;
      }
    }
    if (bottom - postMaxY < 28) {
      const pullUp = 28 - (bottom - postMaxY);
      cam.setViewOffset(viewW, viewH, 0, viewH / 2 - (nextCentre - pullUp), viewW, viewH);
      cam.updateMatrixWorld(true);
    }
  }

  function frameLandmarks() {
    // Turn the camera around the board instead of sliding Kit or the flag off centre.
    if (revealRear) {
      const cam = lens.camera;
      const radius = Math.hypot(cam.position.x, cam.position.z);
      if (!radius) return;
      const pitch = T.MathUtils.radToDeg(Math.atan2(cam.position.y, radius));
      const yaw = T.MathUtils.degToRad(T.MathUtils.mapLinear(pitch, 17.3, 60, 34, 3));
      cam.position.set(-radius * Math.sin(yaw), cam.position.y, radius * Math.cos(yaw));
      cam.lookAt(0, 0, 0);
      tightenMobileStory();
      return;
    }
    if (site === 'summit' && first?.tower) {
      const cam = lens.camera;
      const m = cam.projectionMatrix.elements;
      inverse.copy(cam.quaternion).invert();
      // Frame #19 Dragon Sanctuary (0, -0.21, -5.60) + #25 Dragon atop Y=3.03 + 1.28 + 0.37 hop cleanly.
      summit.set(0, 5.15, -5.34).applyQuaternion(inverse);
      const range = summit.z + (summit.y * m[5]) / Math.max(0.25, 0.76 + m[9]);
      if (cam.position.length() < range) cam.position.setLength(range);
    }
    tightenMobileStory();
  }

  let first: StagePicture;
  let sync: ReturnType<typeof dressPath> | undefined;
  let lastShadow = -1;
  let previous: StagePicture | undefined;

  function update(now: StagePicture, elapsed: number, canvas: HTMLCanvasElement) {
    lens.tickCamera();
    frameLandmarks();
    if (!sync) {
      sync = dressPath(scene, first, site === 'hall' || site === 'snow');
      canvas.dataset.m2 = site;
    }
    sync();
    if (!full || previous !== now || now.pose !== 'idle' || elapsed - lastShadow >= 0.12) {
      sun.shadow.needsUpdate = true;
      lastShadow = elapsed;
    }
    previous = now;
    vista.update(now, full ? elapsed : 0);
  }

  return {
    camera: lens.camera,
    resize(w: number, h: number) {
      viewW = w;
      viewH = h;
      lens.resize(w, h);
      if (h < 300) lens.camera.clearViewOffset();
      frameLandmarks();
    },
    setCameraView(view: Parameters<typeof lens.setCameraView>[0]) {
      viewMode = view;
      lens.setCameraView(view);
      frameLandmarks();
    },
    update,
    markPits(picture: StagePicture) {
      first = picture;
      revealRear = site === 'hall' && needsRearView(first);
      vista.layout(first);
    },
    placeFlag(flag: T.Group, point: { x: number; y: number }) {
      const inward = point.x >= cols / 2;
      flag.position.set(point.x - (cols - 1) / 2, 0, point.y - (rows - 1) / 2);
      const behindKit = site === 'hall' && rearMarker(first, point);
      // Point cloth strictly inward (-X when on right side), including L6 snow stages.
      flag.rotation.y = behindKit ? 0.56 : inward ? Math.PI / 2 : -Math.PI / 2;
      const pole = flag.getObjectByName('FlagPole');
      if (pole) {
        flag.updateMatrixWorld(true);
        const centre = new T.Box3().setFromObject(pole, true).getCenter(new T.Vector3());
        flag.position.x = 2 * flag.position.x - centre.x;
        flag.position.z = 2 * flag.position.z - centre.z;
      }
    },
  };
}
