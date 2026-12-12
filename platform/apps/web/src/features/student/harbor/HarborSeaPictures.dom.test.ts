// @vitest-environment jsdom
// Checkpoint 01 Harbor Lobby review (learn-harbor-01: critique C1/C4, audit A1–A4). The picture sea (Lite / no WebGL)
// must read as cleanly as the 3D one: HKICO papers use Jade Peak, many islands sit on a grid that keeps the dock,
// compass and route key clear, Thai keeps its line height, a focused island scrolls clear of the phone tab bar, and
// reduced motion stops only the decorative drift, bob and voyage.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import type { CourseMap, MapLesson } from '../courseMap';
import { coursePicture, courseUnits } from '../chart/CourseChart';
import { harborFleet } from './HarborSea';
import { HarborLobby } from './HarborLobby';

const auth = vi.hoisted(() => ({ locale: 'en' as 'en' | 'th', student: null, profile: null }));
vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => auth }));

const course = (id: string, slug: string, en: string) => ({ id, slug, title: { en, th: en } });
const lesson = (id: string, slug: string, courseId: string, moduleId: string, sortOrder: number, state: MapLesson['state']): MapLesson =>
  ({ id, slug, title: { en: `L ${id}`, th: `บท ${id}` }, courseId, moduleId, sortOrder, state });

/** Eight courses as on the demo learner's sea, HKICO lessons named after camp/tent places (the old picture choice). */
function fleetMap(count = 8): CourseMap {
  const all = [course('lu', 'luau', 'Luau Lab'), course('po', 'posn-trace', 'POSN code tracing'), course('hb', 'hkico-blockly', 'HKICO Blockly'),
    course('sp', 'hkico-scratch-papers', 'Supplied Scratch papers · Sets 6 and 7'), course('py', 'posn-python', 'POSN Python'),
    course('hs', 'hkico-scratch', 'HKICO Scratch'), course('hp', 'hkico-python', 'HKICO Python'), course('ck', 'coding-knight', 'Coding Knight'),
    course('lt', 'luau-two', 'Luau Two')].slice(0, count);
  const modules = all.map((item, index) => ({ id: `m-${item.id}`, courseId: item.id, title: { en: `World ${index + 1}`, th: `โลก ${index + 1}` }, sortOrder: 1 }));
  const lessons = all.flatMap(item => [lesson(`${item.id}1`, `${item.slug}-camp-1`, item.id, `m-${item.id}`, 1, 'current'),
    lesson(`${item.id}2`, `${item.slug}-tent-2`, item.id, `m-${item.id}`, 2, 'locked')]);
  return { classes: [{ id: 'cls', name: 'Class A', courseIds: all.map(item => item.id) }], elsewhere: [], courses: all, modules, lessons, byClass: new Map([['cls', lessons]]) };
}

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  // Wide screen (nothing stacked); jsdom has no WebGL, so the sea is the picture fallback.
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

function show(map = fleetMap(), lite = false) {
  auth.locale = 'en';
  act(() => root.render(h(MemoryRouter, null, h(HarborLobby, { map, classId: 'cls', t: studentEn, calm: true, lite, sideQuests: null }))));
}
const sea = () => host.querySelector<HTMLElement>('.harbor-sea')!;
const slots = () => [...host.querySelectorAll<HTMLLIElement>('.harbor-islands > li')]
  .map(li => [parseFloat(li.style.getPropertyValue('--x')), parseFloat(li.style.getPropertyValue('--y'))] as const);

/** Owner #10624: the learner's nine courses, of which the Lobby sea keeps Coding Knight, Mars and the HKICO papers. */
function lobbyMap(): CourseMap {
  const base = fleetMap(9);
  const extra = [course('ma', 'mars', 'Mars Base'), course('pa', 'hkico-papers', 'HKICO papers')];
  const lessons = [...base.lessons, ...extra.flatMap(item => [lesson(`${item.id}1`, `${item.slug}-1`, item.id, `m-${item.id}`, 1, 'ready')])];
  return { ...base, courses: [...base.courses, ...extra], modules: [...base.modules, ...extra.map(item => ({ id: `m-${item.id}`, courseId: item.id, title: { en: 'W', th: 'W' }, sortOrder: 1 }))],
    lessons, byClass: new Map([['cls', lessons]]) };
}

