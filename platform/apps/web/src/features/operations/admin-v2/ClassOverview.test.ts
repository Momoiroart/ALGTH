import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ profile: { org_id: 'org' }, session: { user: { id: 'admin' } }, locale: 'en', roles: ['admin'] }));
vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => auth }));
vi.mock('../../../lib/backend-client', () => ({ getSupabaseClient: async () => { throw new Error('no reads in a render test'); } }));

import { ClassOverview, initialOf, type ClassOverviewProps } from './ClassOverview';
import type { SetupPupil } from './classSetupModel';
import type { OpsData } from '../useOps';

const pupils: SetupPupil[] = [
  { id: 'a', name: 'Demo Pupil A', username: 'demo.pupil.a', login: 'signedIn', parents: ['Demo Parent A'], hasVerifiedParent: true },
  { id: 'b', name: 'Demo Pupil B', username: 'demo.pupil.b', login: 'firstPassword', parents: [] },
  { id: 'r', name: 'Demo Pupil C', username: null, login: 'noLogin', parents: [] },
];
const data = {
  courses: [{ id: 'course', title: { en: 'HKICO Python', th: 'HKICO Python' } }], class_courses: [{ class_id: 'c1', course_id: 'course' }],
  rooms: [], operational_courses: [], pay_rates: [],
} as unknown as OpsData;
const props = (extra: Partial<ClassOverviewProps> = {}): ClassOverviewProps => ({
  data, row: { id: 'c1', weekly_pattern: [] }, locale: 'en', today: '2026-11-20', algonova: false,
  state: { setup: { steps: [], next: 'parents', left: 1 }, pupils, hasRoom: false, hasWeekly: false, targetOf: () => null },
  pupilsId: 'pupils', detailsId: 'details', highlightPupil: 'b',
  addWays: ['existing', 'noLogin', 'accounts'], adding: null, onAdd: () => {}, addForm: null, canManage: true, canLinkParent: true,
  onNewPassword: () => {}, onLinkParent: () => {}, askView: () => null,
  lessons: [{ id: 'l1' }, { id: 'l2' }], lessonsGiven: 1, onGiveLessons: () => {},
  teacherName: 'Demo Teacher A', editing: null, onEdit: () => {}, teacherForm: null, courseForm: null, settingsForm: null, onChangeTimes: () => {},
  ...extra,
});
const render = (extra: Partial<ClassOverviewProps> = {}) => renderToStaticMarkup(createElement(QueryClientProvider,
  { client: new QueryClient(), children: createElement(ClassOverview, props(extra)) }));
