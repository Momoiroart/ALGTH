import { describe, expect, it, vi } from 'vitest';

const pages = vi.hoisted(() => ({ calls: [] as { table: string; columns: string; eq: [string, unknown][]; ids: string[] }[] }));
// readAllRows runs the page builder once here; each call answers one row per pupil id it asked for.
vi.mock('../pagedRead', () => ({
  uuidKeys: (...columns: string[]) => columns,
  readAllRows: async (build: () => { table: string; ids: string[] }) => { const call = build();
    // parent_invites: s001's invite has expired, s002's was accepted, every other pupil's is still open.
    return call.table === 'parent_invites' ? call.ids.map(id => ({ id: `inv-${id}`, student_id: id, expires_at: id === 's001' ? '2026-11-01T00:00:00Z' : '2026-11-30T00:00:00Z', accepted_at: id === 's002' ? '2026-11-20T00:00:00Z' : null }))
      : call.ids.map(id => ({ guardian_id: 'p', student_id: id, org_id: 'org' })); },
}));
import { loadOpenInvites, loadParentLinks } from './useClassParentLinks';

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
  // P4·C review 4 (Relief 10:52): after a reload the pupil said 'No parent linked yet' with no sign the invite was sent.
  it('open parent invites: only the columns admins may read, this school, 100 ids a request; expired and accepted ones left out', async () => {
    pages.calls = [];
    const ids = Array.from({ length: 150 }, (_, i) => `s${String(i).padStart(3, '0')}`);
    const open = await loadOpenInvites(client as never, 'org', ids, new Date('2026-11-21T00:00:00Z'));
    expect(pages.calls.map(c => [c.table, c.ids.length])).toEqual([['parent_invites', 100], ['parent_invites', 50]]);
    expect(pages.calls[0].columns).toBe('id,student_id,expires_at,accepted_at');
    expect(pages.calls.every(c => c.eq.length === 1 && c.eq[0][0] === 'org_id' && c.eq[0][1] === 'org')).toBe(true);
    expect(open).toHaveLength(148);
    expect(open).not.toContain('s001');
    expect(open).not.toContain('s002');
    expect(await loadOpenInvites(client as never, 'org', [], new Date())).toEqual([]);
  });
});
