import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { EditorSelection, EditorState } from '@codemirror/state';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { replayLine, setReplayLine } from './components/CodeEditor.tsx';
import { playgroundCopy } from './copy.ts';
import { LessonPlayground } from './LessonPlayground.tsx';
import { lessons } from './lessons.ts';
import { luauValue, nextStep, prefersReducedMotion, REPLAY_STEP_MS, replayNote, shownMetrics, shownScene, startReplay, stepCaption, stepScenes, type Replay } from './lib/replay.ts';
import type { Change, SceneState } from './types.ts';

// Lesson idea 4, "watch it build" (Owner 5 Oct 06:07): after a run the world takes the run's changes one at a time.
const initial: SceneState = {
  Platform: { Transparency: .68, CanCollide: false, Color: '#a7df70' },
  Platform2: { Transparency: .68, CanCollide: false, Color: '#a7df70' },
  Gate: { Transparency: 0, CanCollide: true, Color: '#edb76f' },
};
const changes: Change[] = [
  { object: 'Platform', property: 'Transparency', value: 0, line: 2 },
  { object: 'Platform', property: 'CanCollide', value: true, line: 4 },
  { object: 'Gate', property: 'Color', value: '#ff7800' },
  { object: 'Platform', property: 'Transparency', value: .25, line: 2 },
];
const final: SceneState = { ...initial, Platform: { Transparency: .25, CanCollide: true, Color: '#a7df70' }, Gate: { ...initial.Gate, Color: '#ff7800' } };
/** Every step a replay shows, from its start until it ends. */
const steps = (replay: Replay) => { const seen: number[] = []; for (let at = replay; at; at = nextStep(at)) seen.push(at.step); return seen; };

describe('the step model: the scene after each change, from the lesson’s own scene', () => {
  it('applies the changes in order, one more each step, and leaves the lesson’s scene as it was', () => {
    const before = structuredClone(initial);
    const scenes = stepScenes(initial, changes);
    expect(scenes.map(scene => [scene.Platform.Transparency, scene.Platform.CanCollide, scene.Gate.Color])).toEqual([
      [0, false, '#edb76f'], [0, true, '#edb76f'], [0, true, '#ff7800'], [.25, true, '#ff7800'],
    ]);
    expect(scenes[3]).toEqual(final);
    expect(initial).toEqual(before);
    // A part no change touched is the lesson's own, unchanged.
    expect(scenes.every(scene => scene.Platform2 === initial.Platform2)).toBe(true);
    expect(stepScenes(initial, [])).toEqual([]);
  });
  it('the world shows the step on screen, and the run’s own final scene on the last step and after it', () => {
    const scenes = stepScenes(initial, changes);
    expect([1, 2, 3].map(step => shownScene(final, scenes, { step, total: 4 }))).toEqual(scenes.slice(0, 3));
    // Exactly execution.result.scene, the same object: on the last step, after the replay, and when there was none.
    for (const replay of [{ step: 4, total: 4 }, null]) expect(shownScene(final, scenes, replay)).toBe(final);
    const other = { ...final, Gate: { ...final.Gate, CanCollide: false } };
    expect(shownScene(other, scenes, { step: 4, total: 4 })).toBe(other);
    expect(shownScene(final, [], { step: 1, total: 4 })).toBe(final);
  });
  it('the avatar’s simulation waits for the end of the replay, so the parts that cause it are built first', () => {
    const metrics = { x: 0, health: 0 };
    // During every step (the last one too) the avatar stays at its start; Skip, a cancel or the end hands over the run's own.
    for (const step of [1, 2, 3, 4]) expect(shownMetrics(metrics, { step, total: 4 })).toBeUndefined();
    expect(shownMetrics(metrics, null)).toBe(metrics);
    expect(shownMetrics(undefined, null)).toBeUndefined();
  });
});

describe('when a replay runs, and when it does not', () => {
  it('a run with changes is shown step by step, numbered 1 to N, about 400 ms each', () => {
    expect(REPLAY_STEP_MS).toBe(400);
    expect(startReplay(4, false)).toEqual({ step: 1, total: 4 });
    expect(steps(startReplay(4, false))).toEqual([1, 2, 3, 4]);
    expect(steps(startReplay(1, false))).toEqual([1]);
  });
  it('reduced motion, or a run with no changes: the final scene at once, with no steps', () => {
    expect(startReplay(4, true)).toBeNull();
    expect(startReplay(0, false)).toBeNull();
    expect(startReplay(0, true)).toBeNull();
  });
  it('the last step ends the replay; Skip and a cancel end it at once, on the final scene', () => {
    expect(nextStep({ step: 3, total: 4 })).toEqual({ step: 4, total: 4 });
    expect(nextStep({ step: 4, total: 4 })).toBeNull();
    expect(nextStep(null)).toBeNull();
    // A cancel (new Run, edit, Stop, Reset) or Skip sets the replay to null: whatever the step, the world is the final scene.
    const scenes = stepScenes(initial, changes);
    expect(shownScene(final, scenes, null)).toBe(final);
  });
  afterEach(() => { vi.unstubAllGlobals(); });
  it('reads the learner’s reduced-motion setting, and plays when the browser cannot say', () => {
    const query = vi.fn((matches: boolean) => ({ matches }));
    vi.stubGlobal('matchMedia', (media: string) => query(media === '(prefers-reduced-motion: reduce)'));
    expect(prefersReducedMotion()).toBe(true);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    expect(prefersReducedMotion()).toBe(false);
    vi.stubGlobal('matchMedia', () => { throw new Error('no media queries here'); });
    expect(prefersReducedMotion()).toBe(false);
    vi.stubGlobal('matchMedia', undefined);
    expect(prefersReducedMotion()).toBe(false);
  });
});

