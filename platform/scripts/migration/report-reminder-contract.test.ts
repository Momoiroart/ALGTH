import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Card 13 builder source contract (20261027010000): the Copy reminder switch is owner SQL only, like history_enabled.
// It does not execute SQL; Relief owns the pgTAP cases (report_reminder.test.sql, ops_switches.test.sql).
const directory = new URL('../../supabase/migrations/', import.meta.url);
const read = (name: string) => readFileSync(new URL(name, directory), 'utf8').replace(/\r\n/g, '\n');
const all = readdirSync(directory).filter(name => name.endsWith('.sql')).sort().map(read).join('\n').replace(/--[^\n]*/g, '');

describe('report reminder switch (static contract, not DB evidence)', () => {
  it('adds the switch off by default, and no migration, function or grant can set it', () => {
    expect(all).toContain('alter table public.ops_settings add column report_reminder_enabled boolean not null default false;');
    expect(all).not.toMatch(/\bset\b[^;]*\breport_reminder_enabled\s*=|insert into public\.ops_settings\s*\([^)]*report_reminder_enabled/);
    expect(all).not.toMatch(/grant (?:all|[a-z, ]*(?:insert|update|delete))[a-z, ]* on (?:table )?public\.ops_settings/);
  });
});
