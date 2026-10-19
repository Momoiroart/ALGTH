import { getSupabaseClient } from '../../lib/backend-client';

// Rule 39 payment slips: the RPCs of migration 20261019150000 and the payment-slip edge function. Files never pass
// through the API: uploads go to a signed upload link, views open a 60-second signed link.
export const SLIP_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
export const SLIP_MAX_BYTES = 5 * 1024 * 1024;
export type SlipStatus = 'submitted' | 'accepted' | 'rejected';
export type OwnSlip = { id: string; session_id: string; student_id: string; mime: string; size_bytes: number; status: SlipStatus; uploaded_at: string; reviewed_at: string | null };
/** Rule 39i: the automatic QR check of a slip (admin list only; parents never get it). amount_match stays null: no fee
 * per session exists, so the amount is not compared. */
export type SlipCheck = { verdict: 'valid' | 'invalid' | 'not_found' | 'not_checked'; reason: string | null; amount: number | null; transferred_at: string | null;
  amount_match: boolean | null; receiver_match: boolean | null; processor: 'easyslip'; checked_at: string; reused_of: string | null };
export type AdminSlip = OwnSlip & { starts_at: string; student_name: string; parent_id: string; parent_name: string; check?: SlipCheck | null };

/** Why a chosen file cannot be sent, checked before anything is uploaded (the server checks again). */
export function fileProblem(file: { type: string; size: number }): 'type' | 'size' | null {
  return !SLIP_TYPES.includes(file.type) ? 'type' : file.size < 1 || file.size > SLIP_MAX_BYTES ? 'size' : null;
}

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const client = await getSupabaseClient();
  const { data, error } = await client.rpc(name, args);
  if (error) throw error;
  return data as T;
}

/** The edge function; a refusal throws with its fixed code (never a server text) as `code`. */
async function edge<T>(body: Record<string, unknown>): Promise<T> {
  const client = await getSupabaseClient();
  const r = await client.functions.invoke('payment-slip', { body });
  if (r.error || !r.data?.ok) {
    let code: unknown = r.data?.error;
    const context = (r.error as { context?: unknown } | null)?.context;
    if (!code && context instanceof Response) code = await context.clone().json().then((value: { error?: unknown } | null) => value?.error, () => undefined);
    throw Object.assign(new Error('payment-slip'), { code: typeof code === 'string' && /^[a-z_]{3,40}$/.test(code) ? code : 'failed' });
  }
  return r.data as T;
}

export const slipApi = {
  enabled: () => rpc<boolean>('payment_slips_enabled', {}).then(Boolean),
  listOwn: (session: string | null) => rpc<OwnSlip[]>('list_my_payment_slips', { p_session: session }).then(rows => rows ?? []),
  listSession: (session: string) => rpc<AdminSlip[]>('list_payment_slips', { p_session: session, p_class: null }).then(rows => rows ?? []),
  review: (slip: string, status: Exclude<SlipStatus, 'submitted'>) => rpc<void>('review_payment_slip', { p_slip: slip, p_status: status }),
  view: (slip: string) => edge<{ url: string }>({ action: 'view', slip_id: slip }).then(r => r.url),
  remove: (slip: string) => edge<unknown>({ action: 'remove', slip_id: slip }),
  qrEnabled: () => rpc<boolean>('payment_slip_qr_enabled', {}).then(Boolean),
  /** An admin's "Check again" (rule 39i); the result shows in the reloaded list. */
  qrCheck: (slip: string) => edge<unknown>({ action: 'qr-check', slip_id: slip }),
  /** Prepare, upload to the signed link, then let the server check the stored file. `step` reports each stage. */
  async upload(session: string, student: string, file: File, step: (stage: 'uploading' | 'checking') => void) {
    step('uploading');
    const ready = await edge<{ slip_id: string; path: string; token: string }>({ action: 'prepare-upload', session_id: session, student_id: student, mime: file.type, size: file.size });
    const client = await getSupabaseClient();
    const sent = await client.storage.from('payment-slips').uploadToSignedUrl(ready.path, ready.token, file, { contentType: file.type });
    if (sent.error) throw Object.assign(new Error('payment-slip'), { code: 'upload_failed' });
    step('checking');
    await edge<unknown>({ action: 'confirm', slip_id: ready.slip_id });
  },
};

/** A refusal code to a message key. */
export function slipError(error: unknown): 'off' | 'qrOff' | 'denied' | 'reviewed' | 'badFile' | 'limit' | 'missing' | 'upload_failed' | 'failed' {
  const code = (error as { code?: string })?.code;
  return code === 'upload_failed' ? 'upload_failed' : code === 'qr_check_off' ? 'qrOff' : code === 'slips_off' || code === '55000' ? 'off' : code === 'slip_access_denied' || code === '42501' ? 'denied'
    : code === 'already_reviewed' ? 'reviewed' : code === 'bad_file' ? 'badFile' : code === 'too_many_slips' ? 'limit'
      : code === 'not_found' || code === 'P0002' ? 'missing' : 'failed';
}
