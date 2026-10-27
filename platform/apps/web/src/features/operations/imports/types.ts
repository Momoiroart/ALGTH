export type ImportBatchState = 'uploading' | 'sealed' | 'staging' | 'staged' | 'duplicate' | 'discarded' | 'purged';
/** Safe source positions only; never include CSV contents in an error. */
export class ImportSourceError extends Error {
  constructor(code: string, public readonly record?: number, public readonly column?: number) { super(code); }
}
export type ImportRowFilter = 'all' | 'needs_review' | 'parsed' | 'skipped';
export type ImportColumnMapping = Record<string, number | null>;
export type ImportHistoryRange = { from: string; to: string };
export type ImportPage<T> = { items: T[]; nextCursor: string | null; totalCount: number };

/** A bounded server summary. Counts may overlap; skipped rows can have problems. */
export type ImportBatch = {
  id: string; name: string; state: ImportBatchState; createdAt: string | null;
  expectedBytes: number; receivedBytes: number;
  totalRecords: number; stagedRecords: number; problemRecords: number; skippedRecords: number;
  revision: number; duplicateOf: string | null; canResume: boolean;
  headers: string[]; columnMap: ImportColumnMapping; historyRange: ImportHistoryRange;
};
export type ImportRowSummary = {
  record: number; disposition: 'pending' | 'skip'; problems: string[]; revision: number;
};
/** Selected-row private content only; never persist this in URL, logs or localStorage. */
export type ImportRowDetail = ImportRowSummary & {
  headers: string[]; rawCells: string[]; proposal: Record<string, unknown> | null; skipReason: string | null;
};
export type ImportFileInspection = {
  headers: string[]; rowCount: number; suggestedMapping: ImportColumnMapping | null;
};
export type ImportProgress = {
  phase: 'reading' | 'uploading' | 'staging';
  completed: number; total: number;
  /** Last server-acknowledged state; retain it if a later read or chunk fails. */
  batch?: ImportBatch;
};

/** Parent-owned API adapter. Promise errors expose safe codes via Error.message. */
export type ImportApi = {
  inspectFile(file: File, args?: { signal?: AbortSignal }): Promise<ImportFileInspection>;
  listBatches(args: { cursor?: string; signal?: AbortSignal }): Promise<ImportPage<ImportBatch>>;
  loadBatch(id: string, args?: { signal?: AbortSignal }): Promise<ImportBatch>;
  listRows(batchId: string, args: { filter: ImportRowFilter; cursor?: string; problemCode?: string; limit?: number; signal?: AbortSignal }): Promise<ImportPage<ImportRowSummary>>;
  readRow(batchId: string, record: number, args?: { signal?: AbortSignal }): Promise<ImportRowDetail>;
  upload(args: { file: File; mapping: ImportColumnMapping; historyRange: ImportHistoryRange; resumeBatchId?: string; signal?: AbortSignal }, onProgress: (progress: ImportProgress) => void): Promise<ImportBatch>;
  review(args: { batchId: string; record: number; action: 'skip' | 'reset'; reason?: string; revision: number }): Promise<ImportRowDetail>;
};

export const IMPORT_CORE_FIELDS = ['timestamp', 'sessionTime', 'duration', 'attendance', 'lessons', 'teacher', 'className', 'classType', 'course', 'language', 'note', 'attachment'] as const;
export const IMPORT_STUDENT_FIELDS = Array.from({ length: 8 }, (_, index) => index + 1)
  .flatMap(slot => [`student${slot}Name`, `student${slot}Status`, `student${slot}Comment`]);
export const IMPORT_FIELDS = [...IMPORT_CORE_FIELDS, ...IMPORT_STUDENT_FIELDS];
