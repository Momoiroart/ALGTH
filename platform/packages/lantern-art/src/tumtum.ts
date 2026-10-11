// Tumtum's B' sprites (GPT G1 e7643cea; assets/tumtum/README.md and manifest.json): the same model and rig as the GLB,
// pre-rendered to 192 px atlas cells with fixed framing. The approved flat FriendArt master stays the Lite and reduced-motion
// picture: a renderer asks for these sheets only in full mode. No value, verdict logic or number lives in the frames.
import manifest from '../assets/tumtum/manifest.json';

export type TumtumClip = 'idle' | 'dig' | 'plant' | 'drip' | 'fits' | 'look';
export interface TumtumFrame { x: number; y: number; w: number; h: number; timeMs: number }
export interface TumtumSheet { url: string; atlas: readonly [number, number]; frames: readonly TumtumFrame[]; durationMs: number; loop: boolean }

/** One literal URL per sheet, so the bundler emits each file and nothing is fetched until a sheet is asked for. */
const URLS: Record<TumtumClip | 'poster', () => string> = {
  idle: () => new URL('../assets/tumtum/idle.webp', import.meta.url).href,
  dig: () => new URL('../assets/tumtum/dig.webp', import.meta.url).href,
  plant: () => new URL('../assets/tumtum/plant.webp', import.meta.url).href,
  drip: () => new URL('../assets/tumtum/drip.webp', import.meta.url).href,
  fits: () => new URL('../assets/tumtum/fits.webp', import.meta.url).href,
  look: () => new URL('../assets/tumtum/look.webp', import.meta.url).href,
  poster: () => new URL('../assets/tumtum/poster.webp', import.meta.url).href,
};

/** The atlas cell size every frame uses (192 x 192 with margins). */
export const TUMTUM_CELL = manifest.frameSize[0];
/** The Director's clip map from the manifest: step and outer = dig then plant, work = drip, react = fits / look / poster. */
export const TUMTUM_DIRECTOR = manifest.director;

export function tumtumSheet(clip: TumtumClip): TumtumSheet {
  const entry = manifest.clips[clip];
  return { url: URLS[clip](), atlas: [entry.atlasSize[0], entry.atlasSize[1]] as const, frames: entry.frames, durationMs: entry.durationMs, loop: entry.loop };
}
export const tumtumPoster = () => URLS.poster();

/** The frame to draw `elapsed` ms into a clip: the last sample at or before it; idle loops, a finite clip holds its end pose. */
export function tumtumFrame(clip: TumtumClip, elapsed: number): TumtumFrame {
  const { frames, durationMs, loop } = manifest.clips[clip];
  const t = loop ? ((elapsed % durationMs) + durationMs) % durationMs : Math.min(Math.max(elapsed, 0), durationMs);
  let pick = frames[0]!;
  for (const frame of frames) if (frame.timeMs <= t) pick = frame; else break;
  return pick;
}

/** The same model as one GLB (one rig, in-place clips), for the real-time 3D spike only: never warmed with the sheets. */
export const tumtumGlb = () => new URL('../assets/tumtum/tumtum.glb', import.meta.url).href;

/** Every sheet's URL, for a full-mode renderer to warm the cache once (never in Lite or reduced motion). */
export const tumtumUrls = () => Object.values(URLS).map(url => url());
