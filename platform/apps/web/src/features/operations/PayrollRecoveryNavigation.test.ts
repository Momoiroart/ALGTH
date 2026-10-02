import { dom, find, settle, resetDom, removeDom } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router';
import { afterAll, afterEach, expect, it } from 'vitest';
import { PayrollExport } from './PayrollExport';
import { buildPayrollExport } from './payrollExportModel';
import type { OpsData } from './useOps';

let root: Root | null = null;
afterEach(async () => { await act(async () => root?.unmount()); root = null; resetDom(); });
afterAll(removeDom);
function Location() { const location = useLocation(); return createElement('output', { id: 'location' }, location.pathname + location.search + location.hash); }

it.each(['en', 'th'] as const)('opens an unresolved report through the existing client router in %s', async locale => {
  const data = { classes: [{ id: 'class', name: 'Synthetic class' }], profiles: [{ id: 'teacher', display_name: 'Synthetic teacher' }],
    sessions: [{ id: 'meeting', class_id: 'class', status: 'scheduled', starts_at: '2026-10-05T03:00:00Z', ends_at: '2026-10-05T04:00:00Z' }],
    teaching_logs: [{ id: 'report', session_id: 'meeting', author_id: 'teacher', status: 'approved', payable: false, pay_amount: '0.00', pay_detail: { reasons: ['no-rate'] } }],
  } as unknown as OpsData;
  const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
  root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(MemoryRouter, { initialEntries: ['/admin/pay'], children: [
    createElement(PayrollExport, { key: 'export', data, locale, prepared: { result, label: 'Synthetic period' } }), createElement(Location, { key: 'location' }),
  ] })); await settle(); });
  const anchor = find(el => el.tagName === 'A'); expect(anchor !== null).toBe(true);
  const click = dom.click();
  await act(async () => { anchor!.dispatchEvent(click); await settle(); });
  expect(click.defaultPrevented).toBe(true);
  expect(find(el => el.getAttribute('id') === 'location')?.textContent)
    .toBe('/admin/pay?from=2026-10-01&to=2026-10-15&class=class&report=report#pay-report-report');
});
