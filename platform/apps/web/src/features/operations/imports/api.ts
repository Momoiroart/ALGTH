import { getSupabaseClient } from '../../../lib/backend-client';
import type { TeachingFeedbackMapping } from '../../../../../../scripts/import/normalize';
import { IMPORT_PARSER_VERSION, MAX_SOURCE_BYTES, SOURCE_CHUNK_BYTES, sourceChunkBase64, uploadKeyForHash } from './clientModel';
import type { WireImportRow } from './clientModel';
import type { ImportApi, ImportBatch, ImportFileInspection, ImportRowDetail, ImportRowSummary } from './types';
import { ImportSourceError } from './types';

type Json = Record<string, any>;
type ParsedFile = { headers: string[]; resolvedMapping: TeachingFeedbackMapping; rowCount: number };
const DEFAULT_RANGE = { from: '2021-10-14', to: '2026-09-25' };

function safeError(error: { code?: string; message?: string } | null, operation?: string): Error {
  if (error?.code === '55000' && error.message === 'Import is retired') return new Error('retired');
  if (operation === 'append_import_chunk' && error?.code === '22023' && error.message === 'Chunk retry differs') return new Error('wrong_file');
  if (['begin_import_stage', 'finish_import_stage'].includes(operation ?? '') && error?.code === '22023' && error.message === 'Stage retry differs') return new Error('settings_pinned');
  if (error?.code === 'PGRST202' || error?.code === '42883') return new Error('not_installed');
  if (error?.code === '42501') return new Error('access_denied');
  if (error?.code === '40001' || error?.code === '55000' || error?.code === '23505') return new Error('conflict');
  if (error?.code === '22023') return new Error('invalid_request');
  return new Error('request_failed');
}

async function call(name: string, args: Json, signal?: AbortSignal, expectedActor?: string): Promise<Json> {
  signal?.throwIfAborted();
  const client = await getSupabaseClient();
  const session = (await client.auth.getSession()).data.session;
  if (!session || (expectedActor && session.user.id !== expectedActor)) throw new Error('access_denied');
  // Bind the HTTP request to this account even if another tab changes the
  // shared Auth client before fetch runs. Never persist or print the token.
  let request = client.rpc(name, args).setHeader('Authorization', `Bearer ${session.access_token}`);
  if (signal) request = request.abortSignal(signal);
  const result = await request;
  if ((await client.auth.getSession()).data.session?.user.id !== session.user.id) throw new Error('access_denied');
  if (result.error) throw safeError(result.error, name);
  if (result.data === null || typeof result.data !== 'object') throw new Error('request_failed');
  return result.data;
}

function batch(row: Json): ImportBatch {
  return {
    id: row.id, name: row.source_name, state: row.status, createdAt: row.created_at ?? null, expectedBytes: row.expected_bytes,
    receivedBytes: row.received_bytes, totalRecords: row.expected_records ?? row.total_count ?? row.raw_count,
    stagedRecords: row.stage_count, problemRecords: row.problem_count, skippedRecords: row.skipped_count,
    revision: row.revision, duplicateOf: row.duplicate_of ?? null,
    canResume: ['uploading', 'sealed', 'staging'].includes(row.status), headers: row.headers ?? [],
    columnMap: row.column_map ?? {},
    historyRange: row.history_from && row.history_to ? { from: row.history_from, to: row.history_to } : DEFAULT_RANGE,
  };
}
function summary(row: Json): ImportRowSummary {
  return { record: row.record_no, disposition: row.disposition, problems: row.problem_codes, revision: row.revision };
}
function detail(row: Json, headers: string[]): ImportRowDetail {
  return { ...summary(row), headers, rawCells: row.raw_cells, proposal: row.proposal, skipReason: row.skip_reason ?? null };
}

