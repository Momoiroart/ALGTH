import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { pyCopy } from '../pysteps/copy.ts';
import { ChoiceCard } from './ChoiceCard.tsx';
import { LessonMap } from './LessonMap.tsx';
import { PyStepsPlayer } from '../PyStepsPlayer.tsx';
import { hkicoPy1Final } from '../pysteps/hkico-py1-final.ts';

// HKICO round 2 (concept A): the lesson map and the mark on a judged card. Synthetic options only.
const t = pyCopy.en;
const items = [
  { name: 'Guess', count: 1, done: true, reach: true, star: false },
  { name: 'Learn', count: 2, done: false, reach: true, star: false },
  { name: 'Practise', count: 2, done: false, reach: false, star: false },
  { name: 'Challenge', count: 1, done: false, reach: false, star: true },
];

describe('the lesson map', () => {
  const html = renderToStaticMarkup(createElement(LessonMap, { items, current: 1, viewed: 1, q: 1, label: t.mapLabel, hardest: t.hardest, questions: n => `${n} questions`, line: 'Step 2/4 · Learn · question 1 of 2', onPick: () => {} }));
  it('every step with its question count; the one on screen outlined with q/n; the hardest starred with its word', () => {
    expect(html.match(/class="py-map-name"/g)).toHaveLength(4);
    expect(html).toContain('<li data-now="true">');
    expect(html).toContain('>1/2</span>');
    expect(html).toContain(`class="py-map-star">${t.hardest}</span>`);
    expect(html).toContain(' · 2 questions');
    expect(html).toContain('Step 2/4 · Learn · question 1 of 2');
  });
  it('only the steps done, the current one and those reached are buttons; aria-current on the one on screen', () => {
    expect(html.match(/<button/g)).toHaveLength(2);
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
  });
  // Relief 19 Nov 12:17 item 7: a six-phase done page at 1440 ran its last pill under "Saved".
  it('starts with every name; in the lesson bar it folds to the counts only when the pills do not fit (measured)', () => {
    expect(html).toContain('<nav class="py-map" aria-label=');
    expect(html).not.toContain('data-tight');
    const source = readFileSync(new URL('./LessonMap.tsx', import.meta.url), 'utf8');
    expect(source).toContain("nav.current?.closest<HTMLElement>('.kit-topbar-steps')");
    expect(source).toContain('if (!on && list.scrollWidth > room.clientWidth + 1) setTight(key);');
    expect(source).toContain('const key = `${names}:${width}:${fonts}`;');
    const rework = readFileSync(new URL('../lesson-rework.css', import.meta.url), 'utf8');
    expect(rework).toContain('.lesson-steps .py-map:not([data-tight]) li:not([data-now]) .py-map-name:not(#rw){position:static');
    expect(rework).not.toMatch(/\.lesson-steps \.py-map li:not\(\[data-now\]\) \.py-map-name:not\(#rw\)\{position:static/);
  });
  // Self-score 19 Nov: at 375 a six-phase done page ran its star pill past the top bar's clipped centre cell.
  it('under 1024 the pill row may only be as wide as the top bar\'s centre cell, so it scrolls there', () => {
    const rework = readFileSync(new URL('../lesson-rework.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const phone = rework.slice(rework.indexOf('@media (max-width:1023px){\n  html[data-lesson-layout=rework] .py-map ol:not(#rw)'));
    const block = phone.slice(0, phone.indexOf('\n}'));
    expect(block).toContain('.py-map ol:not(#rw){gap:2px;margin-block:-3px;padding-block:3px;overflow-x:auto');
    expect(block).toContain('.kit-topbar-steps .lesson-steps:not(#rw){flex:0 1 auto;min-width:0;max-width:100%}');
    expect(block).toContain('.kit-topbar-steps .lesson-steps .py-header:not(#rw){min-width:0;max-width:100%}');
    expect(block).toContain('.kit-topbar-steps .lesson-steps .py-map:not(#rw){min-width:0;max-width:100%}');
  });
});

describe('the done page and the free workspace keep inside their boxes (self-score 19 Nov)', () => {
  it('the friends in the Remember picture size to the picture\'s width (158 px at 1366 cut the last slime)', () => {
    const trace = readFileSync(new URL('../trace.css', import.meta.url), 'utf8');
    expect(trace).toContain('.review-picture[data-kind=cast]{container-type:inline-size}');
    expect(trace).toContain('.review-picture[data-kind=cast] .flat-wun{height:min(124px,58%,30cqi)}');
    expect(trace).toContain('.review-picture[data-kind=cast] .flat-slimes{height:min(62px,30%,14cqi)}');
  });
  it('on a phone the free workspace\'s title and lead take a line each, so its two buttons share a row', () => {
    const blocks = readFileSync(new URL('../blocks/blocks.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const narrow = blocks.slice(blocks.indexOf('@media (max-width:767px),(orientation:portrait) and (max-width:1023px){'));
    expect(narrow.slice(0, narrow.indexOf('\n}'))).toContain('.block-sandbox-head :is(h2,p){flex-basis:100%}');
  });
});

describe('Relief 19 Nov 15:34 fix list', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  it('D1: an overview chip keeps its number on one line ("ข้อ 10" wrapped at 1600 TH)', () => {
    expect(read('../pysteps.css')).toContain('.py-test-marks[data-overview] .trace-btn{gap:4px;padding-inline:8px;white-space:nowrap}');
    // ...and every row fits under Pong at 1600x1000: his picture takes a quarter of the screen's height, at most 340 px.
    expect(read('../pysteps.css')).toContain('.kit-stage:has(.py-test-overview)>.kit-stage-canvas{flex-basis:min(340px,25vh)}');
  });
  it('D2: "More below" sits in a band under the body, never on the body\'s controls (lesson zones and the stage foot)', () => {
    const shell = read('../../../../packages/ui/src/lesson-shell.css');
    expect(shell).toContain('.kit-zone-scroll:has(> .kit-zone-body[data-room]) { padding-bottom: 72px; }');
    expect(shell).not.toContain('.kit-zone-scroll > .kit-zone-body[data-room] { padding-bottom: 72px; }');
    expect(shell).not.toMatch(/\.kit-zone-scroll\[data-more\][^{]*::after \{[^}]*background/);
    const stage = read('../../../../packages/ui/src/stage.css');
    expect(stage).toContain('.kit-stage-foot-scroll:has(> .kit-stage-foot[data-room]) { padding-bottom: 72px; }');
    expect(read('../../../../packages/ui/src/lessonShell.tsx')).toContain('&& !(band > 0 && !scrolling)');
  });
  it('D5: under 1024 the lesson top bar stays at the top in both layouts, with focus scrolled clear of it', () => {
    expect(read('../lesson-rework.css')).toContain('html[data-lesson-layout=rework] .app-frame .app-topbar:not(#rw){position:sticky;top:0;z-index:50}');
    const flow = read('../pysteps/lessonFlow.css');
    expect(flow).toContain('html[data-lesson-layout=flow] .app-frame .app-topbar { position: sticky; top: 0; z-index: 50; }');
    expect(flow).toContain('html[data-lesson-layout=flow] { scroll-padding-top: 72px; }');
  });
  it('D6 + D8 (18:07): a lesson done page gives the stage a third below 1600, review cards 21rem+, "Remember" its own row; the stage is 3:4 and sticky', () => {
    const css = read('../pysteps.css');
    const wide = css.slice(css.indexOf('@media (min-width:1024px){\n  .py-player[data-done]:not([data-test])'));
    const block = wide.slice(0, wide.indexOf('\n}'));
    expect(block).toContain('.py-player[data-done]:not([data-test]){grid-template-columns:minmax(0,2fr) minmax(0,1fr)}');
    expect(block).toContain('>.py-scene{grid-column:2;position:sticky;top:16px;align-self:start;height:auto;aspect-ratio:3/4;max-height:calc(100dvh - 32px)}');
    expect(block).toContain('.review-cards{grid-template-columns:repeat(auto-fit,minmax(min(100%,21rem),1fr))}');
    expect(css).toContain('@media (min-width:1600px){\n  .py-player[data-done]:not([data-test]){grid-template-columns:minmax(0,3fr) minmax(0,2fr)}');
    const two = css.slice(css.indexOf('@media (min-width:1024px) and (max-width:1874px){'));
    expect(two.slice(0, two.indexOf('\n}'))).toContain('.review-cards>.review-card:first-child{grid-column:1/-1}');
    // The stage no longer stretches to the cards' height (at 1920 a long lesson framed sand).
    expect(css).not.toContain('.py-player[data-done]:not([data-test])[data-done][data-done]>.py-scene{align-self:stretch');
  });
  it('D2b (18:07): the inline Try it puts Run in the reference zone\'s foot, in view at first paint', () => {
    const engine = read('../blocks/engine.tsx');
    expect(engine).toContain('{headSlot ? createPortal(head, headSlot) : head}');
    expect(engine).toContain('{!open && runRow(runInline)}');
    expect(read('../PyStepsPlayer.tsx')).toContain('tryHere ? <div ref={setTryFoot} className="py-test-try-foot"/> : undefined');
    expect(read('../pysteps.css')).toContain('.py-player[data-test] .py-test-try-foot .trace-btn{padding-inline:12px}');
  });
  it('M1 (18:07): a header the player places at the top goes under the sticky bar, not behind it', () => {
    const player = read('../PyStepsPlayer.tsx');
    expect(player).toContain('export const barCover = () => {');
    expect(player.match(/getBoundingClientRect\(\)\.top - 8 - barCover\(\)/g)).toHaveLength(2);
  });
  it('M3 (18:07): the closed and not-ready cards sit in the middle of a laptop or big screen, larger from 1600x1000', () => {
    const student = read('../../../../apps/web/src/features/student/student.css');
    expect(student).toContain('@media(min-width:1024px) and (min-height:700px){.restricted-card{position:relative;top:calc((100dvh - 57px) / 2);margin-block:0;transform:translateY(-50%)}}');
    expect(student).toContain('.restricted-card{width:min(720px,calc(100% - 64px));gap:20px;padding:48px 44px}');
  });
  it('self-score round 6: a big flat trail grows with its stage, and the done heading takes focus without a ring', () => {
    const trek = read('../pysteps/trek.css');
    expect(trek).toContain('.trek-pong-at{height:min(82%,max(132px,34cqmin))}');
    expect(trek).toContain('.trek-flat{--trek-pad:max(clamp(18px,6%,40px),15cqmin)}');
    expect(trek).toContain('.trek-flat{container-type:size}');
    expect(read('../pysteps.css')).toContain('.py-player .py-done>h2[tabindex="-1"]:focus{outline:none;box-shadow:none}');
    // A full test's next question starts at its top: the heading takes focus without scrolling the page under the bar.
    const player = read('../PyStepsPlayer.tsx');
    expect(player).toContain("heading.focus({ preventScroll: true });\n    if (typeof window.scrollTo === 'function') window.scrollTo({ top: 0, behavior: 'auto' });");
  });
  it('R1 (Relief re-gate 19 Nov 22:15): a phone lesson bar shows there are more pills, and keeps the one on screen (or the star) in view', () => {
    // Off the lesson bar there is nothing to mark: no edge words in the markup.
    const html = renderToStaticMarkup(createElement(LessonMap, { items, current: 1, viewed: 1, q: 1, label: 'Steps', hardest: t.hardest ?? 'Star', questions: n => `${n} questions`, line: 'Step 2', onPick: () => {} }));
    expect(html).not.toContain('data-more-');
    const rework = read('../lesson-rework.css');
    const phone = rework.slice(rework.indexOf('@media (max-width:1023px){\n  html[data-lesson-layout=rework] .py-map ol:not(#rw)'));
    const block = phone.slice(0, phone.indexOf('\n}'));
    expect(block).toContain('.kit-topbar-steps .py-map[data-more-end] ol:not(#rw){-webkit-mask-image:linear-gradient(to right,black calc(100% - 28px),transparent)');
    expect(block).toContain('.kit-topbar-steps .py-map[data-more-start] ol:not(#rw){-webkit-mask-image:linear-gradient(to left,black calc(100% - 28px),transparent)');
    expect(block).toContain('.kit-topbar-steps .py-map[data-more-start][data-more-end] ol:not(#rw)');
    const map = read('./LessonMap.tsx');
    expect(map).toContain("list.querySelector<HTMLElement>('li[data-now]') ?? list.querySelector<HTMLElement>('li[data-star]')");
    expect(map).toContain('data-more-end={edges.end || undefined}');
  });
  it('D4 and D3: from 1600x1000 the score card and its chips grow with the screen; from 2200x1200 the lesson type steps up', () => {
    const css = read('../pysteps.css');
    const d4 = css.slice(css.indexOf('@media (min-width:1600px) and (min-height:1000px){\n  .py-player[data-test][data-done]'));
    const d4block = d4.slice(0, d4.indexOf('\n}'));
    expect(d4block).toContain('.py-test-marks:not([data-overview]){grid-auto-rows:clamp(56px,10vh,150px)}');
    expect(d4block).toContain('.py-player[data-test][data-done]{box-sizing:border-box;min-height:calc(100dvh - 73px);padding-bottom:16px}');
    // D6 the same way: a lesson's done page fills the screen's height from 1600x1000.
    expect(css).toContain('.py-player[data-done]:not([data-test])>.py-done{align-self:stretch;align-content:start}');
    expect(css).toContain('.py-done>.trace-notebook:last-child>textarea{flex:1 1 auto;min-height:6rem;resize:none}');
    expect(css).toContain('@media (min-width:2200px) and (min-height:1200px){\n  html[data-lesson-layout]:has(.py-player[data-done]:not([data-test])){font-size:125%;');
    const d3 = css.slice(css.lastIndexOf('@media (min-width:2200px) and (min-height:1200px){'));
    const block = d3.slice(0, d3.indexOf('\n}'));
    expect(block).toContain('html[data-lesson-layout]:has(.py-player[data-test]){font-size:125%;');
    expect(block).toContain('.py-player[data-test] .py-choice label{min-height:clamp(72px,10vh,160px);font-size:var(--type-h3)}');
    // Nothing below 1600 wide changes: 1366 and 1440 keep their sizes (Relief 15:47).
    expect(css).not.toMatch(/@media \(min-width:(1[0-5]\d\d)px\)[^{]*\{\s*html\[data-lesson-layout\][^{]*\{font-size/);
  });
  it('D7: the staff password heading takes focus without a ring', () => {
    expect(read('../../../../apps/web/src/features/auth/auth.css')).toContain('html body .staff-password-page h1[tabindex="-1"]:focus{outline:none;box-shadow:none}');
  });
});

describe('a final and its hardest question (slice 3)', () => {
  // q1-q4 answered right in this round: the final opens on its last question, the challenge.
  const draft = JSON.stringify({ v: 1, answers: Object.fromEntries(['q1', 'q2', 'q3', 'q4'].map(id => [id, { answer: 'a', correct: true, awarded: 0 }])) });
  const page = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: hkicoPy1Final, locale: 'en', initialCode: draft }));
  // P1: an HKICO step lesson draws its steps with the kit stepper (LessonStepper), no longer the older map.
  it('the stepper lists its questions Q1-Q5, the last starred with its word, and says which one is on screen', () => {
    expect(page.match(/class="kit-step-label"/g)).toHaveLength(5);
    expect(page).toContain('<span class="kit-step-label">Q5</span>');
    expect(page).toContain('Question 5 of 5');
    expect(page.match(/data-star="true"/g)).toHaveLength(1);
    expect(page).toContain(`<span class="kit-step-mark-word">${t.hardest}</span>`);
    expect(page.match(/aria-current="step"/g)).toHaveLength(1);
  });
  it('the real question carries its source and "Hardest" with the star, hints behind Need a hint?, and Wun says it is the hardest', () => {
    expect(page).toContain('class="py-hard"');
    expect(page).toContain(`${t.hardest}</span></p>`);
    expect(page).toContain(t.needHint);
    expect(page).toContain(t.sayHard);
  });
});

describe('the mark on a judged card', () => {
  const ask = { kind: 'choice' as const, mode: 'output' as const, options: ['a', 'b'].map(id => ({ id, text: { en: id, th: id }, note: { en: `note ${id}`, th: `note ${id}` } })) };
  const card = (judged?: Map<string, 'right' | 'wrong'>) => renderToStaticMarkup(createElement(ChoiceCard, { id: 'x', ask, picked: new Set(['b']), onPick: () => {}, notes: new Set(['b']), locale: 'en', t, disabled: false, judged }));
  it('a wrong pick is marked on the card with an icon and words, the other card not', () => {
    const html = card(new Map([['b', 'wrong']]));
    expect(html.match(/data-judged=/g)).toHaveLength(1);
    expect(html).toContain('data-judged="wrong"');
    expect(html).toContain(t.judgedWrong);
  });
  it('a right pick says so; no verdict, no mark', () => {
    expect(card(new Map([['b', 'right']]))).toContain(t.judgedRight);
    expect(card()).not.toContain('data-judged');
  });
});
