import { dom, elementsIn, find, reactProps, removeDom, resetDom, settle } from '../payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { importEn } from './copy.en';
import { errorText } from './reviewModel';
import type { ImportApi, ImportBatch } from './types';

vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en' }) }));
import { ImportWorkspace } from './ImportWorkspace';

const batch = (id: string, problems: number): ImportBatch => ({ id, name: `synthetic-${id}.csv`, state: 'staged', createdAt: '2026-10-01T00:00:00Z', expectedBytes: 10, receivedBytes: 10,
  totalRecords: 4, stagedRecords: 4, problemRecords: problems, skippedRecords: 0, revision: 1, duplicateOf: null, canResume: false, headers: [], columnMap: {}, historyRange: { from: '2026-01-01', to: '2026-09-30' } });
const batches = [batch('one', 2), batch('two', 0)];
let root: Root | undefined;
const listRows = vi.fn(async () => ({ items: [], nextCursor: null, totalCount: 0 }));
const api = {
  listBatches: async () => ({ items: batches, nextCursor: null, totalCount: 2 }),
  loadBatch: async (id: string) => batches.find(item => item.id === id)!,
  listRows,
} as unknown as ImportApi;
const mount = async (preview: boolean) => {
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(ImportWorkspace, { api, preview })); await settle(); });
};
const all = () => elementsIn(dom.document.body);
const steps = () => elementsIn(find(e => e.getAttribute('class') === 'import-steps')!).filter(e => e.tagName === 'LI');
const button = (text: string) => find(e => e.tagName === 'BUTTON' && e.textContent.startsWith(text))!;
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; listRows.mockClear(); resetDom(); });
afterAll(removeDom);

describe('new admin view imports', () => {
  it('lists staged files, shows the current step, count tiles and row filter segments', async () => {
    await mount(true);
    expect(all().some(e => e.tagName === 'SELECT')).toBe(false);
    expect(steps()[0].getAttribute('aria-current')).toBe('step');
    const list = find(e => e.getAttribute('class') === 'import-batch-list')!;
    expect(elementsIn(list).filter(e => e.tagName === 'BUTTON')).toHaveLength(2);
    await act(async () => { reactProps(button('synthetic-one.csv')).onClick(); await settle(); });
    expect(reactProps(button('synthetic-one.csv'))['aria-pressed']).toBe(true);
    expect(steps().map(e => [e.getAttribute('aria-current'), e.getAttribute('data-done')])).toEqual([[null, 'true'], [null, 'true'], [null, 'true'], ['step', null]]);
    expect(find(e => e.tagName === 'H3' && e.textContent === 'Review: synthetic-one.csv')).toBeTruthy();
    expect(all().some(e => e.textContent === '4 rows staged · nothing created yet')).toBe(true);
    const tiles = elementsIn(find(e => e.tagName === 'DL' && (e.getAttribute('class') ?? '').startsWith('import-counts'))!).filter(e => e.tagName === 'DIV');
    expect(tiles.map(e => e.getAttribute('data-issue'))).toEqual([null, null, 'true', null]);
    await act(async () => { reactProps(button(importEn.filters.needs_review)).onClick(); await settle(); });
    expect(listRows).toHaveBeenLastCalledWith('one', expect.objectContaining({ filter: 'needs_review' }));
    expect(reactProps(button(importEn.filters.needs_review))['aria-pressed']).toBe(true);
  });

  it('marks Match columns as the current step once a file is read', async () => {
    const inspectFile = vi.fn(async () => ({ headers: ['When', 'Class'], rowCount: 3, suggestedMapping: null }));
    Object.assign(api, { inspectFile });
    await mount(true);
    const input = find(e => e.getAttribute('id') === 'import-file')!;
    await act(async () => { reactProps(input).onChange({ currentTarget: { files: [{ name: 'synthetic.csv', size: 10, lastModified: 1 }] } }); await settle(); });
    expect(inspectFile).toHaveBeenCalled();
    expect(steps().map(e => [e.getAttribute('aria-current'), e.getAttribute('data-done')])).toEqual([[null, 'true'], ['step', null], [null, null], [null, null]]);
    expect(find(e => e.getAttribute('class') === 'import-stage-note')!.textContent).toBe(importEn.stageOnly + importEn.stageDetail);
  });

  it('keeps the legacy picker and filter with the switch off', async () => {
    await mount(false);
    expect(find(e => e.getAttribute('class') === 'import-batch-list')).toBeNull();
    expect(steps().some(e => e.getAttribute('aria-current') !== null || e.getAttribute('data-done') !== null)).toBe(false);
    const select = find(e => e.tagName === 'SELECT')!;
    await act(async () => { reactProps(select).onChange({ target: { value: 'one' } }); await settle(); });
    expect(find(e => (e.getAttribute('class') ?? '') === 'admin-segments')).toBeNull();
    expect(find(e => e.tagName === 'DL' && e.getAttribute('class') === 'import-counts')).toBeTruthy();
    expect(all().some(e => e.getAttribute('data-issue') !== null && e.tagName === 'DIV')).toBe(false);
    expect(find(e => (e.getAttribute('class') ?? '') === 'import-groups')).toBeNull();
  });
});

