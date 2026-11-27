import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { CodeLines, VariableWatch, trackLine } from './trace';
import { TaskCard } from './taskCard';
import type { TaskPart } from './taskCard';
import { FaceCard, StageFrame, createReaction, reactionHold } from './stage';
import { LessonSkeleton, OrbitalLoader, SandBoatScene, Skeleton, StageLoading, formatElapsed, toyDelay } from './loaders';
import { DoorChoice, IslandSceneFrame, PauseMotionButton, ShowPasswordButton, SignInField } from './signIn';
import { FocusToggle, ZoomViewer, containZoomTab } from './lessonZoom';
import { GameZone } from './gameZone';
import { LessonWorkspace } from './lessonShell';
import { createMotion, motionTokens, prefersCalm } from './motion';
import type { GsapLike } from './motion';

const read = (name: string) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
// Props stay loosely typed here so a test can pass children as the third argument; the components' own types are checked by tsc in the app.
const make = createElement as unknown as (type: unknown, props: object, ...children: unknown[]) => ReactElement;
const html = (type: unknown, props: object, ...children: unknown[]) => renderToStaticMarkup(make(type, props, ...children));

describe('CodeLines', () => {
  const out = html(CodeLines, { label: 'Program', lines: ['x = 1', '', 'print(x)'], current: 3, currentWord: 'runs now' });
  it('is a named figure with one numbered row per line, numbers hidden from a screen reader', () => {
    expect(out.startsWith('<figure class="kit-code" aria-label="Program"><ol class="kit-code-lines">')).toBe(true);
    expect(out.match(/<li class="kit-code-line"/g)).toHaveLength(3);
    expect(out).toContain('<span class="kit-code-no" aria-hidden="true">1</span><code class="kit-code-text">x = 1</code>');
  });
  it('marks only the running line, in words as well as colour', () => {
    expect(out.match(/aria-current="step"/g)).toHaveLength(1);
    expect(out).toContain('<li class="kit-code-line" data-line="3" data-now="" aria-current="step"><span class="kit-code-no" aria-hidden="true">3</span><code class="kit-code-text">print(x)</code><span class="kit-sr">runs now</span></li>');
  });
  it('keeps an empty line one row high', () => {
    expect(out).toContain('<code class="kit-code-text"> </code>');
  });
  it('slides from the line that ran before, only when the line changes, and not on the first line', () => {
    expect(trackLine({ line: undefined, from: 0 }, 2)).toEqual({ line: 2, from: 0 });
    const moved = trackLine({ line: 1, from: 0 }, 3);
    expect(moved).toEqual({ line: 3, from: -2 });
    expect(trackLine(moved, 3)).toBe(moved);
    expect(trackLine(moved, 2)).toEqual({ line: 2, from: 1 });
  });
  it('moves the band and the pointer together over 200 ms, from --kit-from lines away', () => {
    const css = read('trace.css');
    expect(css).toContain('.kit-code-line[data-now]::after { content: ""; position: absolute; inset: 0; z-index: -1; background: var(--color-primary-soft); animation: kit-code-band 200ms var(--ease-out) both; }');
    expect(css).toContain('animation: kit-code-pointer 200ms var(--ease-out) both;');
    expect(css).toContain('@keyframes kit-code-band { from { transform: translateY(calc(var(--kit-from, 0) * 100%)); }');
    expect(css).toContain('.kit-watch-row[data-changed] { border-color: var(--color-primary); background: var(--color-primary-soft); animation: kit-watch-flash var(--duration-celebrate) var(--ease-out) 1 both; }');
  });
});

describe('VariableWatch', () => {
  it('shows its empty words when nothing has a value yet', () => {
    expect(html(VariableWatch, { title: 'Variables', vars: [], empty: 'No variables yet' })).toBe('<section class="kit-watch" aria-label="Variables"><p class="kit-watch-title">Variables</p><p class="kit-watch-empty">No variables yet</p></section>');
  });
  it('lists name and value pairs and says which one just changed', () => {
    const out = html(VariableWatch, { title: 'Variables', vars: [{ name: 'x', value: '1' }, { name: 'total', value: '7', changed: true }], empty: '-', changedWord: 'changed' });
    expect(out).toContain('<dl class="kit-watch-list"><div class="kit-watch-row"><dt class="kit-watch-name">x</dt><dd class="kit-watch-value">1</dd></div><div class="kit-watch-row" data-changed=""><dt class="kit-watch-name">total</dt><dd class="kit-watch-value">7<span class="kit-sr">changed</span></dd></div></dl>');
  });
});