describe('Harbor picture sea (no WebGL / Lite)', () => {
  it('uses the three Jade Peak views for the exam papers and preserves the other islands', () => {
    show(lobbyMap());
    const hkico = [...host.querySelectorAll<HTMLButtonElement>('.harbor-island')].filter(button => /^hkico-/.test(button.dataset.course!));
    expect(hkico.map(button => button.dataset.course)).toEqual(['hkico-papers']);
    expect(hkico[0]!.querySelector('img.harbor-island-art')?.getAttribute('src')).toContain('hkico-hall-lobby.webp');
    const { courses, modules, lessons } = lobbyMap();
    const phone = harborFleet(courses, modules, lessons, true);
    expect(phone.find(item => item.course.slug === 'hkico-papers')?.picture).toContain('hkico-hall-map.webp');
    expect(phone.find(item => item.course.slug === 'hkico-python')?.picture).not.toContain('hkico-hall');
    const unit = courseUnits(courses, lessons).find(item => item.id === 'pa')!;
    expect(unit.cluster).toEqual(['hkico-hall']);
    expect(coursePicture(unit, 'hkico-papers')).toContain('hkico-hall-chart.webp');
  });

  it.each([false, true])('keeps the three Lobby islands on their own places, the corners clear (lite %s)', lite => {
    show(lobbyMap(), lite);
    expect(sea().dataset.layout).toBeUndefined();
    const points = slots();
    expect(points).toHaveLength(3);
    for (const [x, y] of points) {
      // The compass (top right), the route key (bottom right) and the dock (bottom left) keep their corners.
      expect(x > 80 && y < 30, `compass corner ${x},${y}`).toBe(false);
      expect(x > 80 && y > 70, `key corner ${x},${y}`).toBe(false);
      expect(x < 22 && y > 66, `dock corner ${x},${y}`).toBe(false);
    }
    // Islands well apart: a fifth of the sea across or a quarter down.
    for (const [i, [ax, ay]] of points.entries())
      for (const [bx, by] of points.slice(i + 1)) expect(Math.abs(ax - bx) >= 20 || Math.abs(ay - by) >= 25, `${ax},${ay} vs ${bx},${by}`).toBe(true);
  });

  it('keeps the route and boat on the chosen island’s place', () => {
    show(lobbyMap());
    const chosen = host.querySelector<HTMLButtonElement>('.harbor-island[aria-pressed="true"]')!.closest('li')!;
    const [x, y] = [chosen.style.getPropertyValue('--x'), chosen.style.getPropertyValue('--y')].map(parseFloat);
    expect(host.querySelector('.harbor-route path')?.getAttribute('d')).toMatch(new RegExp(` ${x} ${y}$`));
  });

  it('a learner without Mars or HKICO papers sees only the islands they have', () => {
    show(fleetMap(9));
    expect([...host.querySelectorAll<HTMLButtonElement>('.harbor-island')].map(button => button.dataset.course)).toEqual(['coding-knight']);
  });
});

const css = readFileSync(join(__dirname, 'harbor-lobby.css'), 'utf8');
/** The body of the block that opens with `head` (balanced braces). */
function block(head: string) {
  const start = css.indexOf(head);
  if (start < 0) return '';
  let depth = 0;
  for (let index = css.indexOf('{', start); index < css.length; index++) {
    if (css[index] === '{') depth++;
    else if (css[index] === '}' && --depth === 0) return css.slice(css.indexOf('{', start) + 1, index);
  }
  return '';
}
const lineHeight = (body: string) => Number(/line-height:\s*([\d.]+)/.exec(body)?.[1] ?? 'NaN');

describe('Harbor sheet (review learn-harbor-01)', () => {
  it('lets island names wrap, never cut with an ellipsis', () => {
    const name = [...css.matchAll(/\.harbor-island-name\s*\{([^}]*)\}/g)].map(match => match[1]).join(';');
    expect(name).not.toMatch(/text-overflow|white-space:\s*nowrap|line-clamp/);
  });

  it('draws the compass and the route key above the islands', () => {
    const z = (selector: string) => Math.max(...[...css.matchAll(new RegExp(`${selector.replace('.', '\\.')}\\s*\\{([^}]*)\\}`, 'g'))]
      .map(match => Number(/z-index:\s*(\d+)/.exec(match[1]!)?.[1] ?? 'NaN')).filter(Number.isFinite));
    const island = Number(/\.harbor-islands > li \{ --w:[^}]*z-index:\s*(\d+)/.exec(css)?.[1]);
    expect(z('.harbor-key')).toBeGreaterThan(island);
    expect(z('.harbor-compass')).toBeGreaterThan(island);
  });

  it('scrolls a focused island clear of the phone tab bar, and the sea never scrolls inside its card', () => {
    const phone = block('@media (max-width: 639px)');
    expect(phone).toMatch(/\.harbor-island\s*\{[^}]*scroll-margin-block[^}]*\}/);
    expect(phone).toMatch(/scroll-padding-bottom:\s*calc\(112px \+ env\(safe-area-inset-bottom\)\)/);
    expect(/\.harbor-atlas \{[^}]*\}/.exec(css)?.[0]).toMatch(/overflow:\s*clip/);
  });

  it('gives Thai headings at least 1.35 and Thai labels at least 1.5 line height', () => {
    const heads = [...css.matchAll(/([^{}]*:lang\(th\)[^{}]*)\{([^}]*)\}/g)].map(match => ({ selector: match[1]!, body: match[2]! }));
    const heading = heads.find(rule => /\bh1\b/.test(rule.selector));
    const label = heads.find(rule => rule.selector.includes('.harbor-island-name'));
    expect(lineHeight(heading?.body ?? '')).toBeGreaterThanOrEqual(1.35);
    expect(lineHeight(label?.body ?? '')).toBeGreaterThanOrEqual(1.5);
    // Last in the sheet, so it also beats the 3D-ready label rule of equal weight.
    expect(css.lastIndexOf(':lang(th)')).toBeGreaterThan(css.lastIndexOf('.harbor-sea[data-scene="ready"] .harbor-island-name'));
  });

  it('reduced motion stops only the drift, bob, route draw and voyage, not every transition', () => {
    const reduced = block('@media (prefers-reduced-motion: reduce)');
    expect(reduced).not.toBe('');
    expect(reduced).not.toMatch(/\*/);
    for (const part of ['.harbor-waves', '.harbor-route path', '.harbor-boat-craft img', '.harbor-island-art', '.harbor-boat']) expect(reduced).toContain(part);
  });
});
