import { describe, expect, it } from 'vitest';
import { classSetup, classSetupFacts, setupPupils, type ClassSetupFacts } from './classSetupModel';

const facts = (extra: Partial<ClassSetupFacts> = {}): ClassSetupFacts =>
  ({ algonova: false, lessons: 12, lessonsOpen: 12, pupils: 2, pupilsWithLogin: 2, pupilsWithParent: 2, teacher: true, meetings: 4, ...extra });

describe('class page status band (P4·C)', () => {
  it('names the four steps in order; all done = nothing next', () => {
    const setup = classSetup(facts());
    expect(setup.steps.map(s => s.key)).toEqual(['lessons', 'pupils', 'parents', 'details']);
    expect(setup).toMatchObject({ next: null, left: 0 });
  });

  it('target picture: 1 of 2 parents linked = 1 thing left, Next = parents', () => {
    const setup = classSetup(facts({ pupilsWithParent: 1 }));
    expect(setup).toMatchObject({ next: 'parents', left: 1 });
    expect(setup.steps.find(s => s.key === 'parents')).toEqual({ key: 'parents', state: 'todo', done: 1, total: 2 });
  });

  it('just after Create: lessons not given yet, no pupils; parents wait for pupils and are never the Next step', () => {
    const setup = classSetup(facts({ lessonsOpen: 0, pupils: 0, pupilsWithLogin: 0, pupilsWithParent: 0 }));
    expect(setup.steps.map(s => s.state)).toEqual(['todo', 'todo', 'waiting', 'done']);
    expect(setup).toMatchObject({ next: 'lessons', left: 3 });
    expect(classSetup(facts({ pupils: 0, pupilsWithLogin: 0, pupilsWithParent: 0 })).next).toBe('pupils');
  });

  it('parents count only pupils who sign in: a no-login or paused pupil never blocks "ready"', () => {
    // 3 pupils, 2 sign in, both linked: done although the third has no parent.
    expect(classSetup(facts({ pupils: 3, pupilsWithLogin: 2, pupilsWithParent: 2 }))).toMatchObject({ next: null, left: 0 });
    expect(classSetup(facts({ pupils: 3, pupilsWithLogin: 2, pupilsWithParent: 1 })).steps.find(s => s.key === 'parents'))
      .toEqual({ key: 'parents', state: 'todo', done: 1, total: 2 });
    // Nobody signs in here (e.g. pupils without a login): no parent to link, the step is done and says why.
    expect(classSetup(facts({ pupils: 2, pupilsWithLogin: 0, pupilsWithParent: 0 })).steps.find(s => s.key === 'parents'))
      .toEqual({ key: 'parents', state: 'done', done: 0, total: 0, note: 'noLogin' });
  });

  it('an Algonova class has no Lessons step', () => {
    expect(classSetup(facts({ algonova: true, lessons: 0, lessonsOpen: 0 })).steps.map(s => s.key)).toEqual(['pupils', 'parents', 'details']);
  });

  it('details need a teacher and at least one meeting', () => {
    expect(classSetup(facts({ teacher: false })).next).toBe('details');
    expect(classSetup(facts({ meetings: 0 })).next).toBe('details');
  });
});