describe('the caption and the two announcements, in English and Thai', () => {
  it('numbers each step and writes its change as Luau', () => {
    expect(stepCaption('en', { step: 1, total: 4 }, changes[0])).toBe('Step 1 of 4: Platform.Transparency = 0');
    expect(stepCaption('th', { step: 2, total: 4 }, changes[1])).toBe('ขั้นที่ 2 จาก 4: Platform.CanCollide = true');
    expect(stepCaption('en', { step: 3, total: 4 }, changes[2])).toBe('Step 3 of 4: Gate.Color = Color3.fromRGB(255, 120, 0)');
    expect(stepCaption('en', { step: 4, total: 4 }, changes[3])).toBe('Step 4 of 4: Platform.Transparency = 0.25');
    expect(luauValue('Color', 'not a colour')).toBe('not a colour');
  });
  it('one announcement when it starts and one when it ends, with the count (and one change said as one)', () => {
    expect([replayNote('en', 'replayStart', 4), replayNote('en', 'replayDone', 4)]).toEqual(['Watching 4 changes, one at a time.', 'Done: all 4 changes are in the world.']);
    expect([replayNote('en', 'replayStart', 1), replayNote('en', 'replayDone', 1)]).toEqual(['Watching 1 change.', 'Done: the change is in the world.']);
    expect([replayNote('th', 'replayStart', 4), replayNote('th', 'replayDone', 4)]).toEqual(['กำลังแสดงการเปลี่ยนแปลงทีละขั้น ทั้งหมด 4 ขั้น', 'แสดงครบทั้ง 4 ขั้นแล้ว']);
    expect([replayNote('th', 'replayStart', 1), replayNote('th', 'replayDone', 1)]).toEqual(['กำลังแสดงการเปลี่ยนแปลง 1 ขั้น', 'แสดงการเปลี่ยนแปลงครบแล้ว']);
    // Skip's name begins with the word it shows (label in name).
    for (const locale of ['en', 'th'] as const) expect(playgroundCopy[locale].skipLabel.startsWith(playgroundCopy[locale].skip)).toBe(true);
  });
});

describe('the code line of the step, highlighted in the editor (read only)', () => {
  const doc = 'local bridge = workspace.Bridge\nbridge.Platform.Transparency = 0\nprint("done")';
  const marked = (state: EditorState) => { const lines: number[] = []; state.field(replayLine).between(0, state.doc.length, from => { lines.push(state.doc.lineAt(from).number); }); return lines; };
  const start = () => EditorState.create({ doc, selection: EditorSelection.cursor(5), extensions: [replayLine] });
  it('marks the one line, and moves neither the text, the cursor nor the scroll', () => {
    const transaction = start().update({ effects: setReplayLine.of(2) });
    expect(marked(transaction.state)).toEqual([2]);
    expect([transaction.docChanged, transaction.selection, transaction.scrollIntoView]).toEqual([false, undefined, false]);
    expect(transaction.state.selection.main.head).toBe(5);
    expect(marked(transaction.state.update({ effects: setReplayLine.of(3) }).state)).toEqual([3]);
  });
  it('a step without a line, or a line the code does not have, marks nothing', () => {
    const marked2 = start().update({ effects: setReplayLine.of(2) }).state;
    for (const line of [null, 0, 4, 1.5, -1]) expect(marked(marked2.update({ effects: setReplayLine.of(line) }).state), String(line)).toEqual([]);
  });
  it('an edit clears it', () => {
    const marked2 = start().update({ effects: setReplayLine.of(2) }).state;
    expect(marked(marked2.update({ changes: { from: 0, insert: '-- hi\n' } }).state)).toEqual([]);
    expect(marked(marked2.update({ selection: EditorSelection.cursor(1) }).state)).toEqual([2]);
  });
});

