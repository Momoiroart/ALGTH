import { describe, expect, it, vi } from 'vitest';

const pages = vi.hoisted(() => ({ calls: [] as { table: string; columns: string; eq: [string, unknown][]; ids: string[] }[] }));
// readAllRows runs the page builder once here; each call answers one row per pupil id it asked for.
vi.mock('../pagedRead', () => ({
  uuidKeys: (...columns: string[]) => columns,
  readAllRows: async (build: () => { ids: string[] }) => build().ids.map(id => ({ guardian_id: 'p', student_id: id, org_id: 'org' })),
}));
import { loadParentLinks } from './useClassParentLinks';

const client = {
  from(table: string) {
    const call = { table, columns: '', eq: [] as [string, unknown][], ids: [] as string[] };
    pages.calls.push(call);
    const q = {
      select(columns: string) { call.columns = columns; return q; },
      eq(column: string, value: unknown) { call.eq.push([column, value]); return q; },
      in(_column: string, ids: string[]) { call.ids = ids; return call; },
    };
    return q;
  },
};

describe('class page parent links (P4·C)', () => {
  it('reads only guardian_links for this school and these pupils, 100 ids per request, each pupil once', async () => {
    pages.calls = [];
    const ids = Array.from({ length: 150 }, (_, i) => `s${String(i).padStart(3, '0')}`);
    const rows = await loadParentLinks(client as never, 'org', [...ids, 's000']);
    expect(pages.calls.map(c => [c.table, c.ids.length])).toEqual([['guardian_links', 100], ['guardian_links', 50]]);
    expect(pages.calls[0].columns).toBe('guardian_id,student_id,org_id,verified_at');
    expect(pages.calls.every(c => c.eq.length === 1 && c.eq[0][0] === 'org_id' && c.eq[0][1] === 'org')).toBe(true);
    expect(rows).toHaveLength(150);
  });

  it('no pupils = no request', async () => {
    pages.calls = [];
    expect(await loadParentLinks(client as never, 'org', [])).toEqual([]);
    expect(pages.calls).toEqual([]);
  });
});
