import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AUDIT_ACTION_KEYS, auditFallbackEn, auditFallbackTh } from '../../i18n/audit-actions';
import { auditActionLabel, auditEntityLabel } from './auditHistory';

const supabase = new URL('../../../../../supabase/', import.meta.url);
const prefixes = [...new Set(AUDIT_ACTION_KEYS.filter(key => key.includes('.')).map(key => key.split('.')[0]))];
// Settings stored under the same dotted naming; they are not audit actions.
const notActions = new Set(['history.erasing_person']);

function writtenActionKeys() {
  const pattern = new RegExp(`'((?:${prefixes.join('|')})\\.[a-z_]+)'`, 'g');
  const sources = [
    ...readdirSync(new URL('migrations/', supabase)).filter(name => name.endsWith('.sql')).map(name => readFileSync(new URL(`migrations/${name}`, supabase), 'utf8')),
    readFileSync(new URL('functions/_shared/handler.mjs', supabase), 'utf8'),
  ];
  const keys = new Set<string>();
  for (const text of sources) for (const match of text.matchAll(pattern)) if (!notActions.has(match[1])) keys.add(match[1]);
  return keys;
}

describe('audit action labels', () => {
  it('gives every known action key a plain EN and TH name, never the raw key or the generic fallback', () => {
    for (const key of AUDIT_ACTION_KEYS) {
      const en = auditActionLabel(key, 'en'), th = auditActionLabel(key, 'th');
      expect(en, key).toBeTruthy();
      expect(th, key).toBeTruthy();
      expect(en, key).not.toBe(key);
      expect(th, key).not.toBe(key);
      expect(en, key).not.toBe(auditFallbackEn.action);
      expect(th, key).not.toBe(auditFallbackTh.action);
      expect(th, key).toMatch(/[฀-๿]/);
    }
  });

  it('names the two keys the audit page showed raw', () => {
    expect(auditActionLabel('registration.linked', 'en')).toBe('Sign-up linked');
    expect(auditActionLabel('registration.linked', 'th')).toBe('เชื่อมใบสมัครแล้ว');
    expect(auditActionLabel('import.upload_sealed', 'en')).toBe('File upload finished');
    expect(auditActionLabel('import.upload_sealed', 'th')).toBe('อัปโหลดไฟล์เสร็จ');
  });

  it('keeps existing wording where a label already existed', () => {
    expect(auditActionLabel('update', 'en')).toBe('Updated');
    expect(auditActionLabel('session.edited', 'en')).toBe('Meeting changed');
    expect(auditActionLabel('teaching_log.approved', 'th')).toBe('อนุมัติรายงาน');
  });

  it('falls back to a humane generic name for unknown keys', () => {
    expect(auditActionLabel('mystery.thing_happened', 'en')).toBe('Other change');
    expect(auditActionLabel('mystery.thing_happened', 'th')).toBe('การเปลี่ยนแปลงอื่น');
    expect(auditEntityLabel('mystery_table', 'en')).toBe('Record');
    expect(auditEntityLabel('mystery_table', 'th')).toBe('รายการ');
  });

  it('names the record types the audit triggers write', () => {
    for (const entity of ['registrations', 'import_batches', 'payment_slips', 'fee_charges', 'fee_choices', 'fee_receipts', 'migration_runs', 'operational_courses', 'ops_settings', 'guardian_links', 'class_members', 'sheet_snapshots', 'sheet_sources', 'sessions', 'profiles']) {
      for (const locale of ['en', 'th'] as const) {
        const label = auditEntityLabel(entity, locale);
        expect(label, `${entity} ${locale}`).not.toBe(entity);
        expect(label, `${entity} ${locale}`).not.toBe((locale === 'en' ? auditFallbackEn : auditFallbackTh).entity);
      }
    }
  });

  it('lists every action key the database and edge functions write', () => {
    const known = new Set<string>(AUDIT_ACTION_KEYS);
    const missing = [...writtenActionKeys()].filter(key => !known.has(key)).sort();
    expect(missing).toEqual([]);
  });
});
