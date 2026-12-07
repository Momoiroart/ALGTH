// Mars CP5 verify harness (NOT shipped, not part of the app build): mounts the real Mars player and stage with stub
// lesson callbacks so the heavy-slot capture can walk M1L1-M1L4. Query: ?lesson=mars-m1l1..l4 &lang=th|en
// &motion=calm|full &mission=<index> &program=answer|none &intro=on. Exposes window.marsHarness.log.
// It deliberately lives under platform/scripts/verify, outside the tsc include and the product bundles.
import { createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/sarabun/thai-400.css';
import '@fontsource/sarabun/thai-600.css';
import '../../../../packages/ui/src/tokens.css';
import { marsLessons, type MarsSlug } from '../../../../courses/posn/src/mars/m1l1';
import { player } from '../../../../apps/web/src/features/student/players/mars/MarsPlayer';

type Answer = string | { repeat: number; body: Answer[] } | { touch: Answer[] };
const G = 'rover_flag', F = 'rover_forward', L = 'rover_left', R = 'rover_right', D = 'rover_drop';
const rep = (repeat: number, body: Answer[]): Answer => ({ repeat, body });
const touch = (body: Answer[]): Answer => ({ touch: body });

/** The known answer per lesson and mission id (same answers the unit tests prove). */
const answers: Record<string, Record<string, Answer[]>> = {
  'mars-m1l1': {
    straight: [G, F, F, F, F, D], turn: [G, F, F, F, L, F, F, D], zigzag: [G, F, L, F, R, F, L, F, R, F, D],
    fix: [G, F, F, L, F, F, D], build: [G, F, F, L, F, R, F, L, F, D],
  },
  'mars-m1l2': {
    'repeat-straight': [G, rep(5, [F]), D], 'repeat-turn': [G, rep(4, [F]), L, rep(2, [F]), D],
    'repeat-count': [G, rep(3, [F]), R, rep(2, [F]), D], 'repeat-fix': [G, rep(4, [F]), D],
    'build-loops': [G, rep(2, [F]), R, F, L, rep(2, [F]), D],
  },
  'mars-m1l3': {
    'arrange-north': [G, F, F, R, F, F, F, D], 'plan-two-turns': [G, F, L, F, R, F, D],
    'plan-long': [G, F, F, F, F, L, F, F, L, F, D], 'plan-fix': [G, F, L, F, F, D],
    'build-plan': [G, F, F, L, F, R, F, L, F, D],
  },
  'mars-m1l4': {
    'signal-drop': [G, F, F, touch([D])], 'signal-twice': [G, F, F, F, D, touch([L, R])],
    'signal-turn': [G, F, F, F, D, touch([R])], 'signal-fix': [G, F, F, touch([D])],
    'build-events': [G, F, F, R, F, L, F, F, D, touch([L, R])],
  },
};

type Saved = { type: string; x?: number; y?: number; fields?: Record<string, unknown>; inputs?: Record<string, unknown>; next?: { block: Saved } };
/** Blockly saved-JSON form of an answer (strings, repeat with its body, touch with its DO stack). */
function saved(steps: readonly Answer[]): Saved | undefined {
  if (!steps.length) return undefined;
  const [first, ...rest] = steps;
  const next = rest.length ? { next: { block: saved(rest)! } } : {};
  if (typeof first === 'string') return { type: first, ...next };
  if ('repeat' in first) return { type: 'rover_repeat', fields: { TIMES: first.repeat }, inputs: { STACK: saved(first.body) ? { block: saved(first.body)! } : undefined }, ...next };
  return { type: 'rover_touch', inputs: { DO: saved(first.touch) ? { block: saved(first.touch)! } : undefined }, ...next };
}
const program = (steps: Answer[]) => ({ blocks: { languageVersion: 0, blocks: [{ ...saved(steps)!, x: 24, y: 24 }] } });

const q = new URLSearchParams(location.search);
const slug = (q.get('lesson') ?? 'mars-m1l1') as MarsSlug;
const lesson = marsLessons[slug];
const locale = q.get('lang') === 'en' ? 'en' : 'th';
const mission = Math.min(Math.max(0, Number(q.get('mission') ?? 0)), lesson.missions.length - 1);
const chosen = lesson.missions[mission]!;
const answer = q.get('program') === 'answer' ? answers[slug]?.[chosen.id] : undefined;
document.documentElement.lang = locale;
if (q.get('motion') === 'calm') document.documentElement.dataset.motion = 'calm';
if (q.get('intro') !== 'on') for (const id of ['mars.drag-block', 'mars.green-flag', 'mars.drop-battery', 'mars.turn', 'mars.fix-bug', 'mars.repeat', 'mars.plan', 'mars.event'])
  localStorage.setItem(`algth.intro.v1:guest:${encodeURIComponent(id)}`, '1');
const draft = {
  v: 2,
  passed: lesson.missions.slice(0, mission).map(m => m.id),
  at: mission,
  programs: answer ? { [chosen.id]: program(answer) } : {},
};
const log: unknown[] = [];
(window as unknown as Record<string, unknown>).marsHarness = { log, slug, locale, mission: chosen.id, answer: !!answer };
document.body.style.cssText = 'margin:0;background:#f7f0e6;font-family:Nunito,Sarabun,sans-serif';
const frame = document.getElementById('root')!;
frame.style.cssText = `padding:${innerWidth < 720 ? '8px' : '16px 28px'};box-sizing:border-box;min-height:100dvh`;
createRoot(frame).render(createElement(StrictMode, null, createElement(player.Player, {
  slug, locale, initialCode: JSON.stringify(draft), note: '', onNoteChange() {},
  onProgress: (v: unknown) => log.push(['progress', v]), onPredict() {}, onHint() {},
  onRun: async (e: unknown) => { log.push(['run', e]); },
  onComplete: async (e: unknown) => { log.push(['complete', e]); return { cleanRetry: false }; },
} as never)));