describe('new admin view import review groups', () => {
  type Row = { record: number; disposition: 'pending' | 'skip'; problems: string[]; revision: number };
  const staged = { ...batch('g', 3), totalRecords: 5, stagedRecords: 5, columnMap: { sessionTime: 1, teacher: 2 } };
  let rows: Row[] = [];
  const pending = (problem?: string) => rows.filter(row => row.disposition === 'pending' && row.problems.length > 0 && (!problem || row.problems.includes(problem)));
  const groupApi = {
    listBatches: async () => ({ items: [staged], nextCursor: null, totalCount: 1 }),
    loadBatch: async () => staged,
    listRows: vi.fn(async (_id: string, { filter, problemCode, cursor, limit }: { filter: string; problemCode?: string; cursor?: string; limit?: number }) => {
      const matching = filter === 'parsed' ? rows.filter(row => row.disposition === 'pending' && !row.problems.length)
        : filter === 'needs_review' ? pending(problemCode) : rows;
      const after = matching.filter(row => row.record > Number(cursor ?? 0));
      const items = after.slice(0, limit ?? 50);
      return { items, nextCursor: after.length > items.length ? String(items.at(-1)!.record) : null, totalCount: matching.length };
    }),
    readRow: vi.fn(async (_id: string, record: number) => ({ ...rows.find(row => row.record === record)!, headers: ['When', 'Session', 'Teacher'], rawCells: ['x', `31/02/20${record}`, 'Demo Teacher'], proposal: null, skipReason: null })),
    review: vi.fn(async ({ record, revision }: { record: number; revision: number }) => {
      const row = rows.find(item => item.record === record)!;
      if (row.revision !== revision) throw new Error('conflict');
      row.disposition = 'skip'; row.revision++;
      return { ...row, headers: [], rawCells: [], proposal: null, skipReason: 'r' };
    }),
  } as unknown as ImportApi & { review: ReturnType<typeof vi.fn>; readRow: ReturnType<typeof vi.fn> };
  const open = async () => {
    const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
    await act(async () => { root!.render(createElement(ImportWorkspace, { api: groupApi, preview: true })); await settle(); });
    await act(async () => { reactProps(button('synthetic-g.csv')).onClick(); await settle(); });
  };
  const groups = () => elementsIn(find(e => e.getAttribute('class') === 'import-group-list')!).filter(e => e.tagName === 'LI');
  const beforeEach = () => {
    rows = [
      { record: 2, disposition: 'pending', problems: ['session_time_invalid'], revision: 1 },
      { record: 3, disposition: 'pending', problems: [], revision: 1 },
      { record: 4, disposition: 'pending', problems: ['session_time_invalid', 'teacher_missing'], revision: 4 },
      { record: 5, disposition: 'pending', problems: ['teacher_missing'], revision: 2 },
      { record: 6, disposition: 'pending', problems: ['session_time_invalid'], revision: 7 },
    ];
    groupApi.review.mockClear(); groupApi.readRow.mockClear();
  };

  it('shows ready rows, then problems grouped by count with one example row', async () => {
    beforeEach(); await open();
    expect(find(e => e.getAttribute('class') === 'import-ready')!.textContent).toBe('1 row ready · 4 rows have a problem, grouped by type');
    expect(groups().map(li => elementsIn(li).find(e => e.tagName === 'STRONG')!.textContent)).toEqual(['3 rows: the session date or time is invalid', '2 rows: the teacher name is missing']);
    const spans = groups().map(li => elementsIn(li).find(e => e.tagName === 'SPAN')!.textContent);
    // The session problem shows the mapped source cell; a missing teacher has no value to show.
    expect(spans).toEqual(['For example row 2: “31/02/202”', 'For example row 4']);
    // Relief 23:44: each Skip all names its own group, starting with the words on the button.
    expect(groups().map(li => elementsIn(li).find(e => e.tagName === 'BUTTON' && e.textContent === importEn.skipAll)!.getAttribute('aria-label')))
      .toEqual(['Skip all like this (3 rows: the session date or time is invalid)', 'Skip all like this (2 rows: the teacher name is missing)']);
  });

  it('Fix opens the example row', async () => {
    beforeEach(); await open();
    groupApi.readRow.mockClear();
    const fix = find(e => e.tagName === 'BUTTON' && e.getAttribute('aria-label') === 'Fix: open row 4')!;
    await act(async () => { reactProps(fix).onClick(); await settle(); });
    expect(groupApi.readRow).toHaveBeenCalledWith('g', 4, expect.anything());
    expect(find(e => e.tagName === 'H3' && e.textContent === `${importEn.row} #4`)).toBeTruthy();
  });

  it('Skip all like this asks once, then skips every matching row with its own revision', async () => {
    beforeEach(); await open();
    const skipAll = () => elementsIn(groups()[0]).find(e => e.tagName === 'BUTTON' && e.textContent === importEn.skipAll)!;
    await act(async () => { reactProps(skipAll()).onClick(); await settle(); });
    expect(reactProps(skipAll())['aria-expanded']).toBe(true);
    expect(find(e => e.tagName === 'P' && e.textContent === 'Skip 3 rows with this problem? The source rows are kept.')).toBeTruthy();
    expect(groupApi.review).not.toHaveBeenCalled();
    const form = find(e => e.tagName === 'FORM' && e.getAttribute('class') === 'import-group-ask')!;
    await act(async () => { reactProps(form).onSubmit({ preventDefault() {} }); await settle(); });
    expect(groupApi.review.mock.calls.map(([args]) => [args.record, args.action, args.revision, args.reason])).toEqual([
      [2, 'skip', 1, 'The session date or time is invalid.'], [4, 'skip', 4, 'The session date or time is invalid.'], [6, 'skip', 7, 'The session date or time is invalid.'],
    ]);
    expect(find(e => e.tagName === 'P' && e.textContent === 'Skipped 3 rows.')).toBeTruthy();
    expect(groups().map(li => elementsIn(li).find(e => e.tagName === 'STRONG')!.textContent)).toEqual(['1 row: the teacher name is missing']);
  });

  it('stops a skip run on the first refused row and says how far it got', async () => {
    beforeEach(); await open();
    const skipAll = elementsIn(groups()[0]).find(e => e.tagName === 'BUTTON' && e.textContent === importEn.skipAll)!;
    await act(async () => { reactProps(skipAll).onClick(); await settle(); });
    const form = find(e => e.tagName === 'FORM' && e.getAttribute('class') === 'import-group-ask')!;
    // Someone else changed the first row after the list was read.
    groupApi.review.mockImplementationOnce(async () => { throw new Error('conflict'); });
    await act(async () => { reactProps(form).onSubmit({ preventDefault() {} }); await settle(); });
    expect(groupApi.review).toHaveBeenCalledTimes(1);
    const alert = find(e => e.tagName === 'P' && e.getAttribute('role') === 'alert')!;
    expect(alert.textContent).toBe(`Stopped after 0 of 3. ${importEn.errors.conflict}`);
  });

  it('refuses an empty reason without skipping anything', async () => {
    beforeEach(); await open();
    const skipAll = elementsIn(groups()[0]).find(e => e.tagName === 'BUTTON' && e.textContent === importEn.skipAll)!;
    await act(async () => { reactProps(skipAll).onClick(); await settle(); });
    const textarea = find(e => e.tagName === 'TEXTAREA' && (e.getAttribute('id') ?? '').startsWith('import-skip-all-'))!;
    await act(async () => { reactProps(textarea).onChange({ target: { value: '   ' } }); await settle(); });
    const form = find(e => e.tagName === 'FORM' && e.getAttribute('class') === 'import-group-ask')!;
    await act(async () => { reactProps(form).onSubmit({ preventDefault() {} }); await settle(); });
    expect(groupApi.review).not.toHaveBeenCalled();
    expect(reactProps(textarea)['aria-invalid']).toBe(true);
  });
});

