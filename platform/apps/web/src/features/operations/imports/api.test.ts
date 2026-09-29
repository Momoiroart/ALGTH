import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { importApi } from './api';
import { SOURCE_CHUNK_BYTES } from './clientModel';

const backend = vi.hoisted(() => ({ getClient: vi.fn() }));
vi.mock('../../../lib/backend-client', () => ({ getSupabaseClient: backend.getClient }));

type RpcResult = { data: any; error: { code: string; message?: string } | null };
type Request = { name: string; args: any; authorization: string | null };
let actor: string | null;
let requests: Request[];
let server: (request: Request) => Promise<RpcResult>;
let holdPrepare: boolean;
let prepareError: string | null;
let errorPosition: { record?: number; column?: number };
const range = { from: '2021-10-14', to: '2026-09-25' };
// This fake exercises transport/retry ownership only. Parser correctness has its
// own synthetic suites; these two opaque proposals are not real source records.
const wireRows = [2, 3].map(record => ({ record_no: record, raw_cells: ['synthetic'], proposal: null, problem_codes: ['csv_column_count'] }));
class FakeWorker {
  static instances: FakeWorker[] = [];
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  terminated = false;
  messages: any[] = [];
  constructor() { FakeWorker.instances.push(this); }
  postMessage(payload: any) {
    this.messages.push(payload);
    if (payload.kind === 'prepare' && holdPrepare) return;
    queueMicrotask(() => {
      if (this.terminated) return;
      if (prepareError) this.onmessage?.({ data: { ok: false, code: prepareError, ...errorPosition } } as MessageEvent);
      else this.onmessage?.({ data: { ok: true, result: payload.kind === 'next'
        ? { rows: structuredClone(wireRows), done: true }
        : { headers: ['Synthetic header'], resolvedMapping: { teacher: 0 }, rowCount: 2 } } } as MessageEvent);
    });
  }
  terminate() { this.terminated = true; }
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}
const sourceFile = (size = 20) => new File([new Uint8Array(size).fill(65)], 'synthetic.csv');
const upload = (file: File, extra: { signal?: AbortSignal; resumeBatchId?: string } = {}, onProgress = vi.fn()) =>
  importApi.upload({ file, mapping: { teacher: 0 }, historyRange: range, ...extra }, onProgress);

