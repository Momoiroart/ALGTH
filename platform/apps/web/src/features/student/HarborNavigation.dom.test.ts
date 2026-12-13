// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, createElement as h, Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router';
import { expect, it, vi } from 'vitest';
import * as auth from '../auth/AuthProvider';
import * as courseMap from './courseMap';
import * as highlights from './highlights';
import { HarborNavigation } from './HarborNavigation';
import { StudentHome } from './StudentHome';
import type { CourseMap, MapLesson } from './courseMapModel';

it('opens the compact route list and restores trigger focus when Escape closes it', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    act(() => root.render(h(HarborNavigation, {
      label: 'Main navigation',
      currentLabel: 'Harbor',
      children: h(Fragment, null,
        h('a', { href: '/learn?class=class-a', 'aria-current': 'page' }, 'Harbor'),
        h('a', { href: '/learn/courses?class=class-a' }, 'Learn'),
      ),
    })));
    const trigger = host.querySelector('button')!;
    const links = host.querySelector('nav')!;
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBe(links.id);

    act(() => trigger.click());
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(links.hasAttribute('data-open')).toBe(true);

    const first = links.querySelector('a')!;
    act(() => first.focus());
    expect(document.activeElement).toBe(first);
    act(() => { first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(links.hasAttribute('data-open')).toBe(false);
    expect(document.activeElement).toBe(trigger);
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});

it('highlights Harbor only on /learn and Lessons on /learn/courses (no stuck Harbor aria-current)', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const app = readFileSync(join(__dirname, '../../PlatformApp.tsx'), 'utf8');
  expect(app).toContain('const questPickerRoute = /^\\/learn\\/courses/i.test(location.pathname)');
  expect(app).toContain("&& new URLSearchParams(location.search).get('view') !== '3d';");
  expect(app).not.toContain("new URLSearchParams(location.search).has('course')");
  expect(app).toMatch(/if \(harborMasthead && item\.end\) \{\s*return <NavLink key=\{item\.to\} to=\{item\.to\} viewTransition=\{navTransition\} end \{\.\.\.held\}>/);
  expect(app).not.toMatch(/if \(harborMasthead && item\.end\) \{\s*return <Link [^>]*aria-current="page"/);
  expect(app).toContain('const harborCurrentLabel = questPickerRoute ? (prefs.look ? t.nav.map : t.nav.learn) : t.nav.harbor;');

  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  function Shell() {
    const location = useLocation();
    const onCourses = /^\/learn\/courses/i.test(location.pathname);
    return h(HarborNavigation, {
      label: 'Main navigation',
      currentLabel: onCourses ? 'Learn' : 'Harbor',
      children: h(Fragment, null,
        h(NavLink, { to: '/learn', end: true }, 'Harbor'),
        h(NavLink, { to: '/learn/courses' }, 'Learn'),
      ),
    });
  }
  try {
    act(() => root.render(h(MemoryRouter, { initialEntries: ['/learn'] },
      h(Routes, null, h(Route, { path: '*', element: h(Shell) })))));
    const links = () => [...host.querySelectorAll('nav a')];
    expect(links()[0]?.getAttribute('aria-current')).toBe('page');
    expect(links()[1]?.getAttribute('aria-current')).toBeNull();
    expect(host.querySelector('.harbor-nav-toggle')?.textContent).toBe('Harbor');

    const toggle = host.querySelector<HTMLButtonElement>('.harbor-nav-toggle')!;
    act(() => toggle.click());
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    act(() => links()[1]!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })));
    expect(links()[0]?.getAttribute('aria-current')).toBeNull();
    expect(links()[1]?.getAttribute('aria-current')).toBe('page');
    expect(toggle.textContent).toBe('Learn');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});

it('canonicalizes /learn/courses with replace so Back returns to /learn without looping', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const ckLesson: MapLesson = { id: 'l1', slug: 'ck-l1', title: { en: 'L1' }, courseId: 'ck', moduleId: 'ck-m1', sortOrder: 1, state: 'current' };
  const marsLesson: MapLesson = { id: 'l2', slug: 'mars-m1l1', title: { en: 'M1' }, courseId: 'mars', moduleId: 'mars-m1', sortOrder: 1, state: 'ready' };
  const map: CourseMap = {
    classes: [
      { id: 'cls-a', name: 'Class A', courseIds: ['ck', 'mars'] },
      { id: 'cls-b', name: 'Class B', courseIds: ['mars'] },
    ],
    elsewhere: [],
    courses: [
      { id: 'ck', slug: 'coding-knight', title: { en: 'Coding Knight' } },
      { id: 'mars', slug: 'mars', title: { en: 'Mars Academy' } },
    ],
    modules: [
      { id: 'ck-m1', courseId: 'ck', title: { en: 'Camp' }, sortOrder: 1 },
      { id: 'mars-m1', courseId: 'mars', title: { en: 'Basecamp' }, sortOrder: 1 },
    ],
    lessons: [ckLesson, marsLesson],
    byClass: new Map([['cls-a', [ckLesson, marsLesson]], ['cls-b', [marsLesson]]]),
  };
  vi.spyOn(auth, 'useAuth').mockReturnValue({
    locale: 'en', session: { user: { id: 'nav-back-test' } }, profile: null, student: null,
    roles: ['student'], status: 'ready',
  } as unknown as ReturnType<typeof auth.useAuth>);
  vi.spyOn(courseMap, 'useCourseMap').mockReturnValue({ data: map, isPending: false, isError: false } as ReturnType<typeof courseMap.useCourseMap>);
  vi.spyOn(highlights, 'useHighlights').mockReturnValue({ data: undefined } as ReturnType<typeof highlights.useHighlights>);

  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  let goBack: (() => void) | undefined;
  function Probe() {
    const loc = useLocation();
    const navigate = useNavigate();
    goBack = () => void navigate(-1);
    return h('output', { id: 'probe' }, loc.pathname + loc.search);
  }
  try {
    act(() => root.render(h(MemoryRouter, { initialEntries: ['/learn', '/learn/courses?class=cls-b'], initialIndex: 1 },
      h(Fragment, null,
        h(Probe),
        h(Routes, null,
          h(Route, { path: '/learn', element: h('div', { id: 'harbor-stub' }, 'Harbor') }),
          h(Route, { path: '/learn/courses', element: h(StudentHome, { courseList: true }) }),
        ),
      ),
    )));
    expect(host.querySelector('.quest')).not.toBeNull();
    expect(host.querySelector('.course-destinations')).toBeNull();
    expect(host.querySelector('#probe')?.textContent).toBe('/learn/courses?course=mars&class=cls-b');

    act(() => goBack?.());
    expect(host.querySelector('#probe')?.textContent).toBe('/learn');
    expect(host.querySelector('#harbor-stub')).not.toBeNull();
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