// G9: the import list when nothing is staged and when the school's files cannot be read.
describe('imports empty and refused (G9)', () => {
  const mountWith = async (other: ImportApi, preview: boolean) => {
    const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
    await act(async () => { root!.render(createElement(ImportWorkspace, { api: other, preview })); await settle(); });
  };
  for (const preview of [true, false]) {
    it('says no files are staged yet (' + (preview ? 'new' : 'old') + ' look)', async () => {
      await mountWith({ ...api, listBatches: async () => ({ items: [], nextCursor: null, totalCount: 0 }) } as unknown as ImportApi, preview);
      expect(dom.document.body.textContent).toContain(importEn.noBatches);
      expect(find(e => e.getAttribute('role') === 'alert')).toBeNull();
    });
    it('says why a refused list did not load, offers Try again and reads it again (' + (preview ? 'new' : 'old') + ' look)', async () => {
      const listBatches = vi.fn().mockRejectedValueOnce(new Error('access_denied')).mockResolvedValue({ items: [], nextCursor: null, totalCount: 0 });
      await mountWith({ ...api, listBatches } as unknown as ImportApi, preview);
      const alert = find(e => e.getAttribute('role') === 'alert')!;
      expect(alert.textContent).toContain(errorText('access_denied', importEn));
      expect(dom.document.body.textContent).not.toContain(importEn.noBatches);
      await act(async () => { reactProps(elementsIn(alert).find(e => e.tagName === 'BUTTON')!).onClick(); await settle(); });
      expect(listBatches).toHaveBeenCalledTimes(2);
      expect(dom.document.body.textContent).toContain(importEn.noBatches);
    });
  }
});