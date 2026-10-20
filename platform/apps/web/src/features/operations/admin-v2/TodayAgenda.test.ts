import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';
import { TodayAgenda } from './TodayAgenda';
import type { OpsData } from '../useOps';

const data = { rooms: [{ id: 'r', name: 'SY1' }], profiles: [{ id: 't', display_name: 'Demo Teacher' }],
  classes: [{ id: 'c', class_code: 'ALG-1', name: 'NAME_CANARY' }] } as unknown as OpsData;
const meeting = { id: 's', class_id: 'c', room_id: 'r', teacher_id: 't', status: 'cancelled',
  starts_at: '2026-10-24T10:00:00+07:00', ends_at: '2026-10-24T11:30:00+07:00' };
const render = (sessions: typeof meeting[]) => renderToStaticMarkup(createElement(MemoryRouter, null,
  createElement(TodayAgenda, { sessions, data, locale: 'en' })));
it('retains cancellation, real assignment and start/end times', () => {
  const html = render([meeting]);
  for (const value of ['ALG-1', 'Demo Teacher', 'SY1', 'Cancelled', 'Starts', 'Ends', meeting.starts_at, meeting.ends_at]) expect(html).toContain(value);
  expect(html).not.toContain('NAME_CANARY');
  expect(html).toContain('/admin/calendar?class=c');
});
it.each(['en', 'th'] as const)('never falls back to a class name in %s', locale => {
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(TodayAgenda, {
    sessions: [meeting], data: { ...data, classes: [{ id: 'c', name: 'NAME_CANARY' }] }, locale,
  })));
  expect(html).not.toContain('NAME_CANARY');
  expect(html).toContain('admin-today-class');
});
it('states missing assignments without inventing them', () => {
  const html = render([{ ...meeting, room_id: 'missing', teacher_id: 'missing' }]);
  expect(html).toContain('Room not assigned');
  expect(html).toContain('Teacher not assigned');
  expect(render([])).not.toContain('<ol');
});
it('uses an opaque class reference when a stored code is missing', () => {
  const id='70000000-0000-0000-0000-000000000123';
  const html=renderToStaticMarkup(createElement(MemoryRouter,null,createElement(TodayAgenda,{
    sessions:[{...meeting,class_id:id}],data:{...data,classes:[{id,name:'NAME_CANARY'}]},locale:'en',
  })));
  expect(html).toContain('C-00000123');
  expect(html).not.toContain('NAME_CANARY');
});
