import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// G9 seed gap: a cheap shape check of the local-only admin demo file. It never touches a database.
const sql = readFileSync(new URL('../../../../../supabase/demo/admin-filled-states-demo.sql', import.meta.url), 'utf8');
const config = readFileSync(new URL('../../../../../supabase/config.toml', import.meta.url), 'utf8');
const code = sql.split(/\r?\n/).filter(line => !line.trimStart().startsWith('--')).join('\n');
// Statements outside the one do-block, split on top-level semicolons (no literal in the file holds one).
const outsideBlock = code.replace(/do \$demo\$[\s\S]*?end \$demo\$;/, '');
const statements = outsideBlock.split(';').map(s => s.trim()).filter(Boolean);

describe('admin filled-states demo SQL (G9 seed gap)', () => {
  it('is one transaction and is never loaded by a reset', () => {
    expect(statements[0]).toBe('begin');
    expect(statements.at(-1)).toBe('commit');
    expect(statements.filter(s => /^(begin|commit|rollback)\b/i.test(s))).toHaveLength(2);
    expect(config).toMatch(/sql_paths = \[[^\]]*\]/);
    expect(config.match(/sql_paths = \[[^\]]*\]/)![0]).not.toContain('demo/');
  });
  it('has balanced quotes, brackets and one closed do-block', () => {
    const noLiterals = code.replace(/'(?:[^']|'')*'/g, "''");
    expect((code.match(/'/g) ?? []).length % 2).toBe(0);
    expect((noLiterals.match(/\(/g) ?? []).length).toBe((noLiterals.match(/\)/g) ?? []).length);
    expect((code.match(/\$demo\$/g) ?? []).length).toBe(2);
  });
  it('can run twice: every insert skips rows that exist', () => {
    const inserts = [...code.matchAll(/insert into [\s\S]*?;/g)].map(m => m[0]);
    expect(inserts.length).toBeGreaterThan(15);
    for (const insert of inserts) expect(insert, insert.slice(0, 80)).toMatch(/on conflict|where not exists/);
  });
  it('uses synthetic demo accounts only and never switches fees on', () => {
    const emails = code.match(/[\w.+-]+@[\w.-]+/g) ?? [];
    expect(emails.length).toBeGreaterThan(0);
    for (const email of emails) expect(email).toMatch(/^demo\.[a-z.]+@(example\.test|students\.algorithmics\.invalid)$/);
    expect(code).not.toMatch(/fee_private\.(settings|finance_admins)/);
    expect(code).not.toMatch(/\+66(?!00000000)/);
  });
  it('covers each filled admin state named in the task', () => {
    for (const marker of [
      "'Demo Shared Room Class 1'", "'Demo Shared Room Class 2'", 'room_share_requested', // one room, two classes
      "'Demo Course No Lessons'", "'Demo No Lessons Class'", // a course with no lessons
      'public.teaching_logs', "'submitted'", 'parent_feedback', 'public.activity_events', // clean + flagged reports
      'registration_private.requests', "'new'", "'in_review'", "'linked'", // queue
      'import_private.import_batches', "'sealed'", 'import_private.import_source_chunks', // import batch
      'public.audit_log', "'registration.linked'", "'import.upload_sealed'", // audit
      'fee_private.prices', 'fee_private.charges', 'fee_private.receipts', // fee rows
    ]) expect(code, marker).toContain(marker);
  });
});
