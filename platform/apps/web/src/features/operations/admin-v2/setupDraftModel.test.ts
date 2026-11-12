import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SetupDraftsCard } from './SetupDraftsCard';
import { parseSetupDrafts, setupDraftPayload, setupDraftSavedAt, setupDraftTitle } from './setupDraftModel';

const schedule = { startDate: '2026-11-07', weekdays: [6], weeks: 4, time: '10:30', minutes: 90, roomId: '' };
const fields = { name: 'Python Start', teacher: '', platform: 'ours', code: 'py-start', branch: 'Samyan', chosenDates: true };
const pupil = { row_id: 'r1', display_name: 'Pupil A', username: 'pupil.a', parent_email: 'family@example.test' };
const id = '87163000-0000-4000-8000-000000000001';

describe('saved setup drafts (O35 part 3)', () => {
  it('sends only the listed fields: no password and no family tick ever leaves the page', () => {
    const payload = setupDraftPayload({ ...fields, consent: true } as typeof fields,
      schedule, [{ ...pupil, temporary_password: 'secret', parent_password: 'secret' } as typeof pupil]);
    expect(JSON.stringify(payload)).not.toMatch(/password|secret|consent/i);
    expect(payload.pupils).toEqual([pupil]);
    expect(payload).toMatchObject({ name: 'Python Start', code: 'py-start', chosenDates: true, schedule });
  });
  it('keeps at most 25 pupil rows', () => {
    expect(setupDraftPayload(fields, schedule, Array.from({ length: 30 }, (_, n) => ({ ...pupil, row_id: `r${n}` }))).pupils).toHaveLength(25);
  });
  it('reads the server list and skips anything malformed', () => {
    const good = { id, step: 2, saved_at: '2026-10-29T11:40:00Z', payload: setupDraftPayload(fields, schedule, [pupil]) };
    const drafts = parseSetupDrafts([good, { ...good, id: 'x' }, { ...good, step: 4 }, { ...good, saved_at: 'never' },
      { ...good, payload: { ...good.payload, name: ' ' } }, { ...good, payload: { ...good.payload, schedule: { time: '10:30' } } }, null, 'x']);
    expect(drafts).toHaveLength(1);
    expect(drafts[0]).toMatchObject({ id, step: 2, savedAt: good.saved_at, payload: good.payload });
    expect(parseSetupDrafts(null)).toEqual([]);
    expect(parseSetupDrafts({ id })).toEqual([]);
  });
  it('reads back a password key from the server as nothing', () => {
    const [draft] = parseSetupDrafts([{ id, step: 1, saved_at: '2026-10-29T11:40:00Z', payload: { ...setupDraftPayload(fields, schedule, []), pupils: [{ ...pupil, temporary_password: 'secret' }] } }]);
    expect(JSON.stringify(draft)).not.toContain('secret');
  });
  it('titles a draft with its class name, day and time, in English and Thai', () => {
    const [draft] = parseSetupDrafts([{ id, step: 2, saved_at: '2026-10-29T11:40:00Z', payload: setupDraftPayload(fields, schedule, []) }]);
    expect(setupDraftTitle(draft, 'en')).toBe('Python Start · Sat 10:30');
    expect(setupDraftTitle(draft, 'th')).toBe('Python Start · ส. 10:30');
    expect(setupDraftTitle({ ...draft, payload: { ...draft.payload, chosenDates: false } }, 'en')).toBe('Python Start');

    const singleSchedule = { mode: 'single' as const, startDate: '2026-11-20', weekdays: [], weeks: 1, time: '14:00', minutes: 120, roomId: '' };
    const [singleDraft] = parseSetupDrafts([{ id, step: 1, saved_at: '2026-10-29T11:40:00Z', payload: setupDraftPayload(fields, singleSchedule, []) }]);
    expect(setupDraftTitle(singleDraft, 'en')).toBe('Python Start · 2026-11-20 14:00');

    const intensiveSchedule = { mode: 'intensive' as const, startDate: '2026-12-01', intensiveDays: 5, sessionsPerDay: 2, weekdays: [], weeks: 1, time: '10:00', minutes: 90, roomId: '' };
    const [intensiveDraft] = parseSetupDrafts([{ id, step: 1, saved_at: '2026-10-29T11:40:00Z', payload: setupDraftPayload(fields, intensiveSchedule, []) }]);
    expect(setupDraftTitle(intensiveDraft, 'en')).toBe('Python Start · 5d 10:00');

    const customSchedule = { mode: 'custom' as const, startDate: '2026-11-15', weekdays: [], weeks: 1, time: '10:00', minutes: 90, roomId: '', customSlots: [{ day: '2026-11-15', time: '10:00', minutes: 90 }, { day: '2026-11-18', time: '16:00', minutes: 60 }] };
    const [customDraft] = parseSetupDrafts([{ id, step: 1, saved_at: '2026-10-29T11:40:00Z', payload: setupDraftPayload(fields, customSchedule, []) }]);
    expect(setupDraftTitle(customDraft, 'en')).toBe('Python Start · 2 slots');
  });
  it('lists each unfinished setup with its step, Resume, Delete draft and the 14-day note', () => {
    const [draft] = parseSetupDrafts([{ id, step: 2, saved_at: '2026-10-29T11:40:00Z', payload: setupDraftPayload(fields, schedule, []) }]);
    const card = (locale: 'en' | 'th') => renderToStaticMarkup(createElement(SetupDraftsCard, { drafts: [draft], locale, steps: 4, onResume: () => {}, onDelete: async () => true }));
    expect(card('en')).toMatch(/1 setup not finished.*Python Start · Sat 10:30<\/strong> · step 3 of 4 · saved .*Resume.*Delete draft.*Drafts are deleted after 14 days\./);
    expect(card('th')).toMatch(/มีการตั้งค่าคลาสที่ยังไม่เสร็จ 1 รายการ.*ขั้นที่ 3 จาก 4 · บันทึก .*ทำต่อ.*ลบฉบับร่าง.*ฉบับร่างจะถูกลบหลัง 14 วัน/);
    expect(renderToStaticMarkup(createElement(SetupDraftsCard, { drafts: [], locale: 'en', steps: 4, onResume: () => {}, onDelete: async () => true }))).toBe('');
  });
  it('shows the saved time in Bangkok, with the date when not today', () => {
    const now = new Date('2026-10-29T12:00:00Z');
    expect(setupDraftSavedAt('2026-10-29T11:40:00Z', 'en', now)).toBe('18:40');
    expect(setupDraftSavedAt('2026-10-28T11:40:00Z', 'en', now)).toBe('28 Oct 18:40');
  });
});
