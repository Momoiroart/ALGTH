import { dom, resetDom, removeDom, elementsIn, reactProps } from '../payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { RoundList } from './AdminFees';
import { feesEn, feesTh } from './fees.i18n';

const round = { pupils: [{ student_id: 's1', display_name: 'Synthetic Pupil A', choice: false }, { student_id: 's2', display_name: 'Synthetic Pupil B', choice: false }], charges: [] };
const render = (initialAsk: string | null, copy: typeof feesEn = feesEn) => renderToStaticMarkup(createElement(RoundList, {
  round, classId: 'c1', roundNumber: 1, initialAsk,
  ctx: { copy, action: { busy: false, message: '', run: vi.fn() } } as never,
}));

describe('Y1: Fees Withdraw asks inside the row', () => {
  it('shows no question until Withdraw is pressed', () => {
    const html = render(null);
    expect(html).not.toContain('admin-inline-ask');
    expect(html.match(/aria-expanded="false"/g)).toHaveLength(2);
  });

  it('asks only in the chosen pupil row, with Withdraw and Cancel', () => {
    const html = render('s2');
    const [first, second] = html.split('</li>');
    expect(first).not.toContain('admin-inline-ask');
    expect(second).toContain('aria-expanded="true"');
    expect(second).toContain(`">${feesEn.withdrawConfirm('Synthetic Pupil B').replace("'", '&#x27;')}</p>`);
    expect(second).toMatch(new RegExp(`<button type="submit" class="danger" aria-describedby="[^"]+">${feesEn.withdraw}</button><button type="button" aria-describedby="[^"]+">${feesEn.cancel}</button>`));
    // After Withdraw, focus moves to the row so a keyboard user keeps their place while the row reloads.
    expect(html.match(/<li tabindex="-1">/g)).toHaveLength(2);
  });

  it('asks in Thai too', () => {
    const html = render('s1', feesTh);
    expect(html).toContain(feesTh.withdrawConfirm('Synthetic Pupil A'));
    expect(html).toContain(`>${feesTh.cancel}</button>`);
  });

  it('no longer uses the browser confirm', () => {
    expect(readFileSync(new URL('./AdminFees.tsx', import.meta.url), 'utf8')).not.toContain('window.confirm');
  });
});

describe('O32: Withdraw is a danger action', () => {
  afterAll(removeDom);
  it('is red and warns that it clears every class of the pupil', () => {
    expect(render(null)).toMatch(/<button type="button" class="danger"[^>]*>Withdraw choice</);
    expect(feesEn.withdrawConfirm('Synthetic Pupil B')).toContain('in all their classes');
    expect(feesTh.withdrawConfirm('Synthetic Pupil B')).toContain('ทั้งหมดของนักเรียนคนนี้');
  });
  it('a second OK while a withdraw is on its way does nothing', async () => {
    for (const busy of [true, false]) {
      const run = vi.fn(async () => {}), root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
      await act(async () => { root.render(createElement(RoundList, { round, classId: 'c1', roundNumber: 1, initialAsk: 's2', ctx: { copy: feesEn, action: { busy, message: '', run } } as never })); });
      const form = elementsIn(dom.document.body).find(element => element.tagName === 'FORM') ?? null;
      // While busy the danger OK looks held (aria-disabled), not a live red button that does nothing.
      const ok = elementsIn(dom.document.body).find(element => element.tagName === 'BUTTON' && element.getAttribute('type') === 'submit');
      expect(ok?.getAttribute('aria-disabled') ?? null, String(busy)).toBe(busy ? 'true' : null);
      await act(async () => { reactProps(form).onSubmit({ preventDefault() {} }); });
      expect(run, String(busy)).toHaveBeenCalledTimes(busy ? 0 : 1);
      await act(async () => root.unmount()); resetDom();
    }
  });
});
