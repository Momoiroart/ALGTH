import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { slipEn } from '../../slips/copy';
import type { AdminSlip, SlipCheck } from '../../slips/api';
import { AdminWorkspaceContext } from '../admin-v2/useAdminWorkspace';
import { SlipEvidence } from '../admin-v2/SlipEvidence';
import { schoolSlipsEn } from '../admin-v2/school-slips.i18n';

// Synthetic values only (rule 39h).
const auth = vi.hoisted(() => ({ roles: ['admin'] as string[] }));
vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', session: { user: { id: 'synthetic-admin' } }, roles: auth.roles }) }));
vi.mock('../../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc: vi.fn() }) }));
const { SessionSlips } = await import('./SessionSlips');

const row = (status: AdminSlip['status']): AdminSlip => ({ id: `slip-${status}`, session_id: 's1', starts_at: '2026-11-07T03:00:00Z', student_id: 'p1', student_name: 'Synthetic Pupil',
  parent_id: 'g1', parent_name: 'Synthetic Parent', mime: 'image/png', size_bytes: 12, status, uploaded_at: '2026-11-07T04:00:00Z', reviewed_at: null });
const check = (over: Partial<SlipCheck>): SlipCheck => ({ verdict: 'not_checked', reason: null, amount: null, transferred_at: null, amount_match: null, receiver_match: null,
  processor: 'easyslip', checked_at: '2026-11-07T04:01:00Z', reused_of: null, ...over });
const render = (rows?: AdminSlip[] | null, qrOn?: boolean, preview = false) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  if (qrOn !== undefined) client.setQueryData(['payment-slip-qr-enabled', 'synthetic-admin'], qrOn);
  if (rows !== undefined) client.setQueryData(['payment-slips-session', 'synthetic-admin', 's1'], rows);
  return renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(AdminWorkspaceContext.Provider, { value: { enabled: preview, toggle: () => {}, setEnabled: () => {} } }, createElement(SessionSlips, { sessionId: 's1' }))));
};

describe('admin session slips', () => {
  it('keeps incomplete QR dates readable without crashing', () => {
    const html = render([{...row('submitted'), check:check({checked_at:undefined as unknown as string,transferred_at:'invalid',verdict:'valid'})}]);
    expect(html).toContain(slipEn.check.unknown);
    expect(html).not.toContain('Invalid Date');
  });
  it('preview starts with an explicit choice and no payment decision or file opened', () => {
    const html = render([row('submitted')], false, true);
    expect(html).toContain('school-slip-picker');
    expect(html).toContain(schoolSlipsEn.choose);
    expect(html).not.toContain('>Accept</button>');
    expect(html).not.toContain('href=');
    auth.roles = ['parent'];
    expect(render([row('submitted')], false, true)).toBe('');
    auth.roles = ['admin'];
  });
  it('does not invent missing transfer evidence or reused-slip provenance', () => {
    const slip = row('submitted');
    const empty = renderToStaticMarkup(createElement(SlipEvidence, { slip, rows: [slip], locale: 'en' }));
    expect(empty).toContain(schoolSlipsEn.noCheck);
    expect(empty.match(/Not available/g)).toHaveLength(2);
    const reused = { ...slip, check: check({ reused_of: 'earlier' }) };
    expect(renderToStaticMarkup(createElement(SlipEvidence, { slip: reused, rows: [reused], locale: 'en' }))).toContain(schoolSlipsEn.missingEarlier);
    const known = { ...slip, id: 'earlier', parent_name: 'Earlier synthetic parent' };
    const available = renderToStaticMarkup(createElement(SlipEvidence, { slip: reused, rows: [reused, known], locale: 'en' }));
    expect(available).toContain(known.parent_name);
    expect(available).not.toContain(schoolSlipsEn.missingEarlier);
  });
  it('lists pupil, sender, status and the actions; an accepted slip cannot be accepted again', () => {
    const html = render([row('submitted'), row('accepted')]);
    for (const text of ['Synthetic Pupil', 'Synthetic Parent', slipEn.statuses.submitted, slipEn.statuses.accepted, slipEn.view, slipEn.adminNote]) expect(html).toContain(text);
    expect(html.match(/<button type="button" disabled="">Accept<\/button>/g)).toHaveLength(1);
  });
  it('shows the QR check calmly: verdict, amount, transfer time and match marks; the amount is never compared (no fee)', () => {
    const html = render([{ ...row('submitted'), check: check({ verdict: 'valid', amount: 1500, transferred_at: '2026-11-07T03:15:00Z', receiver_match: true }) }]);
    for (const text of [slipEn.check.verdicts.valid, slipEn.check.amount('1,500.00'), `${slipEn.check.receiver}: ✓ ${slipEn.check.yes}`, slipEn.check.notCompared]) expect(html).toContain(text);
    expect(html).toContain('data-kind="valid"');
  });
  it('a reused slip says so and links the earlier slip; not checked shows its reason', () => {
    const reused = render([{ ...row('submitted'), check: check({ verdict: 'valid', amount: 10, reused_of: 'slip-earlier' }) }]);
    expect(reused).toContain(slipEn.check.verdicts.reused);
    expect(reused).toContain(slipEn.check.earlier);
    const failed = render([{ ...row('submitted'), check: check({ reason: 'vendor_down' }) }]);
    expect(failed).toContain(slipEn.check.verdicts.not_checked);
    expect(failed).toContain(slipEn.check.reasons.vendor_down);
    expect(failed).not.toContain(slipEn.check.receiver);
  });
  it('"Check again" shows only while the QR check is on, and never for a PDF', () => {
    expect(render([row('submitted')], false)).not.toContain(slipEn.check.again);
    const on = render([row('submitted'), { ...row('accepted'), mime: 'application/pdf' }], true);
    expect(on.match(new RegExp(`>${slipEn.check.again}<`, 'g'))).toHaveLength(1);
    expect(on).toContain(slipEn.check.advisory);
    expect(render([row('submitted')])).not.toContain(slipEn.check.advisory);
  });
  it('says when a session has no slip', () => { expect(render([])).toContain(slipEn.adminEmpty); });
  it('a finished query with null data reads as no slip (Relief 18:03: it crashed the calendar dialog)', () => { expect(render(null)).toContain(slipEn.adminEmpty); });
  it('renders nothing for a teacher or a parent', () => {
    auth.roles = ['teacher', 'parent'];
    expect(render([row('submitted')])).toBe('');
    auth.roles = ['admin'];
  });
});