describe('the wiring (by source: the replay plays in a browser; Relief’s deck shows it)', () => {
  const playground = readFileSync(new URL('./LessonPlayground.tsx', import.meta.url), 'utf8');
  const editor = readFileSync(new URL('./components/CodeEditor.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./playground.css', import.meta.url), 'utf8');
  it('a run starts it from what it returned; the callbacks, the saving and the checks keep their order', () => {
    expect(playground).toContain("setExecution(outcome);const steps=startReplay(outcome.result.changes.length,prefersReducedMotion());setReplay(steps);if(steps)setReplayStatus(replayNote(locale,'replayStart',steps.total));setBusy(false);const evidence=");
    expect(playground).toContain('setSaving(true);try{await onRun?.(evidence);if(outcome.passed)await onComplete?.(evidence);}');
    expect(playground).toContain('{checked?.checks[index]?.passed?\'✓ \':\'\'}');
  });
  it('the ticks and the checks status wait until the replay ends (the Owner, 5 Oct 11:44); Skip or the last step shows them', () => {
    expect(playground).toContain('const checked=replay?null:execution;');
    // The line itself stays mounted, empty until the verdict (Relief's 15:15 P3 2; adapt.test.ts runs a replay).
    expect(playground).toContain('<p role="status">{checked&&(checked.passed?t.passed:adaptMet&&edited?t.adaptChecks:t.failed)}</p>');
    expect(playground).not.toContain('{execution?.checks[index]');
    expect(playground).not.toContain('{execution&&<p role="status">');
    // Saving and completion are not held: they still follow the run itself.
    expect(playground).toContain('setSaving(true);try{await onRun?.(evidence);if(outcome.passed)await onComplete?.(evidence);}');
  });
  it('a new Run, an edit, Stop and Reset (an edit) cancel it', () => {
    expect(playground).toContain("const cancelReplay=()=>{setReplay(null);setReplayStatus('');};");
    expect(playground).toContain("setBusy(true);setError('');cancelReplay();onProgress");
    expect(playground).toContain('setBusy(false);setExecution(null);cancelReplay();setError(\'\');setCode(value);');
    expect(playground).toContain('setBusy(false);cancelReplay();};');
    expect(playground).toContain('change(lesson.starter);');
    expect(playground.match(/cancelReplay\(\)/g)).toHaveLength(3);
  });
  it('steps every 400 ms, the timer cleared when the step changes, the replay ends or the player closes', () => {
    expect(playground).toContain('useEffect(()=>{if(!replay)return;const timer=setTimeout(()=>{const next=nextStep(replay);if(next)setReplay(next);else finishReplay(replay.total);},REPLAY_STEP_MS);return()=>clearTimeout(timer);},[replay]);');
  });
  it('the world, the inspector and the editor follow the step', () => {
    expect(playground).toContain('const state=shownScene(execution?.result.scene || lesson.initial,scenes,replay);');
    expect(playground).toContain('const scenes=useMemo(()=>execution?stepScenes(lesson.initial,execution.result.changes):[],[execution,lesson.initial]);');
    // Both worlds (3D and Lite's flat one) take the same props.
    expect(playground).toContain('const worldProps={state,selected,');
    expect(playground).toContain(',metrics:shownMetrics(execution?.result.metrics,replay),');
    expect(playground).toContain('<WorldFlat {...worldProps}>');
    expect(playground).toContain('<World {...worldProps} ');
    expect(playground.match(/metrics[=:]/g)).toHaveLength(1);
    expect(playground).toContain('{(Object.keys(state) as PartId[]).map(');
    expect(playground).toContain('Object.entries(state[selected])');
    expect(playground).toContain('highlightLine={replayChange?.line??null}');
    expect(editor).toContain('useEffect(() => { editor.current?.dispatch({ effects: setReplayLine.of(highlightLine) }); }, [highlightLine]);');
    expect(editor).toContain('theme, replayLine,');
  });
  it('the caption is not read out step by step; Skip is a labelled button; one polite status says start and end', () => {
    expect(playground).toContain('<div className="luau-replay"><div><p key={replay.step} aria-live="off">{stepCaption(locale,replay,replayChange)}{replayChange.line?<span className="luau-replay-line"> · {lineNote(locale,replayChange.line)}</span>:null}</p><button ref={skipButton} type="button" aria-label={t.skipLabel} onClick={()=>finishReplay(replay.total)}>{t.skip}</button></div></div>');
    expect(playground).toContain('<p className="luau-replay-status" role="status">{replayStatus}</p>');
    // Skip with the focus hands it to the inspector's chosen part before the button goes (the fold's button when folded).
    expect(playground).toContain('if(skipButton.current&&skipButton.current===document.activeElement)(explorer.current?.querySelector<HTMLButtonElement>(\'button[aria-pressed="true"]:not([hidden] *)\')??explorer.current?.querySelector<HTMLButtonElement>(\'.luau-scene-toggle\'))?.focus();');
    expect(playground.match(/aria-live=/g)).toHaveLength(1);
  });
  it('the caption lies over the world in a box of no height (no layout shift); its fade only without reduced motion', () => {
    expect(css).toContain('.luau-replay{position:relative;height:0;z-index:2}.luau-replay>div{position:absolute;top:8px;left:8px;right:8px;');
    expect(css).toContain('@media(prefers-reduced-motion:no-preference){.luau-replay p{animation:luau-step .2s ease-out}}');
    expect(css).toContain('.luau-replay-status{position:absolute;width:1px;height:1px;');
  });
  it('a player that has not run shows no caption, no highlight and an empty status', () => {
    for (const locale of ['en', 'th'] as const) {
      const html = renderToStaticMarkup(createElement(LessonPlayground, { lesson: lessons[0], locale }));
      expect(html).not.toContain('luau-replay"');
      expect(html).toContain('<p class="luau-replay-status" role="status"></p>');
    }
  });
});
