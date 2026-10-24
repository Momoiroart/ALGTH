import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WORLD_UPGRADES } from '@algorithmics/luau/world';
import * as auth from '../auth/AuthProvider';
import { studentEn } from '../../i18n/student.en';
import { studentTh } from '../../i18n/student.th';
import * as highlights from './highlights';
import { StudentWorld } from './StudentHome';
import { WorldPlaces } from './WorldPlaces';
import { unlockedUpgrades, worldPlaces } from './worldGrowth';

// My world grows (the Owner's idea 2, 5 Oct). Synthetic XP totals only.
const states = (xp: number) => worldPlaces(xp).map(place => `${place.id}:${place.state}:${place.toGo}:${place.progress}`);

describe('the places the XP opens', () => {
  it('the three places already built in the Luau world, at 100, 200 and 400 XP', () => {
    expect(WORLD_UPGRADES.map(place => [place.id, place.xp])).toEqual([['garden', 100], ['pond', 200], ['lookout', 400]]);
  });
  it('a place opens when the total reaches its XP, never before', () => {
    expect(unlockedUpgrades(0)).toEqual([]);
    expect(unlockedUpgrades(99)).toEqual([]);
    expect(unlockedUpgrades(100)).toEqual(['garden']);
    expect(unlockedUpgrades(399)).toEqual(['garden', 'pond']);
    expect(unlockedUpgrades(400)).toEqual(['garden', 'pond', 'lookout']);
    expect(unlockedUpgrades(5000)).toEqual(['garden', 'pond', 'lookout']);
  });
  it('a total that is not a number opens nothing', () => {
    for (const xp of [Number.NaN, -50, Number.NEGATIVE_INFINITY]) expect(unlockedUpgrades(xp), String(xp)).toEqual([]);
  });
  it('My World: unlocked, the next one with the XP to go and how far from the place before it, then later ones', () => {
    expect(states(0)).toEqual(['garden:next:100:0', 'pond:later:200:0', 'lookout:later:400:0']);
    expect(states(60)).toEqual(['garden:next:40:0.6', 'pond:later:140:0', 'lookout:later:340:0']);
    expect(states(150)).toEqual(['garden:unlocked:0:1', 'pond:next:50:0.5', 'lookout:later:250:0']);
    expect(states(250)).toEqual(['garden:unlocked:0:1', 'pond:unlocked:0:1', 'lookout:next:150:0.25']);
    expect(states(400)).toEqual(['garden:unlocked:0:1', 'pond:unlocked:0:1', 'lookout:unlocked:0:1']);
    expect(states(-20), 'never below 0').toEqual(states(0));
  });
  it('My World and the lesson world agree on what is open', () => {
    for (let xp = 0; xp <= 600; xp += 10) expect(worldPlaces(xp).filter(place => place.state === 'unlocked').map(place => place.id), String(xp)).toEqual(unlockedUpgrades(xp));
  });
});

const render = (xp: number, t = studentEn, locale: 'en' | 'th' = 'en') => renderToStaticMarkup(createElement(WorldPlaces, { xp, t, locale }));
const cards = (html: string) => [...html.matchAll(/<li class="world-place" data-state="([a-z]+)">[\s\S]*?<h3>([^<]*)<\/h3>[\s\S]*?<p class="world-place-state">(?:<svg[\s\S]*?<\/svg>)?([^<]*)<\/p>/g)].map(([, state, name, words]) => `${state} | ${name} | ${words}`);

describe('My World’s places, in both languages', () => {
  it('each place with its words: unlocked, the XP to go for the next one, the XP the later ones open at', () => {
    expect(cards(render(150))).toEqual(['unlocked | Garden island | Unlocked', 'next | Blossom pond | Next: 50 XP to go', 'later | Stargazer tower | Opens at 400 XP']);
    expect(cards(render(150, studentTh, 'th'))).toEqual(['unlocked | เกาะสวน | ปลดล็อกแล้ว', 'next | สระดอกไม้ | ถัดไป: อีก 50 XP', 'later | หอดูดาว | เปิดเมื่อมี 400 XP']);
    expect(render(150)).toContain('<p class="world-xp">150 XP so far</p>');
    expect(render(150, studentTh, 'th')).toContain('<p class="world-xp">สะสมแล้ว 150 XP</p>');
  });
  it('the descriptions come with each place', () => {
    for (const place of WORLD_UPGRADES) {
      expect(render(0)).toContain(`<p>${place.description.en}</p>`);
      expect(render(0, studentTh, 'th')).toContain(`<p>${place.description.th}</p>`);
    }
  });
  it('the bar only on the next place, decoration beside its words, at its progress', () => {
    const html = render(60);
    expect(html.match(/world-place-bar/g)).toHaveLength(1);
    expect(html).toContain('<span class="world-place-bar" aria-hidden="true"><span style="--progress:0.6"></span></span>');
    expect(render(400)).not.toContain('world-place-bar');
  });
  it('every place open: all three unlocked, said once at the top, no bar', () => {
    expect(cards(render(450)).map(card => card.split(' | ')[0])).toEqual(['unlocked', 'unlocked', 'unlocked']);
    expect(render(450)).toContain('<p class="world-xp">450 XP so far · every place is unlocked!</p>');
    expect(render(450, studentTh, 'th')).toContain('<p class="world-xp">สะสมแล้ว 450 XP · ปลดล็อกครบทุกที่แล้ว!</p>');
    expect(render(399)).not.toContain(studentEn.worldAllOpen);
  });
  it('a labelled section with a heading; every icon hidden from assistive technology', () => {
    const html = render(150);
    expect(html).toContain('<section class="world-places" aria-labelledby="world-places-title"><header><h2 id="world-places-title">Places in my world</h2>');
    for (const svg of html.match(/<svg[^>]*>/g)!) expect(svg).toContain('aria-hidden="true"');
  });
  it('the old "arrives soon" line is gone in both languages', () => {
    expect(studentEn.worldBody).toBe('Your world grows with the XP you earn. Every place you unlock appears in the world of your Luau lessons.');
    expect(studentTh.worldBody).toBe('โลกนี้เติบโตตาม XP ที่สะสม ทุกที่ที่ปลดล็อกจะปรากฏในโลกของบทเรียน Luau');
    expect(studentEn.worldBody).not.toMatch(/soon/i);
  });
});

