import { dom, elementsIn, find, reactProps, removeDom, resetDom, settle } from '../payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { importEn } from './copy.en';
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
    expect(steps().map(e => [e.getAttribute('aria-current'), e.getAttribute('data-done')])).toEqual([[null, 'true'], [null, 'true'], ['step', null]]);
    const tiles = elementsIn(find(e => e.tagName === 'DL' && (e.getAttribute('class') ?? '').startsWith('import-counts'))!).filter(e => e.tagName === 'DIV');
    expect(tiles.map(e => e.getAttribute('data-issue'))).toEqual([null, null, 'true', null]);
    await act(async () => { reactProps(button(importEn.filters.needs_review)).onClick(); await settle(); });
    expect(listRows).toHaveBeenLastCalledWith('one', expect.objectContaining({ filter: 'needs_review' }));
    expect(reactProps(button(importEn.filters.needs_review))['aria-pressed']).toBe(true);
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
  });
});