describe('TaskCard', () => {
  const parts: TaskPart[] = [
    { kind: 'have', label: 'You have', text: 'a list' },
    { kind: 'do', label: 'Do', text: 'Add the numbers' },
    { kind: 'done', label: 'Done when', text: 'the sum shows' },
    { kind: 'check', label: 'Check', text: 'run it' },
    { kind: 'learn', label: "You'll learn", text: 'loops' },
  ];
  const out = html(TaskCard, { id: 't2', pill: 'Task 2', title: 'Sum the list', intro: 'The camel counts water.', parts }, 'answer');
  it('is an article named by its own heading', () => {
    expect(out.startsWith('<article class="kit-task" aria-labelledby="t2-title"><header class="kit-task-head"><p class="kit-task-pill">Task 2</p><h3 class="kit-task-title" id="t2-title">Sum the list</h3><p class="kit-task-intro">The camel counts water.</p></header>')).toBe(true);
  });
  it('puts Do first, then the other four parts in the order given', () => {
    expect([...out.matchAll(/data-kind="(\w+)"/g)].map(match => match[1])).toEqual(['do', 'have', 'done', 'check', 'learn']);
    expect(out).toContain('<div class="kit-task-part" data-kind="do" style="--i:0"><dt class="kit-task-chip">Do</dt><dd class="kit-task-text">Add the numbers</dd></div>');
  });
  it('unfurls the parts 35 ms apart over 280 ms from 14 px, six at most in the wave', () => {
    expect([...out.matchAll(/style="--i:(\d)"/g)].map(match => match[1])).toEqual(['0', '1', '2', '3', '4']);
    expect(read('taskCard.tsx')).toContain("'--i': Math.min(index, 5)");
    const css = read('task-card.css');
    expect(css).toContain('animation: kit-task-unfurl 280ms var(--ease-out) calc(var(--i, 0) * 35ms) both;');
    expect(css).toContain('@keyframes kit-task-unfurl { from { opacity: 0; transform: translateY(14px); }');
  });
  it('springs a tick onto "Done when" once it is met, and says so in words', () => {
    expect(out).not.toContain('kit-task-tick');
    const met = html(TaskCard, { id: 't', title: 'x', parts, met: true, metWord: 'done' });
    expect(met).toContain('<div class="kit-task-part" data-kind="done" data-met="" style="--i:2"><dt class="kit-task-chip"><span class="kit-task-tick" aria-hidden="true"><svg');
    expect(met).toContain('the sum shows<span class="kit-sr">done</span></dd>');
    expect(met.match(/kit-task-tick/g)).toHaveLength(1);
    expect(read('task-card.css')).toContain('.kit-task-tick { display: inline-flex; animation: kit-task-tick 420ms cubic-bezier(.34, 1.56, .64, 1) both; }');
  });
  it('keeps the answer area under the parts', () => {
    expect(out.endsWith('</dl><div class="kit-task-answer">answer</div></article>')).toBe(true);
  });
});

describe('StageFrame and FaceCard', () => {
  it('names the stage and keeps the loader inside the canvas space', () => {
    const out = html(StageFrame, { label: '3D desert stage', title: 'Oasis', status: 'Live', loading: true, loader: 'wait', footer: 'face' }, 'scene');
    expect(out).toBe('<section class="kit-stage" aria-label="3D desert stage" aria-busy="true"><header class="kit-stage-head"><p class="kit-stage-title">Oasis</p><span class="kit-stage-status">Live</span></header><div class="kit-stage-canvas">scene<div class="kit-stage-loading">wait</div></div><div class="kit-stage-foot">face</div></section>');
  });
  it('drops the busy flag and the loader once the scene is in', () => {
    const out = html(StageFrame, { label: 'Stage', title: 'Oasis' }, 'scene');
    expect(out).not.toContain('aria-busy'); expect(out).not.toContain('kit-stage-loading'); expect(out).not.toContain('kit-stage-foot');
  });
  it('lets the guide react, and reads the new line out from a live region that stays put', () => {
    expect(html(FaceCard, { face: 'pic', name: 'Beep', line: 'Nice one!', lineKey: 3, mood: 'right' })).toBe('<figure class="kit-face" data-mood="right"><span class="kit-face-pic" aria-hidden="true">pic</span><figcaption class="kit-face-words"><span class="kit-face-name">Beep</span><span class="kit-face-line" aria-live="polite"><span class="kit-face-say">Nice one!</span></span></figcaption></figure>');
  });
  it('renders a small hint and a tick/cross strip per step when passed (C2, Owner 20 Nov)', () => {
    const ticks = [{ state: 'right' as const, label: 'Step 1: right' }, { state: 'wrong' as const, label: 'Step 2: try again' }, { state: 'open' as const, label: 'Step 3: open' }];
    const out = html(FaceCard, { face: 'pic', name: 'Pong', line: 'Follow the sand', hint: 'Look at the loop', ticks, ticksLabel: 'Steps so far' });
    expect(out).toContain('<span class="kit-face-hint">Look at the loop</span>');
    expect(out).toContain('<ol class="kit-face-ticks" aria-label="Steps so far">');
    expect(out).toContain('<li class="kit-face-tick" data-state="right" aria-label="Step 1: right"><span aria-hidden="true">✓</span></li>');
    expect(out).toContain('<li class="kit-face-tick" data-state="wrong" aria-label="Step 2: try again"><span aria-hidden="true">✗</span></li>');
    expect(out).toContain('<li class="kit-face-tick" data-state="open" aria-label="Step 3: open"><span aria-hidden="true"></span></li>');
  });
  it('thinks on a wrong answer: a tilt, never a shake, and a look while the child types', () => {
    const css = read('stage.css');
    expect(css).toMatch(/\.kit-face\[data-mood=wrong\] \.kit-face-pic \{[^}]*kit-face-hmm 560ms/);
    expect(css).not.toMatch(/@keyframes [\w-]*shake|translateX/);
    expect(css).toMatch(/\.kit-face\[data-mood=look\] \.kit-face-pic \{[^}]*rotate\(-6deg\)/);
    expect(css).toMatch(/\.kit-face-say \{[^}]*kit-face-say var\(--duration-quick\)/);
  });
});

