import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../auth/AuthProvider';
import { LogForm } from './LogsTab';
import type { OpsData } from './useOps';

// Exercise the actual form's initial render with persisted server records, not a replica model.
describe('saved teaching log form', () => {
  const existing = { id: 'log', updated_at: 'saved', status: 'draft', guests: 2, lessons: ['find-the-platform'], note: 'Synthetic note' };
  const data = {
    classes: [{ id: 'class', needs_admin_review: false }],
    class_members: [{ class_id: 'class', student_id: 'present', joined_at: '1999-01-01T00:00:00Z' }, { class_id: 'class', student_id: 'absent', joined_at: '1999-01-01T00:00:00Z' }],
    attendance: [{ log_id: 'log', student_id: 'present', present: true }, { log_id: 'log', student_id: 'absent', present: false }],
    profiles: [{ id: 'present', display_name: 'Demo Present' }, { id: 'absent', display_name: 'Demo Absent' }],
  } as unknown as OpsData;
  const render = (log = existing) => renderToStaticMarkup(createElement(AuthProvider, { locale: 'en', children:
    createElement(LogForm, { session: { id: 'session', class_id: 'class', ends_at: '1999-01-02T04:00:00Z' }, data, existing: log, title: 'Synthetic class', run: async () => true }) }));
  it('restores each saved attendance state rather than clearing the roster', () => {
    const html = render();
    expect(html).toMatch(/name="present"[^>]*checked=""[^>]*value="present"/);
    const absent = html.match(/<input[^>]*value="absent"[^>]*>/)?.[0];
    expect(absent).toBeDefined();
    expect(absent).not.toContain('checked');
  });
  it('restores the explicit guest count and existing lesson/note content', () => {
    const html = render();
    expect(html).toMatch(/name="guests"[^>]*value="2"/);
    expect(html).toContain('find-the-platform');
    expect(html).toContain('Synthetic note');
    // Optional local Owner evidence uses markup from the actual component, with synthetic records.
    if (process.env.OPS_REVIEW_DIR) {
      mkdirSync(process.env.OPS_REVIEW_DIR,{recursive:true});
      const css=readFileSync(new URL('./operations.css',import.meta.url),'utf8');
      writeFileSync(join(process.env.OPS_REVIEW_DIR,'saved-draft.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Saved draft rendering</title><style>:root{--ink:#231438;--muted:#6b6180;--accent:#663bc4;--line:#e4def0;--paper:#fff;--soft:#f3effb;--surface:#fff;font:16px system-ui}body{margin:24px;background:#faf8fe}main{max-width:900px;margin:auto}button,input,textarea{font:inherit}input,textarea{box-sizing:border-box;max-width:100%}${css}</style><main><a href="index.html">Review results</a><h1>Saved teaching draft</h1><p>Actual form rendering with synthetic records. Open the summary below: Demo Present should be checked, Demo Absent unchecked, guests2. Preview only: saving requires the pending operations integration.</p>${html}</main></html>`);
    }
  });
});
