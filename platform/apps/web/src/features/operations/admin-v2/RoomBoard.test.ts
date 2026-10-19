import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RoomBoard } from './RoomBoard';
const input = { selectedDate: '2026-10-24', locale: 'en' as const,
  rooms: [{ id: 'room', name: 'SY1', branch: 'Samyan', colour: '#2563EB' }],
  profiles: [{ id: 'teacher', display_name: 'Demo Tutor' }],
  classes: [{ id: 'class', class_code: 'ALG-0001', name: 'Demo class' }],
  sessions: [{ id: 'session', room_id: 'room', teacher_id: 'teacher', class_id: 'class',
    starts_at: '2026-10-24T10:00:00+07:00', ends_at: '2026-10-24T11:00:00+07:00' }],
};
describe('room board presentation', () => {
  it('localizes branch text and names a mobile room only in its badge', () => {
    const html = renderToStaticMarkup(createElement(RoomBoard, { input: { ...input, locale: 'th' }, onSelect: () => {} }));
    expect(html).toContain('สามย่าน');
    expect(html).not.toContain('>Samyan<');
    const mobile = html.slice(html.indexOf('<ol class="admin-room-mobile"'));
    expect(mobile.match(/SY1/g)).toHaveLength(1);
  });
  it('names the class, teacher and time in keyboard-operable meeting buttons', () => {
    const html = renderToStaticMarkup(createElement(RoomBoard, { input, onSelect: () => {} }));
    for (const label of ['ALG-0001', 'Demo Tutor', '10:00', '11:00', 'Samyan', 'SY1']) expect(html).toContain(label);
    expect(html).toContain('type="button"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('room-colour-badge');
    expect(html).toContain('background-color:#2563EB');
    expect(html).toContain('18:00');
  });
  it('does not show stale meetings or claim an empty schedule on a failed load', () => {
    const html = renderToStaticMarkup(createElement(RoomBoard, { input, unavailableText: 'Loading failed', onSelect: () => {} }));
    expect(html).toContain('Loading failed');
    expect(html).not.toContain('ALG-0001');
    expect(html).not.toContain('No meetings match');
  });
});
