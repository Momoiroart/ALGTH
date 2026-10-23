// The lesson shell in motion (student-side motion plan §3, lesson shell 1): the states the CSS animates, and the guards.
import { readFileSync } from 'node:fs';
import { createElement, createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { posn2564q1 } from '../lessons/theory2564.ts';
import { copyFor } from './shared.ts';
import { PredictCard } from './PredictCard.tsx';
import { StepBar } from './StepBar.tsx';
import { ToolsBar } from './ToolsTray.tsx';
import { WunHelper } from './WunHelper.tsx';

const t = copyFor('en', posn2564q1);

describe('the lesson shell motion kit', () => {
  it('the step line fills with the steps done', () => {
    const html = renderToStaticMarkup(createElement(StepBar, { t, done: [true, true, false, false, false], fixNotNeeded: false }));
    expect(html).toContain('style="--trace-fill:0.4"');
  });
  it('the pill sits under the open tab, and is gone when no tab is open', () => {
    const tools = (['result', 'hints', 'scratch'] as const).map(key => ({ key, label: key, content: null }));
    const bar = (open: 'hints' | null) => renderToStaticMarkup(createElement(ToolsBar, { id: 'q', title: 'Tools', open, onOpen: () => undefined, tools }));
    expect(bar('hints')).toMatch(/role="tablist"[^>]*data-pill="true" style="--tabs:3;--at:1"/);
    expect(bar(null)).not.toContain('data-pill');
  });
  it('the wax seal shows once the guess is locked (still on a reload); none before, none without a guess', () => {
    const card = (locked: boolean, prediction: 'pass' | null, compact = false) => renderToStaticMarkup(createElement(PredictCard, {
      t, question: 'Q', prediction, locked, compact, firstRef: createRef<HTMLButtonElement>(), onPredict: () => undefined,
    }));
    for (const compact of [false, true]) {
      const locked = card(true, 'pass', compact);
      // In the legend's own line, so the card never reflows when it lands (Relief 14:37 P2 3).
      expect(locked, String(compact)).toMatch(/<legend>[^<]*<span class="trace-seal" aria-hidden="true">/);
      expect(locked).not.toContain('data-stamped');
    }
    expect(card(false, 'pass')).not.toContain('trace-seal');
    expect(card(true, null)).not.toContain('trace-seal');
  });
  it('Wun helps from the header: decorative, one copy per layout, leaning only for Hints the child opened, glowing only after a saved pass', () => {
    const html = renderToStaticMarkup(createElement(StepBar, { t, done: [true, false, false, false, false], fixNotNeeded: false, helper: createElement(WunHelper, { step: 1, mood: 'lean' }) }));
    expect(html.match(/<span class="trace-wun" data-mood="lean" aria-hidden="true">/g)).toHaveLength(2);
    expect(html).toContain('data-friend="wun" data-pose="look"');
    const page = readFileSync(new URL('../TracePlayground.tsx', import.meta.url), 'utf8');
    // The pose rule itself is traceFriendState (friendStates.test.ts): glow first, then Hints open leans.
    expect(page).toContain("mood={traceFriendState({ glow: wunGlow, hintsOpen: tool === 'hints' && (!phone || sheetOpen),");
    expect(page).toContain("if (handInFeedback?.cue !== 'pass') return; setWunGlow(true);");
    const css = readFileSync(new URL('../trace.css', import.meta.url), 'utf8');
    expect(css).toContain('.trace-player[data-phone][data-entry] .trace-wun{display:none}');
  });
  it('the CSS moves only with motion allowed, transform and opacity only, 320 ms at most; Lite gets end states', () => {
    const css = readFileSync(new URL('../trace.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const block = css.slice(css.indexOf('/* The lesson shell in motion'));
    expect(block.length).toBeGreaterThan(500);
    const motion = block.slice(block.indexOf('@media (prefers-reduced-motion:no-preference){'));
    // Nothing animates outside the motion block: calm and reduced motion end every animation at once (app.css), Lite too.
    const rest = block.replace(motion, '');
    expect(rest).not.toMatch(/animation:|transition:/);
    expect(readFileSync(new URL('../../../../apps/web/src/app.css', import.meta.url), 'utf8')).toMatch(/html\[data-motion="calm"\] \*,[\s\S]*?animation-duration: 0\.01ms !important;/);
    for (const rule of motion.split('\n').filter(line => /animation:|transition:/.test(line))) expect(rule).toContain('html:not([data-motion=calm]):not([data-lite])');
    for (const time of motion.matchAll(/(?:animation|transition):[^;}]*?\s(\d*\.\d+|\d+)s\b/g)) expect(Number(time[1]), time[0]).toBeLessThanOrEqual(0.32);
    for (const frames of block.matchAll(/@keyframes [\w-]+\{(.*)\}/g)) expect(frames[1]).not.toMatch(/\b(?:width|height|top|left|margin|padding)\s*:/);
  });
});