async function fileBytes(file: File): Promise<ArrayBuffer> {
  if (!file.size || file.size > MAX_SOURCE_BYTES) throw new Error('file_limits');
  try { return await file.arrayBuffer(); } catch { throw new Error('invalid_file'); }
}
function parser(signal?: AbortSignal) {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  const request = <T,>(payload: object, transfers: Transferable[] = []): Promise<T> => new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(new Error('cancelled')); return; }
    const cleanup = () => { clearTimeout(timer); signal?.removeEventListener('abort', abort); worker.onmessage = null; worker.onerror = null; };
    const abort = () => { cleanup(); worker.terminate(); reject(new Error('cancelled')); };
    const timer = setTimeout(() => { cleanup(); worker.terminate(); reject(new Error('file_limits')); }, 120_000);
    signal?.addEventListener('abort', abort, { once: true });
    worker.onmessage = (event: MessageEvent<{ ok: boolean; result: T; code?: string; record?: number; column?: number }>) => {
      cleanup();
      if (event.data.ok) resolve(event.data.result);
      else {
        const position = (number?: number) => Number.isSafeInteger(number) && number! > 0 ? number : undefined;
        reject(new ImportSourceError(event.data.code ?? 'invalid_file', position(event.data.record), position(event.data.column)));
      }
    };
    worker.onerror = () => { cleanup(); reject(new Error('invalid_file')); };
    worker.postMessage(payload, transfers);
  });
  return { request, close: () => worker.terminate() };
}

async function getRow(batchId: string, record: number, signal?: AbortSignal): Promise<ImportRowDetail> {
  const [row, metadata] = await Promise.all([
    call('get_import_row', { p_batch: batchId, p_record: record }, signal),
    call('get_import_batch', { p_batch: batchId }, signal),
  ]);
  return detail(row, metadata.headers ?? []);
}