describe('OrbitalLoader and Skeleton', () => {
  it('is a status with three rings and words that always show', () => {
    const out = html(OrbitalLoader, { label: 'Opening your island', size: 64 });
    expect(out).toBe('<div class="kit-orbital" role="status" style="--kit-orbital-size:64px"><span class="kit-orbital-rings" aria-hidden="true"><span class="kit-orbital-ring"></span><span class="kit-orbital-ring"></span><span class="kit-orbital-ring"></span></span><span class="kit-orbital-label">Opening your island</span></div>');
  });
  it('holds as many bars as lines for text, one for a card, and is named once', () => {
    const text = html(Skeleton, { shape: 'text', lines: 4, label: 'Loading the task' });
    expect(text.match(/kit-skeleton-bar/g)).toHaveLength(4);
    expect(text).not.toContain('aria-label');
    expect(text.endsWith('<span class="kit-sr">Loading the task</span></div>')).toBe(true);
    expect(html(Skeleton, { shape: 'card', lines: 5, label: 'x' }).match(/kit-skeleton-bar/g)).toHaveLength(1);
  });
  it('shows the time waited in mono under the words, hidden from a screen reader (S3)', () => {
    const out = html(OrbitalLoader, { label: 'Preparing 3D Stage...', elapsed: formatElapsed(4) });
    expect(out).toContain('<span class="kit-orbital-label">Preparing 3D Stage...</span><span class="kit-orbital-time" aria-hidden="true">0:04</span></div>');
    expect(read('loaders.css')).toMatch(/\.kit-orbital-time \{[^}]*font-family: var\(--font-code\)[^}]*tabular-nums/);
  });
  it('writes the elapsed time as m:ss and never below zero', () => {
    expect(formatElapsed(0)).toBe('0:00'); expect(formatElapsed(9.8)).toBe('0:09'); expect(formatElapsed(75)).toBe('1:15'); expect(formatElapsed(-3)).toBe('0:00');
  });
});

describe('LessonSkeleton (P1-B)', () => {
  const out = html(LessonSkeleton, {
    label: 'Lesson workspace', titles: { trace: 'Code', task: 'Task', stage: 'Stage' },
    loading: { trace: 'Loading the code', task: 'Loading the task', stage: 'Loading the stage' },
  });
  it('is the real three-zone workspace, marked busy, with the loaded lesson\'s headings', () => {
    expect(out.startsWith('<div class="kit-lesson-skeleton" aria-busy="true">')).toBe(true);
    expect(out).toContain('aria-label="Lesson workspace"');
    for (const title of ['Code', 'Task', 'Stage']) expect(out).toContain(`>${title}<`);
  });
  it('fills each zone with bars shaped like what is coming, each named once', () => {
    expect(out).toContain('data-shape="code"'); expect(out).toContain('data-shape="text"'); expect(out).toContain('data-shape="stage"');
    for (const word of ['Loading the code', 'Loading the task', 'Loading the stage']) expect(out.split(word)).toHaveLength(2);
  });
  it('takes the stage loading scene in place of the stage bars', () => {
    const withStage = html(LessonSkeleton, { label: 'L', titles: { trace: 'a', task: 'b', stage: 'c' }, loading: { trace: 'x', task: 'y', stage: 'z' }, stage: 'scene here' });
    expect(withStage).toContain('scene here'); expect(withStage).not.toContain('data-shape="stage"');
  });
  it('a heading not known yet is a shimmer bar with the zone\'s loading words for a screen reader, never a guess; icons sit in the heads', () => {
    const open = html(LessonSkeleton, { label: 'L', titles: { trace: null, task: 'Task', stage: 'Stage' }, icons: { trace: 'ICON-A', task: 'ICON-B' }, loading: { trace: 'Loading the code', task: 'y', stage: 'z' } });
    expect(open).toMatch(/<h2 class="kit-zone-title" id="[^"]+-trace-title"><span class="kit-skeleton-bar" data-title="" aria-hidden="true"><\/span><span class="kit-sr">Loading the code<\/span><\/h2>/);
    expect(open).toContain('<span class="kit-zone-icon" aria-hidden="true">ICON-A</span>');
    expect(open).toContain('<span class="kit-zone-icon" aria-hidden="true">ICON-B</span>');
    expect(open.split('kit-zone-icon').length - 1).toBe(2);
  });
});