describe('pupil rows', () => {
  const rows = {
    class_members: [{ class_id: 'c1', student_id: 'b' }, { class_id: 'c1', student_id: 'a' }, { class_id: 'c1', student_id: 'r' },
      { class_id: 'c1', student_id: 'z' }, { class_id: 'c2', student_id: 'x' }],
    student_profiles: [{ user_id: 'a', username: 'demo.pupil.a', must_change_password: false }, { user_id: 'b', username: 'demo.pupil.b', must_change_password: true },
      { user_id: 'z', username: 'demo.pupil.z', must_change_password: false }],
    profiles: [{ id: 'a', display_name: 'Demo Pupil A', status: 'active' }, { id: 'b', display_name: 'Demo Pupil B', status: 'active' },
      { id: 'r', display_name: 'Demo Pupil C', status: 'roster_only' }, { id: 'z', display_name: 'Demo Pupil D', status: 'frozen' },
      { id: 'p', display_name: 'Demo Parent A', status: 'active' }],
  };
  const links = [{ guardian_id: 'p', student_id: 'a', verified_at: '2026-12-07' }];

  it('lists only this class, by name, with sign-in state and parents', () => {
    expect(setupPupils('c1', rows, links)).toEqual([
      { id: 'a', name: 'Demo Pupil A', username: 'demo.pupil.a', login: 'signedIn', parents: ['Demo Parent A'], hasVerifiedParent: true },
      { id: 'b', name: 'Demo Pupil B', username: 'demo.pupil.b', login: 'firstPassword', parents: [] },
      { id: 'r', name: 'Demo Pupil C', username: null, login: 'noLogin', parents: [] },
      { id: 'z', name: 'Demo Pupil D', username: 'demo.pupil.z', login: 'paused', parents: [] },
    ]);
  });

  // P4·C review 4: a pupil with an open parent invite is marked, so the row says the invite is waiting after a reload.
  it('marks the pupils of this class who have an open parent invite, and no one else', () => {
    const pupils = setupPupils('c1', rows, links, ['b', 'x']);
    expect(pupils.find(p => p.id === 'b')).toMatchObject({ invited: true, parents: [] });
    expect(pupils.filter(p => p.invited).map(p => p.id)).toEqual(['b']);
    expect(setupPupils('c1', rows, links).some(p => p.invited)).toBe(false);
  });

  it('does not wait for a profile name to count a verified link', () => {
    const pupils = setupPupils('c1', rows, [{ guardian_id: 'new', student_id: 'b', verified_at: '2026-12-07' },
      { guardian_id: 'p', student_id: 'a', verified_at: null }]);
    expect(pupils.find(p => p.id === 'b')).toMatchObject({ parents: [], hasVerifiedParent: true });
    const named = setupPupils('c1', rows, [{ guardian_id: 'new', student_id: 'b', verified_at: '2026-12-07', parent_contacts: { display_name: 'Khun Synthetic' } }]);
    expect(named.find(p => p.id === 'b')?.parents).toEqual(['Khun Synthetic']);
    expect(pupils.find(p => p.id === 'a')?.hasVerifiedParent).toBeUndefined();
  });

  it('counts open lessons of this class only, and parents among pupils who sign in', () => {
    const pupils = setupPupils('c1', rows, links);
    const lessons = [{ id: 'l1' }, { id: 'l2' }, { id: 'l3' }];
    const access = [{ class_id: 'c1', lesson_id: 'l1', state: 'open' }, { class_id: 'c1', lesson_id: 'l2', state: 'locked' }, { class_id: 'c2', lesson_id: 'l3', state: 'open' }];
    expect(classSetupFacts('c1', { algonova: false, lessons, access, pupils, teacher: 't', meetings: 4 }))
      .toEqual({ algonova: false, lessons: 3, lessonsOpen: 1, pupils: 4, pupilsWithLogin: 2, pupilsWithParent: 1, teacher: true, meetings: 4 });
  });
});

describe('the one Next button', () => {
  it('goes to the section that does the step; parents land on the first pupil with none', async () => {
    const { setupTarget } = await import('./classSetupModel');
    const pupils = [{ id: 'a', name: 'A', username: 'a', login: 'signedIn' as const, parents: ['P'], hasVerifiedParent: true as const }, { id: 'b', name: 'B', username: 'b', login: 'firstPassword' as const, parents: [] }];
    expect(setupTarget('lessons', pupils)).toEqual({ hash: '#lesson-access' });
    expect(setupTarget('pupils', [])).toEqual({ hash: '#accounts' });
    expect(setupTarget('parents', pupils)).toEqual({ hash: '#accounts', pupil: 'b' });
    // A pupil with no login can never get a parent: Next skips them.
    expect(setupTarget('parents', [{ id: 'r', name: 'R', username: null, login: 'noLogin' as const, parents: [] }, ...pupils]))
      .toEqual({ hash: '#accounts', pupil: 'b' });
    expect(setupTarget('details', pupils)).toEqual({ hash: '#class-details' });
    expect(setupTarget(null, pupils)).toBeNull();
  });
});
