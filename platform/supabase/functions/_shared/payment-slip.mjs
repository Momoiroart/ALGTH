// payment-slip (DATA_RULES 39): the only door to the private 'payment-slips' bucket. Signed in (Bearer token checked
// with getUser); every action first passes a service-role RPC of migration 20261019150000 that rechecks the caller's
// rights and audits the call with IDs only. Files are reached only through signed links made here.
//   prepare-upload {session_id, student_id, mime, size} -> {slip_id, path, token}: a signed upload link (the browser
//     uploads with storage.uploadToSignedUrl). The RPC refuses while the switch is off (39g).
//   confirm {slip_id}: reads the stored file back, and the slip is submitted only when its byte count and first bytes
//     match the announced type and size; otherwise the row and the file go (422 bad_file).
//   view {slip_id} -> {url}: a 60-second signed link (39d).
//   remove {slip_id}: the RPC removes the row (the uploader until review, or an admin), then the file goes.
//   sweep-orphans -> {removed}: an admin removes the files of the school's folder that no slip row names (a rule-31
//     purge cascade leaves them); audited with the count only (migration 20261019171000).
//   qr-check {slip_id} -> {verdict, reason, reused_of}: an admin's "Check again" of the rule-39i QR check (slip-qr.mjs).
// settings.qr ({decode, verify, hashKey}) is set only when the Owner's EASYSLIP_API_KEY and SLIP_QR_HASH_KEY are;
// settings.waitUntil lets the runtime finish the check after the reply (tests leave it out and wait inline).
import { ApiError, requireValue, uuid, boundedJson, cors } from './auth-core.mjs';
import { runSlipQrCheck } from './slip-qr.mjs';

export const BUCKET = 'payment-slips';
export const MAX_BYTES = 5 * 1024 * 1024;
export const MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
export const VIEW_SECONDS = 60;

