// Mars M1L1 pilot verify harness (NOT shipped; outside the tsc include and the product bundles). Mounts the real Mars
// player with stub lesson callbacks. Same build serves the "before" (0ded0367) and "after" (patch rev 2) runs.
// Query: ?lang=th|en &motion=calm|full &lite=1 &mission=<0-4> &program=answer|none &intro=on &resume=1
//   lite=1   sets html[data-lite] and calm motion, and loads lantern.css (the app-wide Lite rule that drops background images)
//   resume=1 mounts from the draft the previous page saved (localStorage), completed if that page saved XP: the reload check
// Exposes window.marsHarness = { log, saves, completes } for the gate.
import { createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/sarabun/thai-400.css';
import '@fontsource/sarabun/thai-600.css';
import '../../../../packages/ui/src/tokens.css';
import '../../../../apps/web/src/lantern.css';
import { marsLessons } from '../../../../courses/posn/src/mars/m1l1';
import { player } from '../../../../apps/web/src/features/student/players/mars/MarsPlayer';

const G = 'rover_flag', F = 'rover_forward', L = 'rover_left', R = 'rover_right', D = 'rover_drop';
/** The known answers (same as courses/posn/src/mars/m1l1.test.ts). */
const answers: Record<string, string[]> = {
  straight: [G, F, F, F, F, D], turn: [G, F, F, F, L, F, F, D], zigzag: [G, F, L, F, R, F, L, F, R, F, D],
  fix: [G, F, F, L, F, F, D], build: [G, F, F, L, F, R, F, L, F, D],
};
type Saved = { type: string; next?: { block: Saved } };
const chain = (types: string[]): Saved => types.reduceRight<Saved | undefined>((next, type) => ({ type, ...(next ? { next: { block: next } } : {}) }), undefined)!;
const program = (types: string[]) => ({ blocks: { languageVersion: 0, blocks: [{ ...chain(types), x: 24, y: 24 }] } });

const q = new URLSearchParams(location.search);
const lesson = marsLessons['mars-m1l1'];
const locale = q.get('lang') === 'en' ? 'en' : 'th';
const mission = Math.min(Math.max(0, Number(q.get('mission') ?? 0)), lesson.missions.length - 1);
const chosen = lesson.missions[mission]!;
const STORE = 'mars-pilot-harness';
document.documentElement.lang = locale;
if (q.get('lite') === '1') { document.documentElement.dataset.lite = ''; document.documentElement.dataset.motion = 'calm'; }
if (q.get('motion') === 'calm') document.documentElement.dataset.motion = 'calm';
if (q.get('intro') !== 'on') for (const id of ['mars.drag-block', 'mars.green-flag', 'mars.drop-battery', 'mars.turn', 'mars.fix-bug'])
  localStorage.setItem(`algth.intro.v1:guest:${encodeURIComponent(id)}`, '1');
else for (const id of ['mars.drag-block', 'mars.green-flag', 'mars.drop-battery', 'mars.turn', 'mars.fix-bug'])
  localStorage.removeItem(`algth.intro.v1:guest:${encodeURIComponent(id)}`);

const resumed = q.get('resume') === '1' ? JSON.parse(localStorage.getItem(STORE) ?? 'null') as { code: string; completed: boolean } | null : null;
if (q.get('resume') !== '1') localStorage.removeItem(STORE);
const draft = {
  v: 2, passed: lesson.missions.slice(0, mission).map(m => m.id), at: mission,
  programs: q.get('program') === 'answer' ? { [chosen.id]: program(answers[chosen.id]!) } : {},
};
const state = { code: resumed?.code ?? JSON.stringify(draft), completed: resumed?.completed ?? false };
const harness = { log: [] as unknown[], saves: 0, completes: 0, mission: chosen.id, resumed: !!resumed };
(window as unknown as Record<string, unknown>).marsHarness = harness;
const keep = () => localStorage.setItem(STORE, JSON.stringify(state));
document.body.style.cssText = 'margin:0;background:#f7f0e6;font-family:Nunito,Sarabun,sans-serif';
const frame = document.getElementById('root')!;
frame.style.cssText = `padding:${innerWidth < 720 ? '8px' : '16px 28px'};box-sizing:border-box;min-height:100dvh`;
createRoot(frame).render(createElement(StrictMode, null, createElement(player.Player, {
  slug: 'mars-m1l1', locale, initialCode: state.code, initialCompleted: state.completed, note: '', onNoteChange() {},
  onProgress: (v: { code: string }) => { harness.saves++; state.code = v.code; keep(); harness.log.push(['progress', v]); },
  onPredict() {}, onHint() {},
  onRun: async (e: unknown) => { harness.log.push(['run', e]); },
  onComplete: async (e: unknown) => { harness.completes++; state.completed = true; keep(); harness.log.push(['complete', e]); return { cleanRetry: false }; },
} as never)));
