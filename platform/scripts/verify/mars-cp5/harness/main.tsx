// Mars CP5 verify harness (NOT shipped, not part of the app build): mounts the real Mars player and stage with stub
// lesson callbacks so the heavy-slot capture can walk M1L1-M1L4. Query: ?lesson=mars-m1l1..l4 &lang=th|en
// &motion=lite|full &mission=<index> &program=answer|all|none &intro=on|drag. Exposes window.marsHarness.log.
// It deliberately lives under platform/scripts/verify, outside the tsc include and the product bundles.
import { createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/sarabun/thai-400.css';
import '@fontsource/sarabun/thai-600.css';
import '../../../../packages/ui/src/tokens.css';
import '../../../../apps/web/src/lantern.css';
import { marsLessons, type MarsSlug } from '../../../../courses/posn/src/mars/m1l1';
import { player } from '../../../../apps/web/src/features/student/players/mars/MarsPlayer';

import { answers, program } from './fixtures.ts';

const q = new URLSearchParams(location.search);
const slug = (q.get('lesson') ?? 'mars-m1l1') as MarsSlug;
const lesson = marsLessons[slug];
const locale = q.get('lang') === 'en' ? 'en' : 'th';
const mission = Math.min(Math.max(0, Number(q.get('mission') ?? 0)), lesson.missions.length - 1);
const chosen = lesson.missions[mission]!;
const answer = q.get('program') === 'answer' ? answers[slug]?.[chosen.id] : undefined;
document.documentElement.lang = locale;
if (q.get('motion') === 'lite') document.documentElement.dataset.lite = '';
if (['calm', 'lite'].includes(q.get('motion') ?? '')) document.documentElement.dataset.motion = 'calm';
if (q.get('intro') !== 'on') for (const id of ['mars.drag-block', 'mars.green-flag', 'mars.drop-battery', 'mars.turn', 'mars.fix-bug', 'mars.repeat', 'mars.plan', 'mars.event'])
  if (!(q.get('intro') === 'drag' && id === 'mars.drag-block')) localStorage.setItem(`algth.intro.v1:guest:${encodeURIComponent(id)}`, '1');
const draft = {
  v: 2,
  passed: lesson.missions.slice(0, mission).map(m => m.id),
  at: mission,
  programs: q.get('program') === 'all'
    ? Object.fromEntries(lesson.missions.map(m => [m.id, program(answers[slug]![m.id]!)]))
    : answer ? { [chosen.id]: program(answer) } : {},
};
// One isolated tab per matrix cell. Restore only an actual reload of the same URL.
const key = 'cp5:' + slug;
const fix = q.get('program') === 'all';
const reload = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming)?.type === 'reload';
const saved = reload || fix ? sessionStorage.getItem(key) : null;
const state = saved ? JSON.parse(saved) : { code: JSON.stringify(draft), attempts: 0, completes: 0 };
// Replace only the programs on correction. The failed attempt and any earned progress survive.
if (fix && !reload && saved) state.code = JSON.stringify({ ...JSON.parse(state.code), programs: draft.programs });
const persist = () => sessionStorage.setItem(key, JSON.stringify(state));
const log: unknown[] = [];
(window as unknown as Record<string, unknown>).marsHarness = { log, state, resumed: reload && !!saved, slug, locale, mission: chosen.id, answer: !!answer || fix };
document.body.style.cssText = 'margin:0;background:#f7f0e6;font-family:Nunito,Sarabun,sans-serif';
const frame = document.getElementById('root')!;
frame.style.cssText = `padding:${innerWidth < 720 ? '8px' : '16px 28px'};box-sizing:border-box;min-height:100dvh`;
createRoot(frame).render(createElement(StrictMode, null, createElement(player.Player, {
  slug, locale, initialCode: state.code, initialCompleted: state.completes > 0, initialAttempts: state.attempts, note: '', onNoteChange() {},
  onProgress: (v: {code: string; attempts: number}) => {
    state.code = v.code; state.attempts = v.attempts; persist(); log.push(['progress', v]);
  }, onPredict() {}, onHint() {},
  onRun: async (e: unknown) => { log.push(['run', e]); },
  onComplete: async (e: unknown) => { state.completes++; persist(); log.push(['complete', e]); return { cleanRetry: false }; },
} as never)));