beforeEach(() => {
  actor = 'synthetic-admin-a'; requests = []; holdPrepare = false; prepareError = null; errorPosition = {};
  FakeWorker.instances = [];
  vi.stubGlobal('Worker', FakeWorker);
  vi.stubGlobal('crypto', webcrypto);
  server = async () => ({ data: null, error: { code: 'XX000', message: 'PRIVATE synthetic database detail' } });
  backend.getClient.mockResolvedValue({
    auth: { getSession: async () => ({ data: { session: actor ? { user: { id: actor }, access_token: `synthetic-token-${actor}` } : null } }) },
    rpc: (name: string, args: any) => {
      let authorization: string | null = null;
      let signal: AbortSignal | undefined;
      const request = {
        setHeader: (key: string, value: string) => { if (key === 'Authorization') authorization = value; return request; },
        abortSignal: (value: AbortSignal) => { signal = value; return request; },
        then: (resolve: (value: RpcResult) => unknown, reject: (reason: unknown) => unknown) => {
          const captured = { name, args: structuredClone(args), authorization };
          requests.push(captured);
          return Promise.resolve().then(() => { signal?.throwIfAborted(); return server(captured); }).then(resolve, reject);
        },
      };
      return request;
    },
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('private import API identity, cancellation and retry boundaries', () => {
  it('keeps the pinned source total separate from the partial staged-row count', async () => {
    server = async () => ({ data: { id: 'synthetic-partial', status: 'staging', expected_records: 37098, total_count: 100, raw_count: 100, stage_count: 100 }, error: null });
    const result = await importApi.loadBatch('synthetic-partial');
    expect(result.totalRecords).toBe(37098);
    expect(result.stagedRecords).toBe(100);
  });

  it('keeps the server creation time so a deleted file can be named by its date', async () => {
    const created = '2026-09-28T18:30:00+00:00';
    const row = { id: 'synthetic-purged', source_name: '[purged]', status: 'purged', created_at: created };
    server = async ({ name }) => name === 'list_import_batches'
      ? { data: { items: [row], next_cursor: null, total_count: 1 }, error: null }
      : { data: row, error: null };
    expect((await importApi.listBatches({})).items[0]).toMatchObject({ state: 'purged', createdAt: created });
    expect(await importApi.loadBatch('synthetic-purged')).toMatchObject({ state: 'purged', createdAt: created });
    server = async () => ({ data: { id: 'synthetic-undated', status: 'staged' }, error: null });
    expect((await importApi.loadBatch('synthetic-undated')).createdAt).toBeNull();
  });

  it.each(['discarded', 'purged'])('never offers Resume for a %s batch', async status => {
    server = async () => ({ data: { id: 'synthetic-retired', status }, error: null });
    const result = await importApi.loadBatch('synthetic-retired');
    expect(result.state).toBe(status);
    expect(result.canResume).toBe(false);
  });

  it('preserves safe CSV positions without starting a database request', async () => {
    prepareError = 'invalid_csv'; errorPosition = { record: 8, column: 3 };
    await expect(importApi.inspectFile(sourceFile())).rejects.toMatchObject({ message: 'invalid_csv', record: 8, column: 3 });
    expect(requests).toEqual([]);
    expect(FakeWorker.instances[0].terminated).toBe(true);
  });

  it.each(['discarded', 'purged'])('refuses a stale %s resume before staging or restoring pinned settings', async status => {
    const file = sourceFile();
    const hash = Buffer.from(await webcrypto.subtle.digest('SHA-256', await file.arrayBuffer())).toString('hex');
    server = async ({ name }) => {
      if (name === 'get_import_batch') return { data: { id: 'synthetic-retired', status, expected_bytes: file.size, expected_source_sha256: hash, source_sha256: hash, received_bytes: file.size, column_map: { teacher: 1 } }, error: null };
      return { data: null, error: { code: '22023', message: 'Stage retry differs' } };
    };
    const progress = vi.fn();
    await expect(upload(file, { resumeBatchId: 'synthetic-retired' }, progress)).rejects.toThrow(/^retired$/);
    expect(requests.map(request => request.name)).toEqual(['get_import_batch']);
    expect(progress.mock.calls.at(-1)?.[0].batch).toMatchObject({ state: status, canResume: false });
    expect(FakeWorker.instances[0].messages.every(message => message.kind !== 'next')).toBe(true);
  });

  it.each([['Import is retired', 'retired'], ['Other prerequisite failed', 'conflict']])('maps the exact retirement guard safely (%s)', async (message, expected) => {
    server = async ({ name }) => name === 'get_import_batch'
      ? { data: { id: 'synthetic-batch', status: 'staged', headers: [] }, error: null }
      : { data: null, error: { code: '55000', message } };
    await expect(importApi.review({ batchId: 'synthetic-batch', record: 2, action: 'skip', reason: 'Synthetic reason', revision: 1 })).rejects.toThrow(new RegExp(`^${expected}$`));
  });

  it('does not expose malformed source coordinates', async () => {
    prepareError = 'invalid_csv'; errorPosition = { record: -1, column: Infinity };
    await expect(importApi.inspectFile(sourceFile())).rejects.toMatchObject({ message: 'invalid_csv', record: undefined, column: undefined });
  });

  it('rejects an account switch during file reading before any database request', async () => {
    const file = sourceFile();
    const read = deferred<ArrayBuffer>();
    const readSpy = vi.spyOn(file, 'arrayBuffer').mockReturnValue(read.promise);
    const pending = upload(file);
    const outcome = expect(pending).rejects.toThrow('access_denied');
    await vi.waitFor(() => expect(readSpy).toHaveBeenCalledOnce());
    actor = 'synthetic-admin-b';
    read.resolve(new Uint8Array(file.size).fill(65).buffer);
    await outcome;
    expect(requests).toEqual([]);
    expect(FakeWorker.instances.every(worker => worker.terminated)).toBe(true);
  });

  it('pins the original session token and discards a late private response after switching accounts', async () => {
    const response = deferred<RpcResult>();
    server = () => response.promise;
    const progress = vi.fn();
    const pending = upload(sourceFile(), {}, progress);
    const outcome = expect(pending).rejects.toThrow('access_denied');
    await vi.waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0].authorization).toBe('Bearer synthetic-token-synthetic-admin-a');
    actor = 'synthetic-admin-b';
    response.resolve({ data: { id: 'private-batch' }, error: null });
    await outcome;
    expect(requests).toHaveLength(1);
    expect(progress.mock.calls.every(([state]) => state.phase === 'reading' && !state.batch)).toBe(true);
    expect(FakeWorker.instances[0].terminated).toBe(true);
  });

  it('aborts a pending worker parse, terminates the worker and never starts an upload', async () => {
    holdPrepare = true;
    const controller = new AbortController();
    const pending = upload(sourceFile(), { signal: controller.signal });
    const outcome = expect(pending).rejects.toThrow('cancelled');
    await vi.waitFor(() => expect(FakeWorker.instances[0]?.messages[0]?.kind).toBe('prepare'));
    controller.abort();
    await outcome;
    expect(FakeWorker.instances[0].terminated).toBe(true);
    expect(requests).toEqual([]);
  });

  it('refuses a worker preflight limit before any database mutation', async () => {
    prepareError = 'row_too_large';
    await expect(upload(sourceFile())).rejects.toThrow('row_too_large');
    expect(requests).toEqual([]);
    expect(FakeWorker.instances[0].terminated).toBe(true);
  });

  it('reduces database failures to safe error codes instead of exposing server text', async () => {
    await expect(upload(sourceFile())).rejects.toThrow(/^request_failed$/);
    expect(FakeWorker.instances[0].terminated).toBe(true);
  });

  it.each(['chunk', 'rows'] as const)('replays identical %s after a committed response is lost without duplicating receipts', async lostAt => {
    const file = sourceFile(SOURCE_CHUNK_BYTES + 20);
    const chunks = new Map<number, string>();
    const rows = new Map<number, string>();
    let lost = false;
    const state = {
      id: 'synthetic-batch', source_name: file.name, status: 'uploading', expected_bytes: file.size,
      received_bytes: 0, raw_count: 0, stage_count: 0, problem_count: 0, skipped_count: 0,
      revision: 0, source_sha256: null as string | null, expected_source_sha256: '',
    };
    server = async ({ name, args }) => {
      let loseResponse = false;
      if (name === 'begin_import_upload') {
        state.expected_source_sha256 = args.p_expected_sha256;
      } else if (name === 'begin_import_stage') {
        expect(state.source_sha256).toBe(state.expected_source_sha256);
        expect(args.p_column_map).toEqual({ teacher: 0 });
        expect(args.p_history_from).toBe(range.from);
        expect(rows.size === 0 || lostAt === 'rows').toBe(true);
        state.status = 'staging';
      } else if (name === 'append_import_chunk') {
        if (chunks.has(args.p_chunk_no)) expect(chunks.get(args.p_chunk_no)).toBe(args.p_base64);
        else { chunks.set(args.p_chunk_no, args.p_base64); state.received_bytes += atob(args.p_base64).length; }
        if (lostAt === 'chunk' && !lost) { lost = true; loseResponse = true; }
      } else if (name === 'seal_import_upload') {
        expect(state.received_bytes).toBe(file.size);
        state.source_sha256 = args.p_expected_sha256; state.status = 'sealed';
      } else if (name === 'append_import_rows') {
        expect(args.p_after_record).toBe(1);
        for (const row of args.p_rows) {
          const serialized = JSON.stringify(row);
          if (rows.has(row.record_no)) expect(rows.get(row.record_no)).toBe(serialized);
          else rows.set(row.record_no, serialized);
        }
        state.stage_count = rows.size; state.raw_count = rows.size; state.status = 'staging';
        if (lostAt === 'rows' && !lost) { lost = true; loseResponse = true; }
      } else if (name === 'finish_import_stage') {
        expect(args.p_expected_records).toBe(2); expect(rows.size).toBe(2);
        state.status = 'staged';
      } else expect(['begin_import_upload', 'get_import_batch']).toContain(name);
      if (loseResponse) return { data: null, error: { code: 'XX000', message: 'PRIVATE synthetic lost response' } };
      return { data: structuredClone(state), error: null };
    };
    const progress = vi.fn();
    await expect(upload(file, {}, progress)).rejects.toThrow(/^request_failed$/);
    expect(progress.mock.calls.some(([event]) => event.batch?.id === state.id)).toBe(true);
    const result = await upload(file, { resumeBatchId: state.id });
    expect(result.state).toBe('staged');
    expect(chunks.size).toBe(2); expect(rows.size).toBe(2);
    expect(state.received_bytes).toBe(file.size);
    expect(requests.filter(request => request.name === 'begin_import_upload')).toHaveLength(1);
    const repeated = requests.filter(request => request.name === (lostAt === 'chunk' ? 'append_import_chunk' : 'append_import_rows'));
    expect(repeated.length).toBeGreaterThan(lostAt === 'chunk' ? 2 : 1);
    expect(FakeWorker.instances).toHaveLength(2);
    expect(FakeWorker.instances.every(worker => worker.terminated)).toBe(true);
  });

  it('rejects a same-size wrong file before writing to an unsealed zero-chunk resume', async () => {
    const file = sourceFile();
    server = async ({ name }) => {
      expect(name).toBe('get_import_batch');
      return { data: { id: 'synthetic-empty-batch', status: 'uploading', expected_bytes: file.size, expected_source_sha256: 'b'.repeat(64), received_bytes: 0, source_sha256: null }, error: null };
    };
    await expect(upload(file, { resumeBatchId: 'synthetic-empty-batch' })).rejects.toThrow(/^wrong_file$/);
    expect(requests.map(request => request.name)).toEqual(['get_import_batch']);
    expect(FakeWorker.instances[0].terminated).toBe(true);
  });

  it('rejects changed staging metadata before replaying any prior rows', async () => {
    const file = sourceFile();
    const hash = Buffer.from(await webcrypto.subtle.digest('SHA-256', await file.arrayBuffer())).toString('hex');
    server = async ({ name }) => {
      if (name === 'get_import_batch') return { data: { id: 'synthetic-partial-stage', status: 'staging', expected_bytes: file.size, expected_source_sha256: hash, source_sha256: hash, received_bytes: file.size,
        column_map: { teacher: 1 }, history_from: '2022-01-01', history_to: '2025-12-31' }, error: null };
      expect(name).toBe('begin_import_stage');
      return { data: null, error: { code: '22023', message: 'Stage retry differs' } };
    };
    const progress = vi.fn();
    await expect(upload(file, { resumeBatchId: 'synthetic-partial-stage' }, progress)).rejects.toThrow(/^settings_pinned$/);
    expect(progress.mock.calls.at(-1)?.[0].batch).toMatchObject({ id: 'synthetic-partial-stage', columnMap: { teacher: 1 }, historyRange: { from: '2022-01-01', to: '2025-12-31' } });
    expect(requests.map(request => request.name)).toEqual(['get_import_batch', 'begin_import_stage']);
    expect(FakeWorker.instances[0].messages.every(message => message.kind !== 'next')).toBe(true);
  });

  it.each([
    ['Chunk retry differs', 'wrong_file'],
    ['Import chunk out of sequence', 'invalid_request'],
  ])('maps only the exact chunk mismatch to wrong_file (%s)', async (message, code) => {
    const file = sourceFile();
    const hash = Buffer.from(await webcrypto.subtle.digest('SHA-256', await file.arrayBuffer())).toString('hex');
    server = async ({ name }) => name === 'get_import_batch'
      ? { data: { id: 'synthetic-partial-upload', status: 'uploading', expected_bytes: file.size, expected_source_sha256: hash, source_sha256: null, received_bytes: file.size }, error: null }
      : { data: null, error: { code: '22023', message } };
    await expect(upload(file, { resumeBatchId: 'synthetic-partial-upload' })).rejects.toThrow(new RegExp(`^${code}$`));
    expect(requests.map(request => request.name)).toEqual(['get_import_batch', 'append_import_chunk']);
  });
});