describe('StageLoading (P1-B)', () => {
  const props = { scene: 'boat picture', label: 'Preparing 3D Stage...', elapsed: '0:02', toy: 'pong', tips: ['tip one', 'tip two'], nextTip: 'Next tip' };
  const out = html(StageLoading, props);
  it('puts the loader in front of the island scene, the scene hidden from a screen reader, under a still grain', () => {
    expect(out).toMatch(/^<div class="kit-stage-load"><div class="kit-stage-load-scene" aria-hidden="true">boat picture<svg class="kit-stage-load-grain"/);
    expect(out).toContain('<div class="kit-stage-load-front"><div class="kit-orbital" role="status"');
    expect(out).toContain('<span class="kit-orbital-time" aria-hidden="true">0:02</span>');
    expect(out).not.toContain('blue ball');
  });
  it('holds the toy back until loading has taken 1200 ms', () => {
    expect(toyDelay).toBe(1200);
    expect(out).not.toContain('pong');
    expect(read('loaders.tsx')).toMatch(/setTimeout\(\(\) => setToyIn\(true\), toyDelay\)/);
    expect(read('loaders.tsx')).toContain('return () => clearTimeout(timer);');
  });
  it('carries the first tip with a Next tip button, shown only in calm', () => {
    expect(out).toContain('<p class="kit-stage-load-tip-text" aria-live="polite">tip one</p><button type="button" class="kit-stage-load-next">Next tip</button>');
    expect(read('loaders.css')).toMatch(/\.kit-stage-load-tip \{ display: none;/);
  });
  it('drops the Next tip button when there is only one tip', () => {
    expect(html(StageLoading, { ...props, tips: ['only'] })).not.toContain('kit-stage-load-next');
    expect(html(StageLoading, { scene: 's', label: 'l' })).not.toContain('kit-stage-load-tip');
  });
});

describe('SandBoatScene (P1-B)', () => {
  const out = html(SandBoatScene, { rider: '/pong.webp' });
  it('is a decoration: hidden from a screen reader and never focused', () => {
    expect(out).toMatch(/^<svg class="kit-sandboat" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">/);
  });
  it('carries the rider picture in the boat, under the hull line, and no stand-in shape', () => {
    expect(out).toContain('<image class="kit-sandboat-rider" href="/pong.webp"');
    expect(out.indexOf('kit-sandboat-rider')).toBeLessThan(out.indexOf('kit-sandboat-hull'));
    expect(html(SandBoatScene, {})).not.toContain('<image');
    expect(out).not.toMatch(/<circle(?![^>]*kit-sandboat-sun)/);
  });
  it('paints every part through a class, so all colour comes from the token sheet', () => {
    expect(out).not.toMatch(/(fill|stroke|stop-color)="(?!url\()/);
    const css = read('loaders.css');
    for (const part of ['sky-top', 'sky-low', 'sun', 'dune-far', 'dune-mid', 'dune-near', 'trail', 'hull', 'band', 'mast', 'sail', 'flag']) {
      expect(out).toContain(`kit-sandboat-${part}`); expect(css).toMatch(new RegExp(`\\.kit-sandboat-${part} \\{[^}]*var\\(--`));
    }
  });
  it('crosses the dunes in 9 s and rocks in 1.6 s, with a still place for calm', () => {
    const css = read('loaders.css');
    expect(css).toContain('animation: kit-sandboat-cross 9s linear infinite'); expect(css).toContain('animation: kit-sandboat-bob 1600ms');
    expect(css).toMatch(/\.kit-sandboat-cross \{ transform: translate\(120px, 276px\);/);
    expect(css).toContain('[data-calm=true] .kit-sandboat-cross');
  });
});

describe('sign-in pieces', () => {
  it('shows two doors as pressed buttons inside a named group', () => {
    const out = html(DoorChoice, { legend: 'Who is signing in?', current: 'student', onSelect: () => undefined, doors: [{ id: 'student', title: 'Student' }, { id: 'staff', title: 'Parent, teacher or admin', hint: 'Use your email' }] });
    expect(out).toBe('<fieldset class="kit-doors" data-look="tiles"><legend class="kit-doors-legend">Who is signing in?</legend><div class="kit-doors-row"><button type="button" class="kit-door" aria-pressed="true"><span class="kit-door-title">Student</span></button><button type="button" class="kit-door" aria-pressed="false"><span class="kit-door-title"><span class="kit-door-phrase">Parent,</span> <span class="kit-door-phrase">teacher</span> <span class="kit-door-phrase">or</span> <span class="kit-door-phrase">admin</span></span><span class="kit-door-hint">Use your email</span></button></div></fieldset>');
  });
  it('draws the sign-in pill row (gate S #17) with the same pressed buttons and named group', () => {
    const out = html(DoorChoice, { legend: 'Who is signing in?', current: 'staff', look: 'pills', onSelect: () => undefined, doors: [{ id: 'student', title: 'Student' }, { id: 'staff', title: 'Parent, teacher or admin' }] });
    expect(out).toContain('<fieldset class="kit-doors" data-look="pills"><legend class="kit-doors-legend">Who is signing in?</legend>');
    expect(out.match(/aria-pressed="true"/g)).toHaveLength(1); expect(out).toContain('aria-pressed="false"><span class="kit-door-title">Student</span>');
  });
  it('breaks a door title only at its spaces, so a Thai word like ผู้ดูแล never splits in the middle', () => {
    const out = html(DoorChoice, { legend: 'x', current: 'student', onSelect: () => undefined, doors: [{ id: 'adult', title: 'ผู้ปกครอง ครู หรือผู้ดูแล' }] });
    expect(out).toContain('<span class="kit-door-phrase">หรือผู้ดูแล</span>');
    expect(out).toContain('<span class="kit-door-phrase">ผู้ปกครอง</span> <span class="kit-door-phrase">ครู</span> ');
  });
  it('says under the doors what the open door asks for, and reads it out when it changes', () => {
    const out = html(DoorChoice, { legend: 'x', current: 'student', onSelect: () => undefined, doors: [{ id: 'student', title: 'Student' }], note: 'Type the username your teacher gave you' });
    expect(out).toContain('</div><p class="kit-doors-note" aria-live="polite">Type the username your teacher gave you</p></fieldset>');
  });
  it('ties the label, the box and its one note line together', () => {
    const out = html(SignInField, { id: 'user', label: 'Username', hint: 'Your teacher gave it to you', autoComplete: 'username' });
    expect(out).toBe('<div class="kit-field"><label class="kit-field-label" for="user">Username</label><div class="kit-field-box"><input id="user" class="kit-field-input" aria-describedby="user-note" autoComplete="username"/></div><p class="kit-field-note" id="user-note">Your teacher gave it to you</p></div>');
  });
  it('keeps the note line even when empty, so an error never moves the form', () => {
    expect(html(SignInField, { id: 'pw', label: 'Password' })).toContain('<p class="kit-field-note" id="pw-note"></p>');
  });
  it('drops the note line only for a box that never has a note of its own (gate S #1: the fold on short laptops)', () => {
    const out = html(SignInField, { id: 'user', label: 'Username', noNote: true, hint: 'ignored' });
    expect(out).not.toContain('kit-field-note'); expect(out).not.toContain('aria-describedby'); expect(out).not.toContain('noNote');
  });
  it('marks a wrong box and reads its error out at once, in place of the hint', () => {
    const out = html(SignInField, { id: 'pw', label: 'Password', type: 'password', error: 'That password is not right', hint: 'h' });
    expect(out).toContain('data-invalid=""');
    expect(out).toContain('aria-invalid="true" aria-describedby="pw-note"');
    expect(out).toContain('<p class="kit-field-note" id="pw-note" role="alert">That password is not right</p>');
    expect(out).not.toContain('>h<');
  });
  it('keeps one fixed name on the show-password button; the pressed state carries the change', () => {
    const off = html(ShowPasswordButton, { shown: false, label: 'Show password', icon: 'eye', onToggle: () => undefined });
    const on = html(ShowPasswordButton, { shown: true, label: 'Show password', icon: 'eye-off', onToggle: () => undefined });
    expect(off).toBe('<button type="button" class="kit-show" aria-label="Show password" aria-pressed="false"><span aria-hidden="true">eye</span></button>');
    expect(on).toContain('aria-label="Show password" aria-pressed="true"');
  });
  it('is a real switch with one fixed name; the pressed state says whether motion is paused', () => {
    const off = html(PauseMotionButton, { paused: false, label: 'Pause motion', onToggle: () => undefined });
    expect(off).toBe('<button type="button" class="kit-pause" aria-pressed="false"><span class="kit-pause-track" aria-hidden="true"><span class="kit-pause-thumb"></span></span><span>Pause motion</span></button>');
    expect(html(PauseMotionButton, { paused: true, label: 'Pause motion', onToggle: () => undefined })).toContain('aria-pressed="true"');
  });
  it('draws only the still picture while loading or calm, and the scene once it is live, under a 3.5-4.5% grain', () => {
    const still = html(IslandSceneFrame, { label: 'The boat sails to the island', state: 'still', scene: 'moving', still: 'picture' }, 'card');
    expect(still).toMatch(/^<div class="kit-scene" data-state="still"><div class="kit-scene-art" role="img" aria-label="The boat sails to the island"><div class="kit-scene-still">picture<\/div><svg class="kit-scene-grain" aria-hidden="true" focusable="false">.*<\/svg><\/div><div class="kit-scene-card">card<\/div><\/div>$/);
    expect(still).not.toContain('kit-scene-live');
    expect(still).toContain('baseFrequency="0.75"');
    const opacity = Number(read('sign-in.css').match(/\.kit-scene-grain \{[^}]*opacity: ([\d.]+)/)?.[1]);
    expect(opacity).toBeGreaterThanOrEqual(motionTokens.grain.min); expect(opacity).toBeLessThanOrEqual(motionTokens.grain.max);
    const live = html(IslandSceneFrame, { label: 'x', state: 'live', scene: 'moving', still: 'picture', controls: 'pause' });
    expect(live).toContain('<div class="kit-scene-live">moving</div>'); expect(live).toContain('<div class="kit-scene-controls">pause</div>');
  });
});

describe('motion helpers', () => {
  const fake = () => ({ to: vi.fn(), fromTo: vi.fn(), set: vi.fn(), killTweensOf: vi.fn() }) satisfies GsapLike;
  it('carries the plan timings', () => {
    expect(motionTokens.elastic).toMatchObject({ duration: 420, ease: 'cubic-bezier(.34, 1.56, .64, 1)' });
    expect(motionTokens.orbital).toMatchObject({ duration: 1400, stagger: 220 });
    expect(motionTokens.shimmer.duration).toBe(1500);
    expect(motionTokens.grain.min).toBeGreaterThanOrEqual(0.035); expect(motionTokens.grain.max).toBeLessThanOrEqual(0.045);
  });
  it('animates on the elastic curve and stops a running tween first', () => {
    const gsap = fake(); const el = {} as Element;
    createMotion(gsap, () => false).stepIn(el);
    expect(gsap.killTweensOf).toHaveBeenCalledWith(el);
    expect(gsap.fromTo.mock.calls[0][2]).toMatchObject({ scale: 1, duration: 0.42 });
  });
  it('moves nothing when calm: it only sets the end state', () => {
    const gsap = fake(); const el = {} as Element; const motion = createMotion(gsap, () => true);
    motion.stepIn(el); motion.lift(el); motion.hmm(el); motion.press(el);
    expect(gsap.fromTo).not.toHaveBeenCalled(); expect(gsap.set).toHaveBeenCalledTimes(4);
  });
  it('tilts on a wrong answer inside 600 ms and moves nothing sideways', () => {
    const gsap = fake(); const el = {} as Element;
    createMotion(gsap, () => false).hmm(el);
    const to = gsap.fromTo.mock.calls[0][2] as { duration: number; keyframes: { rotation: number[] }; x?: unknown };
    expect(to.duration).toBeLessThanOrEqual(0.6); expect(to.keyframes.rotation.at(-1)).toBe(0); expect(to.x).toBeUndefined();
  });
  it('presses down to .93 in 100 ms and releases through 1.06 in 450 ms', () => {
    const gsap = fake(); const el = {} as Element;
    createMotion(gsap, () => false).press(el);
    const frames = (gsap.fromTo.mock.calls[0][2] as { keyframes: { scale: number; duration: number }[] }).keyframes;
    expect(frames.map(f => f.scale)).toEqual([0.93, 1.06, 1]);
    expect(frames[0].duration).toBe(0.1); expect(frames[1].duration + frames[2].duration).toBeCloseTo(0.45);
  });
  it('reads calm from the device or from the app setting, and is calm with no window', () => {
    const win = (reduce: boolean, motion?: string) => ({ matchMedia: () => ({ matches: reduce }), document: { documentElement: { dataset: { motion } } } }) as unknown as Window;
    expect(prefersCalm(win(false))).toBe(false);
    expect(prefersCalm(win(true))).toBe(true);
    expect(prefersCalm(win(false, 'calm'))).toBe(true);
    expect(prefersCalm(undefined)).toBe(true);
  });
});

describe('the guide reaction (S2)', () => {
  it('holds a right or wrong reaction for 600 ms at most, then settles to idle', () => {
    vi.useFakeTimers();
    try {
      const moods: string[] = [];
      const reaction = createReaction(mood => moods.push(mood));
      expect(reactionHold).toBeLessThanOrEqual(600);
      reaction.react('wrong');
      vi.advanceTimersByTime(reactionHold - 1); expect(moods).toEqual(['wrong']);
      vi.advanceTimersByTime(1); expect(moods).toEqual(['wrong', 'idle']);
      reaction.react('right'); vi.advanceTimersByTime(reactionHold); expect(moods).toEqual(['wrong', 'idle', 'right', 'idle']);
    } finally { vi.useRealTimers(); }
  });
  it('keeps "look" until told otherwise, and lets a new reaction cut the last one short', () => {
    vi.useFakeTimers();
    try {
      const moods: string[] = [];
      const reaction = createReaction(mood => moods.push(mood));
      reaction.react('look'); vi.advanceTimersByTime(5000); expect(moods).toEqual(['look']);
      reaction.react('wrong'); vi.advanceTimersByTime(200); reaction.react('look'); vi.advanceTimersByTime(5000);
      expect(moods).toEqual(['look', 'wrong', 'look']);
      reaction.react('right'); reaction.stop(); vi.advanceTimersByTime(5000);
      expect(moods).toEqual(['look', 'wrong', 'look', 'right']);
    } finally { vi.useRealTimers(); }
  });
});

describe('the kit sheets', () => {
  const sheets = ['trace.css', 'task-card.css', 'stage.css', 'loaders.css', 'sign-in.css', 'kit-base.css'];
  const sources = ['trace.tsx', 'taskCard.tsx', 'stage.tsx', 'loaders.tsx', 'signIn.tsx'];
  it.each(sheets)('%s uses tokens only: no raw colour', name => {
    const css = read(name);
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i); expect(css).not.toMatch(/rgba?\(|hsla?\(/);
    if (name !== 'loaders.css') expect(css).not.toMatch(/gradient\(/);
  });
  it('lets only the shimmer use a gradient, mixed from tokens', () => {
    const gradients = read('loaders.css').match(/[a-z-]*gradient\([^;]*;/g) ?? [];
    expect(gradients).toHaveLength(1); expect(gradients[0]).toContain('var(--color-surface)');
  });
  it.each(sheets)('%s sets no text under 16 px and no line height under 1.5', name => {
    const css = read(name);
    for (const [, size] of css.matchAll(/font-size:\s*(\d+)px/g)) expect(Number(size)).toBeGreaterThanOrEqual(16);
    for (const [, size] of css.matchAll(/font-size:\s*var\((--[\w-]+)\)/g)) expect(['--type-body', '--type-h2']).toContain(size);
    for (const [, height] of css.matchAll(/line-height:\s*([\d.]+)\s*;/g)) expect(Number(height)).toBeGreaterThanOrEqual(1.5);
  });
  it.each(['sign-in.css'])('%s draws the full focus ring on every control and never removes it', name => {
    const css = read(name);
    for (const part of ['.kit-door', '.kit-field-input', '.kit-show', '.kit-pause']) expect(css).toContain(`${part}:focus-visible { outline: 3px solid var(--color-primary); outline-offset: var(--focus-offset); }`);
    expect(css).not.toMatch(/outline:\s*(none|0)/);
  });
  it('gives the Pause switch track a visible edge in both themes (WCAG 1.4.11 non-text contrast)', () => {
    // The track fill is within 1.2:1 of the surface in both themes, so its outline carries the 3:1 edge.
    expect(read('sign-in.css')).toMatch(/\.kit-pause-track \{[^}]*box-shadow: inset 0 0 0 1px var\(--color-input-border\)/);
  });
  it('makes every learner control at least 48 px', () => {
    const css = read('sign-in.css');
    expect(css).toMatch(/\.kit-field-input \{[^}]*min-height: 48px/); expect(css).toMatch(/\.kit-pause \{[^}]*min-height: 48px/);
    expect(css).toMatch(/\.kit-show \{[^}]*width: 48px/); expect(css).toMatch(/\.kit-door \{[^}]*min-height: 88px/);
    expect(read('trace.css')).toMatch(/\.kit-watch-row \{[^}]*min-height: 48px/);
    const loaders = read('loaders.css');
    expect(loaders).toMatch(/\.kit-stage-load-next \{[^}]*min-height: 48px/);
    expect(loaders).toContain('.kit-stage-load-next:focus-visible { outline: 3px solid var(--color-primary); outline-offset: var(--focus-offset); }');
  });
  it('keeps the stage loading grain inside the plan band', () => {
    const opacity = Number(read('loaders.css').match(/\.kit-stage-load-grain \{[^}]*opacity: ([\d.]+)/)?.[1]);
    expect(opacity).toBeGreaterThanOrEqual(motionTokens.grain.min); expect(opacity).toBeLessThanOrEqual(motionTokens.grain.max);
  });
  it.each([
    ['loaders.css', ['.kit-orbital-ring', '.kit-skeleton-bar::after', '.kit-stage-load-toy', '.kit-stage-load-tip', '.kit-sandboat-cross', '.kit-sandboat-bob']],
    ['stage.css', ['.kit-face[data-mood=right]', '.kit-face[data-mood=wrong]', '.kit-face[data-mood=look]', '.kit-face-say']],
    ['trace.css', ['.kit-watch-row[data-changed]', '.kit-code-line[data-now]::after', '.kit-code-line[data-now] .kit-code-no::before']],
    ['task-card.css', ['.kit-task-part', '.kit-task-tick']],
    ['sign-in.css', ['.kit-door', '.kit-scene-live', '.kit-scene-grain', '.kit-doors-note', '.kit-field-note', '.kit-pause-thumb']],
  ] as const)('%s stops its moving parts by device and by app setting', (name, parts) => {
    const css = read(name);
    const calm = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(calm.length).toBeLessThan(css.length);
    for (const part of parts) { expect(calm).toContain(part); expect(css).toContain(`:root[data-motion=calm] ${part}`); }
  });
  it('keeps the plan timings in the sheets', () => {
    const loaders = read('loaders.css');
    expect(loaders).toContain('animation: kit-orbital 1400ms'); expect(loaders).toContain('animation-delay: 220ms'); expect(loaders).toContain('animation-delay: 440ms');
    // Shimmer: one 1500 ms cycle, the plan's time (Relief 14 Nov P1 #6 measured 1900); the light crosses, then rests.
    expect(loaders).toContain('kit-shimmer 1500ms'); expect(loaders).not.toMatch(/kit-shimmer (?!1500ms)\d+ms/); expect(loaders).toContain('linear-gradient(105deg');
    const sweepEnd = Number(loaders.match(/@keyframes kit-shimmer \{[^@]*?([\d.]+)%, 100% \{ transform: translateX\(100%\)/)?.[1]);
    expect(sweepEnd).toBeGreaterThan(50); expect(sweepEnd).toBeLessThan(100);
    expect(read('stage.css')).toContain('420ms cubic-bezier(.34, 1.56, .64, 1)');
  });
  it('sets code in JetBrains Mono through its token', () => {
    const codeRule = read('trace.css').split('\n').find(line => line.startsWith('.kit-code-text {')) ?? '';
    expect(codeRule).toContain(['var(--font', 'code)'].join('-'));
  });
  it.each(sources)('%s holds no copy of its own: every word is a prop', name => {
    expect(read(name).replace(/\/\/.*|\/\*\*[\s\S]*?\*\//g, '')).not.toMatch(/>[^<>{}\n]*[A-Za-z฀-๿]{3,}[^<>{}\n]*</);
  });
  it.each([...sources, 'motion.ts'])('%s never imports from the design reference library', name => {
    expect(read(name)).not.toMatch(/design-library|reference\//);
  });
});

describe('FocusToggle, ZoomViewer and LessonWorkspace focused (C2)', () => {
  it('FocusToggle is a labelled 48 px button with aria-pressed', () => {
    const off = html(FocusToggle, { focused: false, onToggle: () => undefined, focusLabel: 'Focus', showGameLabel: 'Show game', focusIcon: 'f-icon', showGameIcon: 's-icon' });
    expect(off).toBe('<button type="button" class="kit-focus-btn" aria-pressed="false"><span class="kit-focus-icon" aria-hidden="true">f-icon</span><span class="kit-focus-label">Focus</span></button>');
    const on = html(FocusToggle, { focused: true, onToggle: () => undefined, focusLabel: 'Focus', showGameLabel: 'Show game', focusIcon: 'f-icon', showGameIcon: 's-icon' });
    expect(on).toContain('aria-pressed="true"');
    expect(on).toContain('s-icon');
    expect(on).toContain('Show game');
  });
  it('ZoomViewer wraps content with a zoom trigger button and a badge', () => {
    const out = html(ZoomViewer, { zoomLabel: 'Zoom', closeLabel: 'Close', zoomIcon: 'z-icon' }, 'picture');
    expect(out).toContain('<div class="kit-zoom-wrap">');
    expect(out).toContain('<button type="button" class="kit-zoom-trigger" aria-label="Zoom">');
    expect(out).toContain('picture');
    expect(out).toContain('<span class="kit-zoom-badge" aria-hidden="true">z-icon<span>Zoom</span></span>');
  });
  it('ZoomViewer trigger="button" keeps focusable content outside the button (no nested focus)', () => {
    const out = html(ZoomViewer, { zoomLabel: 'Zoom', closeLabel: 'Close', zoomIcon: 'z-icon', trigger: 'button' }, createElement('figure', { tabIndex: 0 }, 'code'));
    expect(out).toBe('<div class="kit-zoom-wrap" data-trigger="button"><figure tabindex="0">code</figure><button type="button" class="kit-zoom-open"><span class="kit-zoom-open-icon" aria-hidden="true">z-icon</span><span>Zoom</span></button></div>');
    expect(out).not.toContain('kit-zoom-trigger');
  });
  it('ZoomViewer keeps Tab and Shift+Tab inside the open dialog', () => {
    const close = { focus: vi.fn(), closest: () => null, getClientRects: () => [1] };
    const dialog = { ownerDocument: { activeElement: close }, querySelectorAll: () => [close], contains: (el: unknown) => el === close, focus: vi.fn() };
    const tab = { key: 'Tab', shiftKey: false, preventDefault: vi.fn() };
    containZoomTab(tab, dialog as never);
    expect(tab.preventDefault).toHaveBeenCalledOnce(); expect(close.focus).toHaveBeenCalledOnce();
    const outside = { key: 'Tab', shiftKey: true, preventDefault: vi.fn() };
    dialog.ownerDocument.activeElement = {} as never;
    containZoomTab(outside, dialog as never);
    expect(outside.preventDefault).toHaveBeenCalledOnce(); expect(close.focus).toHaveBeenCalledTimes(2);
  });
  it('LessonWorkspace focused hides the stage zone and marks data-focused', () => {
    const normal = html(LessonWorkspace, { label: 'WS', trace: 'TR', task: 'TK', stage: 'ST' });
    expect(normal).toContain('data-zone="stage">ST</div>');
    expect(normal).not.toContain('data-focused');
    const focused = html(LessonWorkspace, { label: 'WS', trace: 'TR', task: 'TK', stage: 'ST', focused: true });
    expect(focused).toContain('data-focused=""');
    expect(focused).not.toContain('data-zone="stage"');
    expect(focused).toContain('data-zone="task">TK</div>');
  });
  it('GameZone holds a scene (landscape + board slot) and a bottom dock (C3)', () => {
    const out = html(GameZone, { label: 'Game area', dock: make('div', { className: 'my-dock' }, 'buttons') }, 'board');
    expect(out).toContain('class="kit-gamezone"');
    expect(out).toContain('role="region" aria-label="Game area"');
    expect(out).toContain('data-world="desert"');
    expect(out).toContain('class="kit-gamezone-scene"');
    expect(out).toContain('class="kit-gamezone-board-slot">board</div>');
    expect(out).toContain('class="kit-gamezone-dock"><div class="my-dock">buttons</div></div>');
    expect(out).not.toContain('kit-gamezone-overlay');
  });
  it('GameZone overlay sits inside the scene and leaves the dock as it was (C3)', () => {
    const dock = make('div', { className: 'my-dock' }, 'buttons');
    const plain = html(GameZone, { label: 'Game area', dock }, 'board');
    const won = html(GameZone, { label: 'Game area', dock, overlay: 'Stage clear' }, 'board');
    expect(won).toContain('class="kit-gamezone-board-slot">board</div><div class="kit-gamezone-overlay">Stage clear</div></div><div class="kit-gamezone-dock">');
    const dockOf = (s: string) => s.slice(s.indexOf('class="kit-gamezone-dock"'));
    expect(dockOf(won)).toBe(dockOf(plain));
  });
  it('GameZone scene height follows the viewport, not the board, and parallax stops in calm motion (C3)', () => {
    const css = readFileSync(new URL('./gameZone.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.kit-gamezone-scene \{[^}]*height:clamp\(270px, calc\(100svh - 390px\), 560px\)/);
    expect(css).toMatch(/:root\[data-motion=calm\] \.kit-gamezone-bg \[data-depth\] \{ transform:none!important; \}/);
    expect(css).toMatch(/prefers-reduced-motion:reduce\) \{ \.kit-gamezone-bg \[data-depth\] \{ transform:none!important; \}/);
  });
  it('on phones the overlay is a compact bottom strip with a light shade, so the hero stays visible (Owner 21 Nov)', () => {
    const css = readFileSync(new URL('./gameZone.css', import.meta.url), 'utf8');
    expect(css).toMatch(/@media\(max-width:640px\) \{ \.kit-gamezone-overlay \{ place-items:end stretch;[^}]*color-mix\(in oklab, var\(--ink\) 12%, transparent\)/);
  });
});
