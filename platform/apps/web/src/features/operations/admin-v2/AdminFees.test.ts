import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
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
    expect(second).toMatch(new RegExp(`<button type="submit" class="admin-classes-primary" aria-describedby="[^"]+">${feesEn.withdraw}</button><button type="button" aria-describedby="[^"]+">${feesEn.cancel}</button>`));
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