const buttons = (html: string) => [...html.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map(m => m[1].replace(/<[^>]+>/g, '').trim());

describe('class Overview (T1 P4·C, target P4C-target class page)', () => {
  it('shows the three cards of the target: pupils and parents, lessons, class details', () => {
    const html = render();
    expect(html).toContain('Pupils and parents');
    expect(html).toContain('3 pupils · 1 parent linked');
    expect(html).toContain('>Lessons<');
    expect(html).toContain('1 of 2 lessons given');
    expect(html).toContain('Class details');
    expect(html).toContain('Demo Teacher A');
    expect(html).toContain('HKICO Python');
    expect(html).toContain('No weekly time yet');
  });

  it('every action is a labelled button (no plain-text action), each named for what it does', () => {
    const labels = buttons(render());
    expect(labels.every(Boolean)).toBe(true);
    expect(labels).toEqual(expect.arrayContaining([
      'Add a pupil at the school', 'Make a new pupil account', 'Add a pupil without a login',
      'New first password', 'Link another parent', 'Create and link parent account',
      'Give or change lessons', 'Change teacher', 'Change times', 'Change course',
    ]));
  });

  it('pupil rows: sign-in state, a linked parent by name only (no email, no trailing dot), the missing parent in to-do words', () => {
    const html = render();
    expect(html).toContain('First password not used yet');
    expect(html).toContain('Signed in');
    expect(html).toContain('Demo Parent A');
    expect(html).not.toMatch(/Demo Parent A ·/);
    const current = props().state;
    if (current === 'loading') throw new Error('fixture');
    const unnamed = render({ state: { ...current, pupils: [{ ...pupils[0], parents: [] }] } });
    expect(unnamed).toContain('Parent linked');
    expect(unnamed).toContain('Link another parent');
    expect(unnamed).not.toContain('No parent linked yet, so nobody at home can see this pupil');
    expect(html).toContain('No parent linked yet');
    // The pupil the band's Next leads to is ringed.
    expect(html).toMatch(/data-highlight="true"[^>]*data-missing/);
  });

  it('a pupil with no login has no parent button; it says why in plain words', () => {
    const html = render();
    expect(html).toContain('does not sign in here');
    expect(buttons(html).filter(l => l === 'Create and link parent account')).toHaveLength(1);
  });

  it('a viewer who cannot manage accounts sees no add, password or parent buttons', () => {
    const labels = buttons(render({ canManage: false }));
    expect(labels).not.toContain('Add a pupil at the school');
    expect(labels).not.toContain('New first password');
    expect(labels).not.toContain('Create and link parent account');
    expect(labels).not.toContain('Change teacher');
  });

  // Owner #11777 Q6 a: a teacher may manage pupils but only an admin makes or links parents; the row says who to ask.
  it('without the admin right to link parents, the row shows the parent state and who to ask, with no parent button', () => {
    const html = render({ canLinkParent: false });
    expect(buttons(html)).not.toContain('Create and link parent account');
    expect(buttons(html)).not.toContain('Link another parent');
    expect(html).toContain('An admin links parents.');
    expect(html).toContain('Demo Parent A');
  });

  it('while the parent links load, the pupils card says it is loading and lists no rows', () => {
    const html = render({ state: 'loading' });
    expect(html).toContain('Loading pupils and parents');
    expect(html).not.toContain('Demo Pupil A');
  });

  it('an open add way shows its form with a Close button; an open editor shows its title and Close', () => {
    expect(render({ adding: 'existing', addForm: createElement('p', null, 'ADD-FORM') })).toMatch(/Add a pupil at the school[\s\S]*ADD-FORM[\s\S]*Close/);
    expect(render({ editing: 'teacher', teacherForm: createElement('p', null, 'TEACHER-FORM') })).toMatch(/Change teacher[\s\S]*TEACHER-FORM[\s\S]*Close/);
    expect(render({ editing: 'settings', settingsForm: createElement('p', null, 'SETTINGS-FORM') })).toMatch(/Edit all class settings[\s\S]*SETTINGS-FORM[\s\S]*Close/);
  });

  it('Thai words come from the Thai file and match the target', () => {
    const html = render({ locale: 'th' });
    expect(html).toContain('นักเรียนและผู้ปกครอง');
    expect(html).toContain('สร้างบัญชีผู้ปกครองและเชื่อม');
    expect(html).toContain('เปิดให้แล้ว 1 จาก 2 บท');
    expect(html).toContain('ข้อมูลคลาส');
  });

  // Owner #11777 Q3 a: invite codes are retired. An old invite still open is not a parent: the row offers the one-step
  // account, with no invite words (EN + TH).
  it('a pupil with an old open invite is offered the one-step parent account, with no invite words (EN + TH)', () => {
    const invited = [{ ...pupils[1], invited: true as const }, pupils[0], pupils[2]];
    const state = { setup: { steps: [], next: 'parents' as const, left: 1 }, pupils: invited, hasRoom: false, hasWeekly: false, targetOf: () => null };
    const html = render({ state, canLinkParent: true });
    expect(html).not.toContain('Invite sent');
    expect(html).not.toContain('invite code');
    expect(html).toContain('No parent linked yet');
    expect(buttons(html)).toContain('Create and link parent account');
    const th = render({ state, locale: 'th', canLinkParent: true });
    expect(th).not.toContain('ส่งคำเชิญ');
    expect(buttons(th)).toContain('สร้างบัญชีผู้ปกครองและเชื่อม');
  });

  it('badge letter skips a Thai leading vowel', () => {
    expect(initialOf('demo')).toBe('D');
    expect(initialOf('เด็กชาย')).toBe('ด');
    expect(initialOf('')).toBe('?');
  });
});
