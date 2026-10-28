import { describe, expect, it, vi } from 'vitest';
import { auditRecord } from './auditRecord';
import { focusAuditAccount } from './auditAccountFocus';
import type { OpsData } from './useOps';
const data = {
  profiles: [{ id: 't', display_name: 'Demo Teacher', status: 'frozen', org_id: 'org' }, { id: 'p', display_name: 'ผู้ปกครองตัวอย่าง', status: 'active', org_id: 'org' }, { id: 's', display_name: 'Demo Pupil', status: 'active', org_id: 'org' }],
  user_roles: [{ user_id: 't', role: 'teacher', org_id: 'org' }, { user_id: 'p', role: 'parent', org_id: 'org' }],
  student_profiles: [{ user_id: 's' }], class_members: [{ student_id: 's', class_id: 'c' }],
  classes: [{ id: 'c', name: 'Demo Class' }], sessions: [{ id: 'meeting', class_id: 'c', starts_at: '2026-10-16T06:00:00Z' }],
  teaching_logs: [{ id: 'report&1', session_id: 'meeting' }], rooms: [],
} as unknown as OpsData;
const record = (entity: string, entity_id: string, locale: 'en' | 'th' = 'en', fixture = data) => auditRecord({ entity, entity_id }, fixture, locale, 'admin', 'org');
describe('audit record destinations', () => {
  it('targets the existing report picker with the report ID, not meeting ID', () => {
    expect(record('teaching_logs', 'report&1')).toMatchObject({ href: '/admin/logs?report=report%261' });
    expect(record('teaching_logs', 'report&1')!.label).toContain('Demo Class');
    expect(record('teaching_logs', 'report&1', 'th')!.label).not.toBe(record('teaching_logs', 'report&1')!.label);
  });
  it('names accounts and selects their actual destination, including frozen teachers', () => {
    expect(record('profiles', 't')).toEqual({ label: 'Demo Teacher', href: '/admin/classes?account=t#staff-accounts' });
    expect(record('profiles', 'p', 'th')).toEqual({ label: 'ผู้ปกครองตัวอย่าง', href: '/admin/classes?account=p#families' });
    expect(auditRecord({ entity: 'profiles', entity_id: 'p' }, data, 'th', 'admin', 'org', true)).toEqual({ label: 'ผู้ปกครองตัวอย่าง', href: '/admin/families?account=p' });
    expect(record('profiles', 's')).toEqual({ label: 'Demo Pupil', href: '/admin/classes?class=c&account=s#accounts' });
  });
  it.each(['profiles', 'teaching_logs'])('does not link missing/deleted %s or invent a target from snapshots', entity => {
    expect(record(entity, 'gone')).toMatchObject({ label: expect.stringContaining('gone · Record unavailable') });
    expect(record(entity, 'gone')).not.toHaveProperty('href');
    expect(record(entity, 'gone', 'th')!.label).toContain('ไม่สามารถเปิดรายการนี้ได้');
    expect(record(entity, '')).not.toHaveProperty('href');
  });
  it('keeps unsupported and role-excluded accounts identifiable but unlinked', () => {
    const fixture = { ...data, user_roles: [], class_members: [] };
    expect(record('profiles', 't', 'en', fixture)).toEqual({ label: 'Demo Teacher · Record unavailable' });
    expect(auditRecord({ entity: 'profiles', entity_id: 'p' }, data, 'en', 'p', 'org')).not.toHaveProperty('href');
    expect(auditRecord({ entity: 'profiles', entity_id: 'p' }, data, 'en', 'admin', 'elsewhere')).not.toHaveProperty('href');
  });
  it('does not link a pupil whose only class no longer exposes People', () => {
    const fixture = { ...data, classes: [{ ...data.classes[0], declined_at: '2026-10-01' }] };
    expect(record('profiles', 's', 'en', fixture)).toEqual({ label: 'Demo Pupil · Record unavailable' });
  });
  it('keeps a known report identifiable when its meeting details are unavailable', () => {
    expect(record('teaching_logs', 'report&1', 'en', { ...data, sessions: [] })).toEqual({ label: 'Teaching report · report&1', href: '/admin/logs?report=report%261' });
  });
  it('preserves classes and sessions and ignores unrelated entity IDs', () => {
    expect(record('classes', 'c')).toEqual({ label: 'Demo Class', href: '/admin/classes?class=c' });
    expect(record('sessions', 'meeting')).toEqual(record('classes', 'c'));
    expect(record('sessions', 'gone')).toBeNull();
    expect(record('rooms', 't')).toBeNull();
  });
});
describe('audit account reveal', () => {
  it('opens existing details, focuses and scrolls the exact rendered row', () => {
    const parent = { tagName: 'DETAILS', parentElement: null, hidden: false, setAttribute: vi.fn() };
    const row = { parentElement: parent, hidden: false, focus: vi.fn(), scrollIntoView: vi.fn() };
    const getElementById = vi.fn(() => row as unknown as HTMLElement);
    expect(focusAuditAccount('t', { getElementById })).toBe(true);
    expect(getElementById).toHaveBeenCalledWith('account-t');
    expect(parent.setAttribute).toHaveBeenCalledWith('open', ''); expect(row.focus).toHaveBeenCalledOnce(); expect(row.scrollIntoView).toHaveBeenCalledOnce();
  });
  it('never reveals a hidden role/view or focuses a missing row', () => {
    const focus = vi.fn();
    expect(focusAuditAccount('gone', { getElementById: () => null })).toBe(false);
    expect(focusAuditAccount('t', { getElementById: () => ({ hidden: false, parentElement: { hidden: true }, focus }) as unknown as HTMLElement })).toBe(false);
    expect(focus).not.toHaveBeenCalled();
  });
});
