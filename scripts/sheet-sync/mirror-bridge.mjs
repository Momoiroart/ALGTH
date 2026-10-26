const CODE = /^[A-Z][A-Z0-9_]{1,59}$/;
const position = value => Number.isSafeInteger(value) && value >= 1 ? value : null;
// Absent (a reader without sheet rows) or one sheet row per row, going up; the database checks the same.
const sheetRows = (numbers, count) => numbers === undefined || (Array.isArray(numbers) && numbers.length === count &&
  numbers.every((n, i) => position(n) !== null && n <= 2_147_483_647 && (i === 0 || n > numbers[i - 1])));

/** One read of one source becomes one ingest_sheet_snapshot call (migrations 20261024150000_sheet_mirror.sql and
 * 20261026170000_sheet_row_numbers.sql), through an
 * injected rpc(name, args) => { data, error } such as supabase-js with the service role. The database checks every row
 * again; this only maps shapes. A failed read is recorded with its code and position and no rows. Codes only: no
 * message, URL or cell text is returned or logged. Row positions are sheet rows (header = 1) on both sides: a reader
 * failure carries its sheet row, and rowNumbers (one per row, going up) makes the database use sheet rows too (O51a). */
export async function recordRead({ rpc, readSource, sourceId, kind, mappingVersion, now = () => new Date(), signal } = {}) {
  if (typeof rpc !== 'function' || typeof readSource !== 'function' || typeof sourceId !== 'string' ||
    (kind !== 'poll' && kind !== 'manual') || !Number.isSafeInteger(mappingVersion) || mappingVersion < 1) throw new Error('BRIDGE_CONFIG');
  const args = { p_source: sourceId, p_kind: kind, p_started_at: now().toISOString(), p_mapping_version: mappingVersion,
    p_revision: null, p_input_count: 0, p_rows: [], p_code: null, p_row: null, p_column: null, p_row_numbers: null };
  try {
    const result = await readSource(sourceId, { signal });
    if (result?.requestedSourceId !== sourceId || result.complete !== true || !Number.isSafeInteger(result.revision) ||
      !Array.isArray(result.rows) || !sheetRows(result.rowNumbers, result.rows.length))
      throw Object.assign(new Error('SOURCE_PAIRING'), { code: 'SOURCE_PAIRING' });
    Object.assign(args, { p_revision: result.revision, p_input_count: result.rows.length, p_rows: result.rows,
      p_row_numbers: result.rowNumbers ?? null });
  } catch (error) {
    let code = 'SOURCE_UNAVAILABLE', row = null, column = null;
    try {
      if (typeof error?.code === 'string' && CODE.test(error.code)) code = error.code;
      row = position(error?.row);
      column = row === null ? null : position(error?.column);
    } catch {}
    Object.assign(args, { p_code: code, p_row: row, p_column: column });
  }
  let reply;
  try { reply = await rpc('ingest_sheet_snapshot', args); } catch { return { ok: false, code: 'MIRROR_UNAVAILABLE' }; }
  if (reply?.error) {
    // 55000: a switch is off (or was turned off during the read), so nothing was recorded or published.
    const known = { 55000: 'SYNC_DISABLED', P0002: 'SOURCE_UNKNOWN', 22023: 'MIRROR_REFUSED' }[reply.error.code];
    return { ok: false, code: known ?? 'MIRROR_UNAVAILABLE' };
  }
  const { state, code, changed } = reply?.data ?? {};
  if (!['published', 'held', 'failed'].includes(state)) return { ok: false, code: 'MIRROR_UNAVAILABLE' };
  return { ok: true, state, code: code ?? null, changed: changed === true };
}
