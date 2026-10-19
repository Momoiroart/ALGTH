import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { slipEn, slipTh } from './copy';
import type { OwnSlip } from './api';

// Synthetic values only (rule 39h); the "file" is a few PNG signature bytes.
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', session: { user: { id: 'synthetic-parent' } }, roles: ['parent'] }) }));
const backend = vi.hoisted(() => ({
  rpc: vi.fn(async (..._args: unknown[]) => ({ data: null as unknown, error: null as unknown })),
  invoke: vi.fn(async (..._args: unknown[]) => ({ data: { ok: true } as unknown, error: null as unknown })),
  upload: vi.fn(async (..._args: unknown[]) => ({ data: {}, error: null as unknown })),
}));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({
  rpc: backend.rpc, functions: { invoke: backend.invoke }, storage: { from: (bucket: string) => ({ uploadToSignedUrl: (...args: unknown[]) => backend.upload(bucket, ...args) }) },
}) }));
const { ParentSlip } = await import('./ParentSlip');
const { fileProblem, slipApi, slipError, SLIP_MAX_BYTES } = await import('./api');

const slip = (status: OwnSlip['status'], student = 'pupil-a'): OwnSlip => ({ id: `slip-${status}`, session_id: 's1', student_id: student, mime: 'image/png', size_bytes: 12, status, uploaded_at: '2026-11-07T04:00:00Z', reviewed_at: status === 'submitted' ? null : '2026-11-07T05:00:00Z' });
const render = (enabled: boolean | undefined, slips?: OwnSlip[]) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  if (enabled !== undefined) client.setQueryData(['payment-slips-enabled', 'synthetic-parent'], enabled);
  if (slips) client.setQueryData(['payment-slips-own', 'synthetic-parent', 's1'], slips);
  return renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(ParentSlip, { sessionId: 's1', studentId: 'pupil-a' })));
};

beforeEach(() => { backend.rpc.mockClear(); backend.invoke.mockClear(); backend.upload.mockClear(); });

describe('parent payment slip', () => {
  it('is hidden while the switch is off or still unknown (39g)', () => {
    expect(render(false)).toBe('');
    expect(render(undefined)).toBe('');
  });
  it('offers the upload with the accept list and help when on, with no slip yet', () => {
    const html = render(true, []);
    for (const text of [slipEn.upload, slipEn.help, 'accept="image/jpeg,image/png,image/webp,application/pdf"', 'type="file"']) expect(html).toContain(text);
  });
  it('shows the own slip status, and Remove only while it waits for review; other pupils\' slips are left out', () => {
    const html = render(true, [slip('submitted'), slip('accepted'), slip('rejected', 'pupil-b')]);
    expect(html).toContain(slipEn.statuses.submitted); expect(html).toContain(slipEn.statuses.accepted);
    expect(html).not.toContain(slipEn.statuses.rejected);
    expect(html.match(new RegExp(`>${slipEn.remove}<`, 'g'))).toHaveLength(1);
    expect(html).toContain(slipEn.another);
  });
  it('checks type and size before anything is sent', () => {
    expect(fileProblem({ type: 'image/png', size: 12 })).toBeNull();
    expect(fileProblem({ type: 'image/gif', size: 12 })).toBe('type');
    expect(fileProblem({ type: 'image/svg+xml', size: 12 })).toBe('type');
    expect(fileProblem({ type: 'application/pdf', size: SLIP_MAX_BYTES + 1 })).toBe('size');
    expect(fileProblem({ type: 'application/pdf', size: 0 })).toBe('size');
  });
  it('uploads in three calls: prepare, the signed upload, then the server check', async () => {
    backend.invoke.mockResolvedValueOnce({ data: { ok: true, slip_id: 'slip-1', path: 'org/slip-1.png', token: 'synthetic-token' }, error: null });
    const file = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'synthetic.png', { type: 'image/png' });
    const stages: string[] = [];
    await slipApi.upload('s1', 'pupil-a', file, stage => stages.push(stage));
    expect(stages).toEqual(['uploading', 'checking']);
    expect(backend.invoke.mock.calls).toEqual([
      ['payment-slip', { body: { action: 'prepare-upload', session_id: 's1', student_id: 'pupil-a', mime: 'image/png', size: 8 } }],
      ['payment-slip', { body: { action: 'confirm', slip_id: 'slip-1' } }]]);
    expect(backend.upload).toHaveBeenCalledWith('payment-slips', 'org/slip-1.png', 'synthetic-token', file, { contentType: 'image/png' });
  });
  it('a refused upload throws its fixed code, read from the reply when the client wraps it', async () => {
    backend.invoke.mockResolvedValueOnce({ data: null, error: { context: new Response(JSON.stringify({ error: 'slips_off' }), { status: 403 }) } });
    const file = new File([new Uint8Array([1])], 'x.pdf', { type: 'application/pdf' });
    await expect(slipApi.upload('s1', 'pupil-a', file, () => {})).rejects.toMatchObject({ code: 'slips_off' });
    expect(backend.upload).not.toHaveBeenCalled();
    backend.invoke.mockResolvedValueOnce({ data: { ok: true, slip_id: 'slip-2', path: 'org/slip-2.pdf', token: 't' }, error: null });
    backend.upload.mockResolvedValueOnce({ data: {}, error: { message: 'x' } });
    await expect(slipApi.upload('s1', 'pupil-a', file, () => {})).rejects.toMatchObject({ code: 'upload_failed' });
    expect(backend.invoke).toHaveBeenCalledTimes(2);
  });
  it('calls the RPCs with the migration argument names', async () => {
    await slipApi.enabled(); await slipApi.listOwn('s1'); await slipApi.listSession('s1'); await slipApi.review('slip-1', 'rejected');
    expect(backend.rpc.mock.calls).toEqual([['payment_slips_enabled', {}], ['list_my_payment_slips', { p_session: 's1' }],
      ['list_payment_slips', { p_session: 's1', p_class: null }], ['review_payment_slip', { p_slip: 'slip-1', p_status: 'rejected' }]]);
  });
  it('the admin QR calls: the switch RPC and the "Check again" edge action (rule 39i)', async () => {
    await slipApi.qrEnabled(); await slipApi.qrCheck('slip-1');
    expect(backend.rpc.mock.calls).toEqual([['payment_slip_qr_enabled', {}]]);
    expect(backend.invoke.mock.calls).toEqual([['payment-slip', { body: { action: 'qr-check', slip_id: 'slip-1' } }]]);
    expect(slipError({ code: 'qr_check_off' })).toBe('qrOff');
    expect(Object.keys(slipTh.check.reasons).sort()).toEqual(Object.keys(slipEn.check.reasons).sort());
    expect(Object.keys(slipTh.check.verdicts).sort()).toEqual(Object.keys(slipEn.check.verdicts).sort());
  });
  it('maps every refusal to a message, in both languages', () => {
    expect(['slips_off', 'slip_access_denied', 'already_reviewed', 'bad_file', 'too_many_slips', 'not_found', 'upload_failed', 'edge_failed'].map(code => slipError({ code })))
      .toEqual(['off', 'denied', 'reviewed', 'badFile', 'limit', 'missing', 'upload_failed', 'failed']);
    expect(Object.keys(slipTh).sort()).toEqual(Object.keys(slipEn).sort());
    expect(Object.keys(slipTh.errors).sort()).toEqual(Object.keys(slipEn.errors).sort());
    // Parent copy is pronoun-free (Owner rule).
    expect(JSON.stringify([slipEn.help, slipEn.done, slipEn.statuses, slipEn.errors])).not.toMatch(/\b(you|your)\b/i);
  });
});
