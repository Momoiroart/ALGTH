// Art delivers these four files together after G0 and model QA. Until then keep
// the previous approved map intact. Never mix a new Full island with old stills.
const files = import.meta.glob('./assets/hkico-hall*.{glb,webp}', {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string | undefined>;
const model = files['./assets/hkico-hall.glb'];
const lobby = files['./assets/hkico-hall-lobby.webp']; // HarborSea, ~33°
const map = files['./assets/hkico-hall-map.webp'];     // phone CourseDestinations, 56°
const chart = files['./assets/hkico-hall-chart.webp']; // wide CourseChart, 0.85 rad
const pack = model && lobby && map && chart ? { model, lobby, map, chart } : null;

export const hallFor = (slug: string) => slug.toLowerCase() === 'hkico-papers' ? pack : null;