describe('the My World page', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const page = (state: Partial<ReturnType<typeof highlights.useHighlights>>, locale: 'en' | 'th' = 'en') => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({ locale, status: 'ready', session: { user: { id: 'synthetic-student' } }, profile: { display_name: null }, student: { world_name: 'Synthetic Garden' }, roles: ['student'] } as unknown as ReturnType<typeof auth.useAuth>);
    vi.spyOn(highlights, 'useHighlights').mockReturnValue(state as ReturnType<typeof highlights.useHighlights>);
    return renderToStaticMarkup(createElement(MemoryRouter, null, createElement(StudentWorld)));
  };
  it('the hero card, then the places from Home’s XP total', () => {
    const html = page({ isPending: false, isError: false, data: { xp: 230, badges: [], compliments: [] } });
    expect(html).toContain('<p class="world-name">Synthetic Garden</p>');
    expect(html.indexOf('world-preview')).toBeLessThan(html.indexOf('world-places'));
    expect(cards(html).map(card => card.split(' | ')[0])).toEqual(['unlocked', 'unlocked', 'next']);
  });
  it.each(['en', 'th'] as const)('while the XP loads, and when it fails: loading and retry states, no guessed places (%s)', locale => {
    const t = locale === 'en' ? studentEn : studentTh;
    const pending = page({ isPending: true, isError: false, data: undefined }, locale);
    expect(pending).toContain('role="status"'); expect(pending).toContain(t.loading);
    expect(pending).not.toContain('world-places'); expect(pending).not.toContain('world-xp');
    const failed = page({ isPending: false, isError: true, data: undefined, refetch: vi.fn() as never }, locale);
    expect(failed).toContain('role="alert"');
    expect(failed).toContain(t.loadError); expect(failed).toContain(`<button>${t.tryAgain}</button>`);
    expect(failed).not.toContain('world-places');
    expect(failed).not.toContain('world-xp');
  });
});

describe('the places in the Luau lesson world (by source: the world is three.js and needs a browser; Relief’s deck shows it)', () => {
  const player = readFileSync(new URL('./players/luau.tsx', import.meta.url), 'utf8');
  const playground = readFileSync(new URL('../../../../../courses/luau/src/LessonPlayground.tsx', import.meta.url), 'utf8');
  it('the Luau player works the places out from Home’s XP, with one identity while they stay the same', () => {
    expect(player).toContain("const opened = unlockedUpgrades(highlights.data?.xp ?? 0).join(' ');");
    expect(player).toContain("const upgrades = useMemo(() => (opened ? opened.split(' ') : []), [opened]);");
    expect(player).toContain('<LessonPlayground lesson={lesson} {...props} upgrades={upgrades} ');
  });
  it('the lesson playground hands them to the world, with one empty list when there are none', () => {
    expect(playground).toContain('const noUpgrades: readonly string[] = [];');
    expect(playground).toContain('upgrades={props.upgrades??noUpgrades} ');
  });
  it('the thresholds come from the Luau package’s plain-data entry, which imports nothing (no runtime, no three.js)', () => {
    const pkg = JSON.parse(readFileSync(new URL('../../../../../courses/luau/package.json', import.meta.url), 'utf8')) as { exports: Record<string, string> };
    expect(pkg.exports['./world']).toBe('./src/lib/world.ts');
    expect(readFileSync(new URL('../../../../../courses/luau/src/lib/world.ts', import.meta.url), 'utf8')).not.toMatch(/^import /m);
    for (const file of ['./worldGrowth.ts', './WorldPlaces.tsx']) expect(readFileSync(new URL(file, import.meta.url), 'utf8'), file).not.toMatch(/from '@algorithmics\/luau'/);
  });
  it('the garden path stops behind the lesson platforms: never under them (a missing platform shows no path in its gap)', () => {
    const world = readFileSync(new URL('../../../../../courses/luau/src/components/World.tsx', import.meta.url), 'utf8');
    const platform = world.match(/Platform: cube\(5\.1, \.65, ([\d.]+), '#87aa76', -2\.7, -\.15, 0\)/);
    const path = world.match(/box\(expansion,2\.8,\.65,([\d.]+),'#bbad88',0,-\.15,(-[\d.]+)\);/);
    expect(platform && path, 'both boxes found').toBeTruthy();
    const platformBack = -Number(platform![1]) / 2; const pathFront = Number(path![2]) + Number(path![1]) / 2;
    expect(pathFront, `path front ${pathFront} behind the platforms' back edge ${platformBack}`).toBeLessThan(platformBack);
    expect(Number(path![2]) - Number(path![1]) / 2, 'still meets the garden island (its front edge at z = -5.5)').toBeLessThanOrEqual(-5.5);
  });
  it('a finish refreshes Home’s XP (LessonPage), so a place this lesson opens appears without a reload', () => {
    expect(readFileSync(new URL('./LessonPage.tsx', import.meta.url), 'utf8')).toContain("void queries.invalidateQueries({queryKey:['student-highlights',user]});");
  });
});
