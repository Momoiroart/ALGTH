// HKICO E4 synthetic harness entry (Director 2026-12-07): mounts the real detached ScholarsRoadStage on an empty page so a
// heavy slot can exercise it without putting it on the learner route. Not shipped, not imported by the app.
// Query: ?path=scratch|blockly|python&locale=th|en. Window hooks for Playwright: __roadStage, __unmount, __status.
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { ScholarsRoadStage, type RoadStageHandle } from '../../../apps/web/src/features/student/scholarsRoad/ScholarsRoadStage';
import type { RoadGate, RoadPath } from '../../../apps/web/src/features/student/scholarsRoad/roadModel';

const GATES: Record<RoadPath, readonly RoadGate[]> = {
  scratch: ['d1-hall', 'd2-academy', 'd3-port-gate', 'd4-cliff-hall', 'd6-qilin'],
  blockly: ['d1-hall', 'd2-academy', 'd3-port-gate'],
  python: ['d1-hall', 'd2-academy', 'd3-port-gate'],
};
const params = new URLSearchParams(location.search);
const path = (params.get('path') ?? 'scratch') as RoadPath;
const locale = (params.get('locale') ?? 'th') === 'en' ? 'en' : 'th';
const capture = params.has('capture');
const gates = GATES[path] ?? GATES.scratch;
const status = document.getElementById('status')!;
const say = (text: string) => { status.textContent = text; };
declare global {
  interface Window { __roadStage?: RoadStageHandle | null; __unmount?: () => void; __status?: string }
}
window.__status = 'booting';
const root = createRoot(document.getElementById('stage')!);
root.render(createElement(ScholarsRoadStage, {
  gates,
  locale,
  title: locale === 'en' ? 'Lantern Hall' : 'หอโคมไฟ',
  capture,
  onReady: () => { window.__status = 'ready'; say(`ready · ${path} · ${locale}`); },
  onStage: (stage: RoadStageHandle | null) => {
    window.__roadStage = stage;
    // Still mode has no 3D handle: onStage(null) now fires on purpose, so the status says "still", not "booting".
    window.__status = stage ? 'ready' : 'still';
    say(`${stage ? 'ready' : 'still'} · ${path} · ${locale}`);
  },
}));
window.__unmount = () => { root.unmount(); window.__roadStage = null; window.__status = 'unmounted'; say('unmounted'); };