export const importApi: ImportApi = {
  async inspectFile(file, args) {
    const reader = parser(args?.signal);
    try {
      const bytes = await fileBytes(file);
      const inspected = await reader.request<Omit<ImportFileInspection, 'suggestedMapping'>>({ bytes }, [bytes]);
      return { ...inspected, suggestedMapping: null };
    } finally { reader.close(); }
  },
  async listBatches({ cursor, signal }) {
    let before: { created_at: string; id: string } | null = null;
    if (cursor) { try { before = JSON.parse(cursor); } catch { throw new Error('invalid_request'); } }
    const result = await call('list_import_batches', { p_limit: 20, p_before_created_at: before?.created_at ?? null, p_before_id: before?.id ?? null }, signal);
    return { items: result.items.map(batch), nextCursor: result.next_cursor ? JSON.stringify(result.next_cursor) : null, totalCount: result.total_count };
  },
  async loadBatch(id, args) { return batch(await call('get_import_batch', { p_batch: id }, args?.signal)); },
  async listRows(batchId, { filter, cursor, problemCode, limit, signal }) {
    const result = await call('list_import_rows', {
      p_batch: batchId, p_limit: limit ?? 50, p_after_record: cursor ? Number(cursor) : 1,
      p_has_problems: filter === 'needs_review' ? true : filter === 'parsed' ? false : null,
      p_problem_code: problemCode ?? null, p_disposition: filter === 'skipped' ? 'skip' : filter === 'all' ? null : 'pending',
    }, signal);
    return { items: result.items.map(summary), nextCursor: result.next_cursor == null ? null : String(result.next_cursor), totalCount: result.total_count };
  },
  async readRow(batchId, record, args) { return getRow(batchId, record, args?.signal); },
  async review({ batchId, record, action, reason, revision }) {
    const client = await getSupabaseClient();
    const actor = (await client.auth.getSession()).data.session?.user.id;
    if (!actor) throw new Error('access_denied');
    // Keep the committed receipt even if a later metadata reload is unavailable.
    const metadata = await call('get_import_batch', { p_batch: batchId }, undefined, actor);
    const row = await call('set_import_disposition', { p_batch: batchId, p_record: record, p_expected_revision: revision, p_disposition: action === 'skip' ? 'skip' : 'pending', p_reason: action === 'skip' ? reason ?? '' : null }, undefined, actor);
    return detail(row, metadata.headers ?? []);
  },
  async upload({ file, mapping, historyRange, resumeBatchId, signal }, onProgress) {
    const client = await getSupabaseClient();
    const actor = (await client.auth.getSession()).data.session?.user.id;
    if (!actor) throw new Error('access_denied');
    onProgress({ phase: 'reading', completed: 0, total: file.size });
    const reader = parser(signal);
    try {
    const original = await fileBytes(file);
    const digest = await crypto.subtle.digest('SHA-256', original);
    const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    const parsingBytes = original.slice(0);
    const parsed = await reader.request<ParsedFile>({ kind: 'prepare', bytes: parsingBytes, mapping, historyRange }, [parsingBytes]);
    const write = async (name: string, args: Json) => {
      signal?.throwIfAborted();
      if ((await client.auth.getSession()).data.session?.user.id !== actor) throw new Error('access_denied');
      return call(name, args, signal, actor);
    };
    let current = resumeBatchId
      ? await call('get_import_batch', { p_batch: resumeBatchId }, signal, actor)
      : await write('begin_import_upload', { p_upload_key: uploadKeyForHash(hash), p_source_name: file.name.slice(0, 160), p_expected_bytes: file.size, p_source_kind: 'teaching_feedback_csv', p_expected_sha256: hash });
    if (current.expected_bytes !== file.size || current.expected_source_sha256 !== hash || (current.source_sha256 && current.source_sha256 !== hash)) throw new Error('wrong_file');
    const progress = (phase: 'uploading' | 'staging', completed: number, total: number) => onProgress({ phase, completed, total, batch: batch(current) });
    progress('uploading', current.received_bytes, file.size);
    if (current.status === 'discarded' || current.status === 'purged') throw new Error('retired');
    if (current.status === 'uploading') {
      // Replay all chunks on resume: same-length wrong files must fail the byte
      // comparison before they can complete someone else's unfinished upload.
      const bytes = new Uint8Array(original);
      for (let offset = 0, chunk = 0; offset < bytes.length; offset += SOURCE_CHUNK_BYTES, chunk++) {
        current = await write('append_import_chunk', { p_batch: current.id, p_chunk_no: chunk, p_base64: sourceChunkBase64(bytes.subarray(offset, offset + SOURCE_CHUNK_BYTES)) });
        progress('uploading', current.received_bytes, file.size);
      }
      current = await write('seal_import_upload', { p_batch: current.id, p_expected_sha256: hash });
    }
    if (current.status === 'duplicate') return batch(current);
    const stageMetadata = {
      p_batch: current.id, p_expected_records: parsed.rowCount, p_headers: parsed.headers,
      p_column_map: parsed.resolvedMapping, p_parser_version: IMPORT_PARSER_VERSION,
      p_history_from: historyRange.from, p_history_to: historyRange.to,
    };
    // Freeze interpretation before the first row, including pages whose empty
    // cells happen to normalize identically under two different mappings.
    current = await write('begin_import_stage', stageMetadata);
    if (current.status !== 'staged') {
      // Identical row replay verifies the original parser/mapping on retries;
      // changing a mapping never silently combines two different proposals.
      let done = false;
      while (!done) {
        const result = await reader.request<{ rows: WireImportRow[]; done: boolean }>({ kind: 'next' });
        const page = result.rows;
        if (!page.length) throw new Error('invalid_file');
        current = await write('append_import_rows', { p_batch: current.id, p_after_record: page[0].record_no - 1, p_rows: page });
        progress('staging', current.stage_count, parsed.rowCount);
        done = result.done;
      }
    }
    current = await write('finish_import_stage', stageMetadata);
    progress('staging', current.stage_count, parsed.rowCount);
    return batch(current);
    } finally { reader.close(); }
  },
};
