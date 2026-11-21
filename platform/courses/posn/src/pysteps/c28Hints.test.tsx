import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PyStepsPlayer } from '../PyStepsPlayer';
import { hkicoPy1L1 } from './hkico-py1-l1';
import { hkicoSc1L1 } from './hkico-sc1-l1';

describe('C2.8 (Owner 21 Nov 15:27, 16:55): Python hint tabs under Pong card in stage column', () => {
  it('PyStepsPlayer passes rail to CodeTask on Python lessons, null on block lessons', () => {
    const src = readFileSync(new URL('../PyStepsPlayer.tsx', import.meta.url), 'utf8');
    expect(src).toContain('rail={!blocks ? rail : null}');
    expect(src).toContain('{!blocks && isCode && <div className="pc-rail lf-stage-hints" ref={setRail}/>}');
    expect(src).toContain('{!blocks && !isCode && nonCodeTools.length > 0 && (');
  });

  it('CodeTask starts tabs closed when flow is true, and toggles on repeated click', () => {
    const src = readFileSync(new URL('../pycode/CodeTask.tsx', import.meta.url), 'utf8');
    expect(src).toContain('railPick = railTab && railTools.some(tool => tool.key === railTab) ? railTab : (props.flow ? null : railTools[0]?.key ?? null)');
    expect(src).toContain('if (!key || (props.flow && key === railTab)) { setRailShut(true); setRailTab(null); return; }');
  });

  it('lessonFlow.css styles .lf-stage-hints with tokens, no raw colours, max-height and internal scroll', () => {
    const css = readFileSync(new URL('./lessonFlow.css', import.meta.url), 'utf8');
    expect(css).toContain('.lf-stage-hints');
    expect(css).toContain('max-height: min(260px, 32dvh); overflow-y: auto; overscroll-behavior: contain;');
    const block = css.substring(css.indexOf('.lf-stage-hints'));
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(block).not.toMatch(/\brgba?\(/);
  });

  it('renders hint tabs in the stage column under Pong on HKICO Python earlier steps (Predict/Learn)', () => {
    // HKICO Python step 1 (Predict)
    const htmlEn = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: hkicoPy1L1, locale: 'en' }));
    expect(htmlEn).toContain('lf-stage-hints');
    expect(htmlEn).toContain('id="py-hkico-py1-l1-step-hints-tab-hint1"');
    // Middle column task area does not have the duplicate details accordion
    expect(htmlEn).not.toContain('class="py-step-hint"');

    // HKICO Python step 1 Thai
    const htmlTh = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: hkicoPy1L1, locale: 'th' }));
    expect(htmlTh).toContain('lf-stage-hints');
    expect(htmlTh).toContain('คำใบ้ 1');
  });

  it('renders hint slot under Pong on HKICO Python code steps (Fix)', () => {
    // Resume on Fix step (step 5 of hkico-py1-l1)
    const prevSteps = ['predict', 'groups', 'order', 'negative'];
    const draft = JSON.stringify({
      v: 2, at: 'fix',
      answers: Object.fromEntries(prevSteps.map(id => [id, { answer: 'a', correct: true, awarded: 2 }])),
      seen: [], code: {}, wrong: {}, last: {},
    });
    const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: hkicoPy1L1, locale: 'en', initialCode: draft }));
    expect(html).toContain('class="pc-rail lf-stage-hints"');
  });

  it('preserves Scratch block hints on the left as requested ("Scratch and Blockly is good enough where they are")', () => {
    // HKICO Scratch step 1 (Predict)
    const html = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: hkicoSc1L1, locale: 'en' }));
    // Scratch does not have lf-stage-hints
    expect(html).not.toContain('lf-stage-hints');
  });
});
