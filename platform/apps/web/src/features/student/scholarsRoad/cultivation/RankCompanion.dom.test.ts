// @vitest-environment jsdom
import { act, createElement as h, Fragment } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { HKICO_PAPERS_VERSION, restrictedPapers } from '@algorithmics/posn/catalog';
import { RankCompanion } from './RankCompanion';
import { RankBadge, RankGuide } from './RankBadge';
import { deriveRank } from './rank';
import novice from './hkico-rank-novice.svg?url';
import disciple from './hkico-rank-disciple.svg?url';
import scholar from './hkico-rank-scholar.svg?url';
import grand from './hkico-rank-grand-scholar.svg?url';
import sage from './hkico-rank-algorithm-sage.svg?url';

const db = vi.hoisted(() => ({ count: 2, refetch: vi.fn(), map: vi.fn() }));
vi.mock('../../courseMap', () => ({ useCourseMap: db.map }));
const rows = restrictedPapers.filter(p => p.contentVersion === HKICO_PAPERS_VERSION).map(p => ({
  id: p.lessonId, slug: p.slug, contentVersion: p.contentVersion, state: 'completed' as const,
}));
const snapshot = () => ({ isSuccess: true, data:{ lessons: rows.slice(0,db.count) } });
let root: Root, host: HTMLElement;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  db.count = 2;
  db.refetch.mockReset().mockImplementation(async () => snapshot());
  db.map.mockReset().mockImplementation(() => ({...snapshot(), refetch: db.refetch}));
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

async function render(screen: 'question'|'review'|'summary'|'loading', learner='student') {
  const child = screen === 'question'
    ? h('div', {className:'hk-room'}, h('header',{className:'hk-head'}))
    : screen === 'loading' ? null : h('section', {'data-testid':'test-result'},
      screen === 'summary' && h('span',{'data-testid':'test-score'},'Synthetic'));
  await act(async () => { root.render(h(Fragment, null,
    h(RankCompanion, {key:learner, learner, lessonId:rows[2].id, locale:'th'}),child)); });
}
const promoted = () => host.querySelector('[data-placement=summary]');

it.each(['en','th'] as const)('shows exactly nine lanterns and localized tier names in %s', locale => {
  const byCount = [novice,disciple,disciple,scholar,scholar,grand,grand,sage,sage,sage];
  expect(new Set(byCount).size).toBe(5);
  for(let count=0;count<=9;count++){
    const rank = deriveRank('student', rows.slice(0,count));
    act(() => root.render(h(RankBadge,{rank,locale,placement:'hub'})));
    expect(host.querySelectorAll('.hk-lamps i')).toHaveLength(9);
    expect(host.querySelectorAll('[data-lit]')).toHaveLength(count);
    expect(host.querySelector('[role=img]')?.getAttribute('aria-label')).toContain(rank.tier[locale]);
    // Vite may inline small SVGs as data URLs. Compare the exact imported artwork.
    expect(host.querySelector('img')?.getAttribute('src')).toBe(byCount[count]);
    expect(host.querySelector('[role=status]')).toBeNull();
    if (count === 6) expect(host.textContent).toContain(locale === 'th'
      ? 'อีก 1 ชุดถึงขั้นเซียนอัลกอริทึม' : '1 more set to reach Algorithm Sage');
    if (count >= 7) expect(host.textContent).toContain(locale === 'th' ? 'ถึงขั้นสูงสุดแล้ว' : 'Highest rank reached');
    act(() => root.render(h(RankGuide,{rank,locale})));
    expect(host.querySelectorAll('li')).toHaveLength(5);
    expect(host.querySelector('[aria-current=step]')?.textContent).toContain(rank.tier[locale]);
    expect(host.querySelector('li:nth-child(4)')?.textContent).toContain('5–6');
    expect(host.querySelector('li:last-child')?.textContent).toContain('7–9');
  }
});

it('shows a promotion only at a confirmed summary and never during questions, reviews or retakes',async () => {
  await render('question');
  expect(host.querySelector('.hk-head [data-tier=disciple]')).toBeTruthy();
  db.count = 3;
  await render('question');
  expect(promoted()).toBeNull();
  await render('review');
  expect(promoted()).toBeNull();
  await render('summary');
  expect(promoted()?.getAttribute('data-tier')).toBe('scholar');
  expect(promoted()?.getAttribute('aria-label')).toContain('เลื่อนขั้น');
  expect(db.refetch).toHaveBeenCalledTimes(2);
  await render('question');
  expect(promoted()).toBeNull();
  await render('summary');
  expect(promoted()).toBeNull();
});

it('does not replay on a direct result load or remount',async () => {
  db.count = 3;
  await render('summary');
  expect(promoted()).toBeNull();
  act(() => root.render(null));
  await render('summary');
  expect(promoted()).toBeNull();
  expect(db.refetch).not.toHaveBeenCalled();
});

it('does not promote on an unchanged map, changed account or failed read', async () => {
  await render('question');
  await render('summary');
  expect(promoted()).toBeNull();
  await render('question');
  db.count = 3;
  await render('summary','other');
  expect(promoted()).toBeNull();
  db.count = 2;
  await render('question','other');
  db.refetch.mockRejectedValueOnce(Error('offline'));
  await render('summary','other');
  expect(promoted()).toBeNull();
});

it('ignores a late read after leaving the summary', async () => {
  await render('question');
  let resolve!: (v:ReturnType<typeof snapshot>)=>void;
  db.refetch.mockImplementationOnce(() => new Promise(done => {resolve=done;}));
  await render('summary');
  await render('question');
  db.count=3;
  await act(async()=>resolve(snapshot()));
  expect(promoted()).toBeNull();
});
