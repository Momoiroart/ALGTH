import { describe, expect, it } from 'vitest';
import { setupPupilIssues, type SetupPupil } from '../classSetup';
import { allFamiliesConfirmed, clearRowEmail,familyLookupEmails, familyMatchState, parseFamilyMatches, parsePupilPaste, pupilFamilies, retainFamilyConfirmations } from './guidedSetupPupilsModel';

const row = (id: string, email = 'family@example.test'): SetupPupil =>
  ({ row_id: id, display_name: `Pupil ${id}`, username: `pupil.${id}`, parent_email: email });

describe('pupil spreadsheet paste', () => {
  it('preserves column positions, CRLF and optional emails', () => {
    const result = parsePupilPaste('A\tpupil.a\tfamily@example.test\r\nB\tpupil.b\t\r\n', 'ours', 0);
    expect(result.count).toBe(2);
    expect(result.rows.map(r => [r.display_name, r.username, r.parent_email])).toEqual([
      ['A', 'pupil.a', 'family@example.test'], ['B', 'pupil.b', ''],
    ]);
    expect(new Set(result.rows.map(r => r.row_id)).size).toBe(2);
  });
  it('maps external platform columns without creating usernames', () => {
    expect(parsePupilPaste('A\tfamily@example.test', 'external', 0).rows[0]).toMatchObject({ username: '', parent_email: 'family@example.test' });
  });
  it('rejects the whole paste on overflow without losing rows', () => {
    const result = parsePupilPaste('A\tpupil.a\nB\tpupil.b', 'ours', 24);
    expect(result).toMatchObject({ rows: [], count: 2, overflow: 1 });
    expect(parsePupilPaste('A\tpupil.a', 'ours', 24).rows).toHaveLength(1);
  });
  it('reports internal blank lines and unsupported extra columns', () => {
    expect(parsePupilPaste('A\tpupil.a\n\nB\tpupil.b\tx\textra', 'ours', 0))
      .toMatchObject({ rows: [], count: 3, invalidLines: [2, 3] });
  });
  it('keeps invalid data visible for correction and marks duplicate usernames', () => {
    const { rows } = parsePupilPaste('A\tduplicate\tbad-email\nB\tDUPLICATE', 'ours', 0);
    expect(rows).toHaveLength(2);
    expect(setupPupilIssues(rows, 'ours').map(issue => issue.code)).toEqual([
      'username_duplicate', 'parent_email_invalid', 'username_duplicate',
    ]);
  });
});

describe('family confirmation identity', () => {
  it('groups email case variants and starts unconfirmed', () => {
    const families = pupilFamilies([row('a'), row('b', ' FAMILY@example.test ')], 'ours');
    expect(families).toHaveLength(1);
    expect(families[0].children).toHaveLength(2);
    expect(allFamiliesConfirmed(families, [])).toBe(false);
    expect(allFamiliesConfirmed(families, [families[0].key])).toBe(true);
    expect(allFamiliesConfirmed([], [])).toBe(false);
  });
  it('invalidates only changed families for email, child edits, additions and removals', () => {
    const original = [row('a'), row('b', 'other@example.test')];
    const families = pupilFamilies(original, 'ours');
    const keys = families.map(f => f.key);
    for (const next of [
      [{ ...original[0], parent_email: 'new@example.test' }, original[1]],
      [{ ...original[0], display_name: 'Changed' }, original[1]],
      [{ ...original[0], username: 'changed' }, original[1]],
      [...original, row('c')],
    ]) {
      const changed = pupilFamilies(next, 'ours');
      expect(retainFamilyConfirmations(keys, changed)).toEqual([families[1].key]);
      expect(allFamiliesConfirmed(changed, keys)).toBe(false);
    }
    const siblings = pupilFamilies([...original, row('c')], 'ours');
    expect(allFamiliesConfirmed(families, siblings.map(f => f.key))).toBe(false);
  });
  it('does not resurrect removed confirmation and ignores row order', () => {
    const original = [row('a'), row('b')];
    const families = pupilFamilies(original, 'ours');
    const keys = families.map(f => f.key);
    expect(allFamiliesConfirmed(pupilFamilies([...original].reverse(), 'ours'), keys)).toBe(true);
    const pruned = retainFamilyConfirmations(keys, pupilFamilies([row('a')], 'ours'));
    expect(allFamiliesConfirmed(families, pruned)).toBe(false);
    expect(allFamiliesConfirmed(pupilFamilies(original, 'external'), keys)).toBe(false);
  });
});

describe('existing family matches', () => {
  it('asks only about well-formed family emails, once each, sorted', () => {
    const families = pupilFamilies([row('a', 'zed@example.test'), row('b', ' ZED@example.test'), row('c', 'amy@example.test'), row('d', 'not-an-email'), row('e', '')], 'ours');
    expect(familyLookupEmails(families)).toEqual(['amy@example.test', 'zed@example.test']);
    expect(familyLookupEmails(pupilFamilies([row('a', `${'a'.repeat(250)}@x.test`)], 'ours'))).toEqual([]);
  });
  it('reads only well-formed rows; anything else is no match', () => {
    const matches = parseFamilyMatches([{ email: 'Amy@example.test', children: 2 }, { email: 'b@example.test', children: -1 },
      { email: 'c@example.test', children: 1.5 }, { email: 3, children: 1 }, null, 'x']);
    expect([...matches]).toEqual([['amy@example.test', 2]]);
    expect(parseFamilyMatches(null).size).toBe(0);
    expect(parseFamilyMatches({ email: 'amy@example.test', children: 1 }).size).toBe(0);
  });
  it('keeps a matched family open until "Use this family", and ignores unmatched families', () => {
    const families = pupilFamilies([row('a', 'amy@example.test'), row('b', 'new@example.test'), row('c', 'zed@example.test')], 'ours');
    const matches = new Map([['amy@example.test', 1], ['zed@example.test', 0]]);
    expect(familyMatchState(families, matches, [])).toEqual({ open: ['amy@example.test', 'zed@example.test'], joined: [] });
    expect(familyMatchState(families, matches, ['zed@example.test', 'new@example.test'])).toEqual({ open: ['amy@example.test'], joined: ['zed@example.test'] });
    expect(familyMatchState(families, new Map(), [])).toEqual({ open: [], joined: [] });
  });
  it('"Not this family" clears only that row\'s parent email', () => {
    const rows = [row('a', ' Amy@example.test'), row('b', 'amy@example.test'), row('c', 'zed@example.test')];
    const next = clearRowEmail(rows, 'a');
    expect(next.map(r => r.parent_email)).toEqual(['', 'amy@example.test', 'zed@example.test']);
    expect(next[0]).toMatchObject({ display_name: rows[0].display_name, username: rows[0].username });
    expect(next[1]).toBe(rows[1]);
    expect(next[2]).toBe(rows[2]);
  });
});
