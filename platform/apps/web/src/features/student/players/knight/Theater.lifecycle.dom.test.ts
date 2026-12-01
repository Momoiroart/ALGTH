// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { player } from '../grid';
import { worksheetLessons } from './tasks-worksheets';

const cases = (['ck-l9','ck-l10','ck-l11','ck-l12'] as const).flatMap(slug => (['th','en'] as const).map(locale => ({slug,locale})));
it.each(cases)('$slug $locale executes wrong, retries, then retains the reduced-motion result', async ({slug,locale}) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', vi.fn(() => ({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()})));
  const host=document.createElement('div'); document.body.append(host); const root=createRoot(host);
  const onProgress=vi.fn(), onRun=vi.fn(async()=>{}), onComplete=vi.fn(async()=>{});
  const click=async(selector:string)=> { const button=host.querySelector<HTMLButtonElement>(selector); expect(button,selector).not.toBeNull(); await act(async()=>button!.click()); };
  try {
    await act(async()=>root.render(createElement(player.Player,{slug,locale,initialCode:'',onProgress,onRun,onComplete} as never)));
    const wrong=slug==='ck-l9'?'looks':slug==='ck-l10'?'right':slug==='ck-l11'?'right':'grow';
    await click(`[data-command="${wrong}"]`); await click('[data-stage-play]');
    expect(host.querySelector('[data-stage-result="wrong"]')).not.toBeNull();
    expect(host.textContent).toContain(worksheetLessons[slug].steps[0].hint[locale]);
    expect(onRun).not.toHaveBeenCalled(); expect(onComplete).not.toHaveBeenCalled();
    await click('[data-stage-clear]');
    if(slug==='ck-l9') await click('[data-command="movement"]');
    if(slug==='ck-l10') await click('[data-command="show"]');
    if(slug==='ck-l11') {
      await click('[data-command="hop"]');
      const repeat=[...host.querySelectorAll<HTMLButtonElement>('.theater-repeat > button')][0];
      expect(repeat).toBeDefined(); await act(async()=>repeat.click());
      expect(host.querySelectorAll('.kit-program-strip li')).toHaveLength(3);
    }
    if(slug==='ck-l12') for(const command of ['start','show','right','wait','grow']) await click(`[data-command="${command}"]`);
    await click('[data-stage-play]');
    expect(host.querySelector('[data-stage-result="correct"]')).not.toBeNull();
    const saved=JSON.parse(onProgress.mock.lastCall?.[0].code);
    const first=worksheetLessons[slug].steps[0]; expect(saved.responses[first.id]).toEqual(first.answer);
    if(slug==='ck-l11') expect(host.querySelector('.theater-floor')?.getAttribute('data-hops')).toBe('3');
    if(slug==='ck-l12') {
      expect(host.querySelector('[data-visible="true"]')).not.toBeNull();
      expect(onRun).toHaveBeenCalledTimes(1); expect(onComplete).toHaveBeenCalledTimes(1);
    } else {
      await click('[data-stage-next]');
      expect(host.querySelector('.theater-goal')?.textContent).toBe(worksheetLessons[slug].steps[1].prompt[locale]);
    }
  } finally { await act(async()=>root.unmount()); host.remove(); vi.unstubAllGlobals(); }
});
