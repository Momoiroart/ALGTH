import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { WeekCalendar, type WeekCalendarProps } from './WeekCalendar';

// "Rooms used" counts every room of the school, so only an admin may see it (Relief 8 Oct 22:44 P3).
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const rooms = [1, 2, 3, 4, 5].map(n => ({ id: uuid(300 + n), name: `SY${n}`, branch: 'Samyan', active: true }));
const sessions = rooms.map((room, n) => ({ id: uuid(1 + n), class_id: uuid(100 + n), teacher_id: uuid(200 + n), room_id: room.id,
  starts_at: '2026-10-10T10:00:00+07:00', ends_at: '2026-10-10T11:30:00+07:00', status: 'scheduled' }));
const props = (roomUse: boolean): WeekCalendarProps => ({
  sessions, rooms, classes: sessions.map((s, n) => ({ id: s.class_id, code: `QA-${n}`, status: 'active' })),
  profiles: sessions.map(s => ({ id: s.teacher_id, display_name: `Demo teacher ${s.teacher_id.slice(-3)}` })),
  selectedDate: '2026-10-10', locale: 'en', filters: {}, onFilters: vi.fn(), onDate: vi.fn(), onOpenDay: vi.fn(), onSelect: vi.fn(),
  dayOnly: true, roomUse,
});

describe('rooms-used numbers are admin-only', () => {
  it('a crowded day in Day view shows room lanes to everyone, and the rooms-used lane only with roomUse', () => {
    const teacher = renderToStaticMarkup(createElement(WeekCalendar, props(false)));
    const admin = renderToStaticMarkup(createElement(WeekCalendar, props(true)));
    expect(teacher).toContain('week-lane-label');
    expect(teacher).not.toContain('week-use-lane');
    expect(teacher).not.toContain('week-use-chip');
    expect(admin).toContain('week-use-lane');
    expect(admin).toContain('Samyan 5/5 full');
  });

  it('the calendar tab passes roomUse only for an admin, in Week and in Day', () => {
    const tab = readFileSync(new URL('./CalendarTab.tsx', import.meta.url), 'utf8');
    expect(tab.match(/roomUse=\{[^}]*\}/g)).toEqual(['roomUse={admin}', 'roomUse={admin}']);
  });

  it("a teacher's urgent-class picker counts only the meetings that teacher teaches (Relief 22:44 H)", () => {
    const logs = readFileSync(new URL('./LogsTab.tsx', import.meta.url), 'utf8');
    expect(logs).toContain('sessions={admin ? data.sessions : data.sessions.filter(s => s.teacher_id === me)}');
  });
});