/** The type the first bytes show, or null when they are none of the four (39b). */
export function sniffMime(bytes) {
  const at = (offset, values) => values.every((value, i) => bytes[offset + i] === value);
  if (at(0, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (at(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (at(0, [0x52, 0x49, 0x46, 0x46]) && at(8, [0x57, 0x45, 0x42, 0x50])) return 'image/webp';
  if (at(0, [0x25, 0x50, 0x44, 0x46, 0x2d])) return 'application/pdf';
  return null;
}

// Database refusals by SQLSTATE; the database's text never leaves the function.
const REFUSALS = { '55000': [403, 'slips_off'], '42501': [403, 'slip_access_denied'], P0002: [404, 'not_found'],
  '40001': [409, 'already_reviewed'], '22023': [400, 'invalid_request'], '53400': [429, 'too_many_slips'] };
const checked = result => {
  if (result.error) { const [status, code] = REFUSALS[result.error.code] ?? [409, 'operation_failed']; throw new ApiError(status, code); }
  return result.data;
};

export function createPaymentSlipHandler(client, settings) {
  const log = settings.log ?? (stage => console.error(`payment-slip: ${stage}`));
  const later = settings.waitUntil ?? (async work => { await work; });
  return async request => {
    let headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
    try {
      headers = cors(request, settings.origins);
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
      requireValue(request.method === 'POST', 405, 'method_not_allowed');
      const authorization = request.headers.get('authorization') || '';
      requireValue(/^Bearer [^\s]+$/.test(authorization), 401, 'authentication_required');
      const identity = await client.auth.getUser(authorization.slice(7));
      requireValue(!identity.error && identity.data?.user, 401, 'authentication_required');
      const actor = identity.data.user.id;
      const body = await boundedJson(request);
      const bucket = client.storage.from(BUCKET);
      let result;
      if (body.action === 'prepare-upload') {
        requireValue(MIME_TYPES.includes(body.mime) && Number.isInteger(body.size) && body.size >= 1 && body.size <= MAX_BYTES, 400, 'bad_file');
        const slip = checked(await client.rpc('prepare_payment_slip', { p_actor: actor, p_session: uuid(body.session_id), p_student: uuid(body.student_id), p_mime: body.mime, p_size: body.size }));
        const signed = await bucket.createSignedUploadUrl(slip.path);
        if (signed.error) { log('sign-upload'); throw new ApiError(409, 'operation_failed'); }
        result = { ok: true, slip_id: slip.id, path: slip.path, token: signed.data.token };
      } else if (body.action === 'confirm') {
        const slipId = uuid(body.slip_id);
        const path = checked(await client.rpc('payment_slip_upload_path', { p_actor: actor, p_slip: slipId }));
        const file = await bucket.download(path);
        requireValue(!file.error && file.data, 409, 'upload_missing');
        const bytes = new Uint8Array(await file.data.arrayBuffer());
        const good = checked(await client.rpc('finish_payment_slip_upload', { p_actor: actor, p_slip: slipId, p_mime: sniffMime(bytes), p_size: bytes.length }));
        if (good !== true) {
          // The row is gone; a file left behind here is private and named by no row (logged for the clean-up).
          const gone = await bucket.remove([path]).catch(() => ({ error: true }));
          if (gone.error) log('remove-refused-file');
          throw new ApiError(422, 'bad_file');
        }
        result = { ok: true };
        // Rule 39i: only when the edge has both keys (qr set) and both switches are on (the start RPC checks). Runs after
        // the reply where the runtime allows it; a failed check never undoes the upload.
        if (settings.qr) await later(runSlipQrCheck({ client, bucket, qr: settings.qr, actor, slipId, recheck: false, bytes, log })
          .catch(error => { if (!(error instanceof ApiError)) log('qr-check'); }));
      } else if (body.action === 'qr-check') {
        requireValue(settings.qr, 403, 'qr_check_off');
        result = { ok: true, ...await runSlipQrCheck({ client, bucket, qr: settings.qr, actor, slipId: uuid(body.slip_id), recheck: true, log }) };
      } else if (body.action === 'sweep-orphans') {
        // Admin only: files of the school's folder that no slip row names (left by a purge cascade) are removed.
        const org = checked(await client.rpc('payment_slip_sweep_org', { p_actor: actor }));
        const paths = [];
        for (let offset = 0; ; offset += 1000) {
          const page = await bucket.list(org, { limit: 1000, offset });
          if (page.error) { log('sweep-list'); throw new ApiError(409, 'operation_failed'); }
          paths.push(...page.data.filter(item => item.id).map(item => `${org}/${item.name}`));
          if (page.data.length < 1000) break;
        }
        const orphans = checked(await client.rpc('payment_slip_orphan_paths', { p_actor: actor, p_paths: paths })) ?? [];
        if (orphans.length) {
          const gone = await bucket.remove(orphans).catch(() => ({ error: true }));
          if (gone.error) { log('sweep-remove'); throw new ApiError(500, 'file_cleanup_required'); }
        }
        result = { ok: true, removed: orphans.length };
      } else if (body.action === 'view') {
        const path = checked(await client.rpc('payment_slip_view_path', { p_actor: actor, p_slip: uuid(body.slip_id) }));
        const signed = await bucket.createSignedUrl(path, VIEW_SECONDS);
        if (signed.error) { log('sign-view'); throw new ApiError(409, 'operation_failed'); }
        result = { ok: true, url: signed.data.signedUrl, expires_in: VIEW_SECONDS };
      } else if (body.action === 'remove') {
        const path = checked(await client.rpc('remove_payment_slip_record', { p_actor: actor, p_slip: uuid(body.slip_id) }));
        // shortcut: the row is already gone when the file removal fails; the file stays private and unnamed. Upgrade to a
        // removal queue the edge retries if this log line ever appears.
        const gone = await bucket.remove([path]).catch(() => ({ error: true }));
        if (gone.error) { log('remove-file'); throw new ApiError(500, 'file_cleanup_required'); }
        result = { ok: true };
      } else throw new ApiError(404, 'unknown_operation');
      return Response.json(result, { headers });
    } catch (error) {
      if (!(error instanceof ApiError)) log('unexpected');
      return Response.json({ error: error instanceof ApiError ? error.message : 'operation_failed' }, { status: error instanceof ApiError ? error.status : 500, headers });
    }
  };
}
