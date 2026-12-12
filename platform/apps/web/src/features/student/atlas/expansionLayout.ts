import type { Expansion } from './expansion';
type Point = readonly [number, number];
export type Box = readonly [number, number, number, number];
type Camera = {
  width: number; height: number; key: Box; back: Box; card: Box; cta: Box;
  // Marker width, label width, label height, and offset below contact.
  sizes: Record<Expansion, Box>;
  points: Record<Expansion, readonly Point[]>;
};

export const cameras: Record<'wide' | 'phone' | 'compact', Camera> = {
  wide: {
    width: 1440, height: 828, key: [0,0,444,154], back: [22,9,224,48], card: [1093,400,319,389], cta: [1115,709,275,54],
    sizes: { mars: [161,182,56,48], hkico: [135,182,56,41] },
    points: {
      mars: [[140,524],[378,318],[598,504],[798,228],[984,478]],
      hkico: [[155,276],[498,276],[857,276],[183,492],[535,492],[897,492],[146,708],[482,708],[856,708]],
    },
  },
  phone: {
    width: 390, height: 772, key: [0,0,390,82], back: [12,16,90,48], card: [12,608,366,152], cta: [28,700,334,48],
    sizes: { mars: [96,172,50,28], hkico: [86,112,50,28] },
    points: {
      mars: [[100,168],[290,250],[100,332],[290,421],[100,509]],
      hkico: [[68,159],[195,159],[322,159],[68,336],[195,336],[322,336],[68,513],[195,513],[322,513]],
    },
  },
  compact: {
    width: 320, height: 568, key: [0,0,320,64], back: [10,8,74,48], card: [10,418,300,140], cta: [22,500,276,48],
    sizes: { mars: [52,146,48,16], hkico: [52,94,48,16] },
    points: {
      mars: [[82,115],[238,173],[82,231],[238,289],[82,346]],
      hkico: [[56,114],[160,114],[264,114],[56,230],[160,230],[264,230],[56,346],[160,346],[264,346]],
    },
  },
};

// Size the map independently of its surrounding masthead. The compact frame is the scroll floor.
export function project(world: Expansion, width: number, height: number) {
  const mode: keyof typeof cameras = width >= 1100 && height >= 640 ? 'wide' : width >= 390 && height >= 772 ? 'phone' : 'compact';
  const camera = cameras[mode];
  const sx = width / camera.width, sy = height / camera.height;
  const scale = Math.min(1, sx, sy);
  const [size, tagWidth, tagHeight, offset] = camera.sizes[world];
  const art = size * scale;
  const rise = Math.ceil(190 * art / 240);
  const below = Math.ceil(offset * scale);
  const pinW = Math.min(tagWidth, tagWidth * sx), pinH = Math.max(48, tagHeight * scale);
  const points = camera.points[world].map(([x,y]) => {
    const hit: Box = [x*sx - pinW/2, y*sy - rise, pinW, rise + below + pinH];
    return { hit, art, pinH, rise };
  });
  const wide = mode === 'wide';
  const [cx,cy,cw,ch] = camera.card;
  const [tx,ty,tw,th] = camera.cta;
  const card: Box = wide ? [cx*sx, height-(camera.height-cy)*scale, cw*sx, ch*scale]
    : [cx, height-camera.height+cy, width-2*cx, ch];
  const cta: Box = wide ? [tx*sx, card[1]+card[3]-(cy+ch-ty), tw*sx, th]
    : [tx, height-camera.height+ty, width-2*tx, th];
  const key: Box = [0,0,wide ? camera.key[2]*scale : width,camera.key[3]*scale];
  return { mode, camera, points, key, back: camera.back, card, cta };
}

// Same sampled curves as the approved FigCraft layouts. A path never skips a missing stop or joins two exam tracks.
export function trail(world: Expansion, camera: Camera, index: number) {
  const from = camera.points[world][index], to = camera.points[world][index+1];
  if (!from || !to || (world === 'hkico' && index % 3 === 2)) return;
  const [x,y] = from, [u,v] = to;
  const ease = (t: number) => t*t*(3-2*t);
  return Array.from({ length: 33 }, (_, j) => {
    const t = j / 32;
    const wave = Math.sin(Math.PI*t);
    let px = x + t*(u-x), py = y + t*(v-y);
    if (world === 'hkico') py += wave * (camera.width < 500 ? -10 : index % 2 ? 18 : -40);
    else if (camera.width === 320) {
      py = y + 11*ease(Math.min(1,t/.4)) + (v-y-11)*ease(Math.max(0,(t-.6)/.4));
    } else if (camera.width === 390) py = y + (v-y)*t**2.8 - 6*wave;
    else if (index === 2) {
      px = x + (u-x)*t**3.1;
      py = y + (v-y)*(1-(1-t)**1.5);
    } else if (index % 2) py = y + (v-y)*t**3.2 - 18*wave;
    else py -= 56*wave;
    return (j ? 'L' : 'M') + px.toFixed(2) + ' ' + py.toFixed(2);
  }).join(' ');
}
