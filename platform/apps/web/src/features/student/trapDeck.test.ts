import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { trapCardSlugs } from '@algorithmics/posn/catalog';
import * as auth from '../auth/AuthProvider';
import { FakeDocument, reactProps, type FakeNode } from '../auth/fake-dom';
import { studentEn } from '../../i18n/student.en';
import { studentTh } from '../../i18n/student.th';
import * as courseMap from './courseMap';
import type { CourseMap, LessonState, MapLesson } from './courseMapModel';
import * as highlights from './highlights';
import { StudentHome } from './StudentHome';
import { loadDeck, TrapDeck, TrapDeckView, type DeckLoader, type DeckPhase, type LoadedDeck } from './TrapDeck';
import { collects, trapDeck } from './trapDeckModel';

// The POSN Trap deck (the Owner's idea 6, 5 Oct; card 8, 27 Oct: the whole course's review before a test): one review
// card per POSN lesson passed (mastered or completed; trace, Python or block), its Remember and Watch out, counted from
// the light catalog, its cards loaded only when the learner opens the deck. The slugs are the real shipped lessons (their
// cards come from the real lesson content and traces, checked in courses/posn trap-card.test.ts); every learner, class
// and state is synthetic.
const lesson = (slug: string, state: LessonState): MapLesson => ({ id: `id-${slug}`, slug, title: { en: `Title ${slug}`, th: `ชื่อ ${slug}` }, courseId: 'posn', moduleId: 'posn-loops', sortOrder: 1, state });
const slugs = (lessons: MapLesson[]) => trapDeck(lessons).collected.map(item => item.slug);

describe('the deck: the passed POSN lessons with a card', () => {
  it('collects a lesson passed on one’s own (mastered) or after the answer was shown (completed), nothing before a pass', () => {
    const map = [lesson('posn-2560-q1', 'mastered'), lesson('posn-2560-q2', 'completed'), lesson('posn-2560-q3', 'current'), lesson('posn-2562-q2', 'ready'), lesson('posn-2567m-q1', 'locked')];
    expect(slugs(map)).toEqual(['posn-2560-q1', 'posn-2560-q2']);
    expect(trapDeck(map).total).toBe(5);
    expect(collects).toEqual({ mastered: true, completed: true, current: false, ready: false, locked: false });
  });
  it('a lesson with no card (no quiz stop) is neither collected nor counted; Luau and unknown slugs are ignored', () => {
    const map = [lesson('posn-2564-q3', 'mastered'), lesson('posn-2566m-q1', 'completed'), lesson('luau-foundations-1', 'mastered'), lesson('posn-2599-q1', 'mastered'), lesson('toString', 'mastered')];
    expect(trapDeck(map)).toEqual({ collected: [], total: 0 });
    expect(trapDeck([...map, lesson('posn-2564-q2', 'ready')])).toEqual({ collected: [], total: 1 });
  });
  it('a slug listed twice counts once, collected when any of its rows is passed; the first passed row is the link', () => {
    const first = lesson('posn-2560-q1', 'ready'); const passed = { ...lesson('posn-2560-q1', 'completed'), id: 'second' }; const again = { ...lesson('posn-2560-q1', 'mastered'), id: 'third' };
    expect(trapDeck([first, passed, again])).toEqual({ collected: [passed], total: 1 });
  });
  it('keeps the map’s order (the teaching order), whatever the slugs’ order elsewhere', () => {
    expect(slugs([lesson('posn-2564-q2', 'mastered'), lesson('posn-2560-q1', 'mastered')])).toEqual(['posn-2564-q2', 'posn-2560-q1']);
  });
  it('every shipped lesson with a card passed: 121 cards of 121 (34 traced, 87 Python and block step lessons)', () => {
    const all = trapDeck([...trapCardSlugs].map(slug => lesson(slug, 'mastered')));
    expect([all.collected.length, all.total]).toEqual([121, 121]);
  });
});

// ---- The section, phase by phase (TrapDeckView: what TrapDeck renders) -----------------------------------------------
const loaded = await loadDeck(['posn-2560-q1', 'posn-2564-q3', 'posn-2564-q2']);
const view = (lessons: MapLesson[], phase: DeckPhase, deck: LoadedDeck | null = null, t = studentEn, locale: 'en' | 'th' = 'en', classId = '') =>
  renderToStaticMarkup(createElement(MemoryRouter, null, createElement(TrapDeckView, { lessons, t, locale, classId, phase, loaded: deck, onToggle: () => undefined, onRetry: () => undefined })));
const sample = [lesson('posn-2560-q1', 'completed'), lesson('posn-2564-q3', 'mastered'), lesson('posn-2564-q2', 'mastered'), lesson('posn-2560-q2', 'ready')];

describe('the Trap deck section', () => {
  it('loads the cards through the trace player’s chunk: the cards of the passed lessons with a card, in order', () => {
    expect(loaded.entries.map(entry => entry.slug)).toEqual(['posn-2560-q1', 'posn-2564-q2']);
    expect(typeof loaded.Card).toBe('function');
  });
  it('closed: the title, the note, the count, and a button that opens the cards (not loaded yet)', () => {
    const html = view(sample, 'closed');
    expect(html).toMatch(/^<section class="trap-deck" aria-labelledby="trap-deck-title"><header><h2 id="trap-deck-title"><svg[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg>Review before the test<\/h2>/);
    expect(html).toContain(`<p class="trap-deck-note">${studentEn.trapDeckNote}</p><p class="trap-deck-count">2 of 3 review cards collected</p></header>`);
    expect(html).toMatch(/<button type="button" class="primary-button trap-deck-toggle" aria-expanded="false" aria-controls="trap-deck-cards"><svg[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg>Show my review cards<\/button>/);
    expect(html).toContain('<div id="trap-deck-cards" class="trap-deck-cards" hidden=""></div>');
    expect(html).not.toContain('trace-trap');
  });
  it('loading: a status in the open region; failed: an alert with a retry', () => {
    const loading = view(sample, 'loading');
    expect(loading).toContain('aria-expanded="true"');
    expect(loading).toContain('Hide my review cards</button>');
    expect(loading).toContain(`<div id="trap-deck-cards" class="trap-deck-cards"><div class="data-state" role="status"><p>${studentEn.trapDeckLoading}</p></div></div>`);
    expect(view(sample, 'error')).toContain(`<div class="data-state" role="alert"><p>${studentEn.trapDeckError}</p><button type="button">${studentEn.tryAgain}</button></div>`);
  });
  it('ready: one card per collected lesson, each headed by a link to its lesson (in the class picked), its Remember and Watch out under it', () => {
    const html = view(sample, 'ready', loaded, studentEn, 'en', 'class-b');
    const items = html.match(/<li><article class="review-deck-card"[\s\S]*?<\/article><\/li>/g) ?? [];
    expect(items).toHaveLength(2);
    expect(items[0]).toContain('<h3 id="trap-deck-posn-2560-q1"><a data-cue="select" href="/learn/lesson/id-posn-2560-q1?class=class-b&amp;course=posn&amp;unit=posn-loops" data-discover="true">Title posn-2560-q1</a></h3>');
    expect(items[0]).toMatch(/<div class="review-card" data-kind="remember"><h4>Remember<\/h4><p>[\s\S]+?<\/p><\/div><div class="review-card trace-trap" data-kind="trap"><h4>Watch out<\/h4>/);
    expect(items[0]).toContain('<span>Line 8</span><code translate="no" lang="en" dir="ltr">y = x*2;</code>');
    expect(items[1]).toContain('href="/learn/lesson/id-posn-2564-q2?class=class-b&amp;course=posn&amp;unit=posn-loops"');
    expect(html).toContain('<ul class="trap-deck-list">');
    expect(html).not.toContain('role="status"');
  });
  it('in Thai: the Thai words, the Thai card and the map’s Thai title', () => {
    const html = view(sample, 'ready', loaded, studentTh, 'th');
    expect(html).toContain('</svg>ทบทวนก่อนสอบ</h2>');
    expect(html).toContain('<p class="trap-deck-count">สะสมการ์ดทบทวนแล้ว 2 จาก 3 ใบ</p>');
    expect(html).toContain('ซ่อนการ์ดทบทวน</button>');
    expect(html).toContain('>ชื่อ posn-2560-q1</a></h3>');
    expect(html).toContain('<span>บรรทัด 8</span>');
    expect(html).toContain('lang="th"');
  });
  it('nothing collected yet: the count and the empty note, no button', () => {
    for (const [t, locale] of [[studentEn, 'en'], [studentTh, 'th']] as const) {
      const html = view([lesson('posn-2560-q1', 'current'), lesson('posn-2564-q2', 'locked')], 'closed', null, t, locale);
      expect(html).toContain(`<p class="trap-deck-count">${t.trapDeckCount(0, 2)}</p></header><p class="trap-deck-empty">${t.trapDeckEmpty}</p></section>`);
      expect(html).not.toContain('<button');
    }
  });
  it('no section at all when the map has no POSN lesson with a card', () => {
    expect(view([lesson('luau-foundations-1', 'mastered'), lesson('posn-2564-q3', 'mastered')], 'closed')).toBe('');
    expect(view([], 'closed')).toBe('');
  });
  it('the counts read in both languages, one card or many', () => {
    expect([studentEn.trapDeckCount(1, 1), studentEn.trapDeckCount(0, 93)]).toEqual(['1 of 1 review card collected', '0 of 93 review cards collected']);
    expect(studentTh.trapDeckCount(1, 1)).toBe('สะสมการ์ดทบทวนแล้ว 1 จาก 1 ใบ');
  });
  for (const slug of ['posn-py1-l1', 'hkico-bl1-l1', 'hkico-sc1-l1']) {
    it(`${slug} passed loads its own Remember and Watch out card in both languages`, async () => {
      const deck = await loadDeck([slug]);
      expect(deck.entries.map(entry => entry.slug)).toEqual([slug]);
      for (const [t, locale, remember, watchOut] of [[studentEn, 'en', 'Remember', 'Watch out'], [studentTh, 'th', 'จำไว้', 'ระวัง']] as const) {
        const html = view([lesson(slug, 'completed')], 'ready', deck, t, locale);
        expect(html).toContain('<li><article class="review-deck-card"');
        expect(html).toContain(`<h4>${remember}</h4><p>`);
        expect(html).toContain(`<h4>${watchOut}</h4><div class="trace-trap-tiles">`);
        expect(html).toContain(`<p class="trap-deck-count">${t.trapDeckCount(1, 1)}</p>`);
      }
    });
  }
});

describe('TrapDeck keeps the phase', () => {
  it('starts closed and loads nothing until the learner opens it', () => {
    const load = vi.fn(() => Promise.resolve(loaded));
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(TrapDeck, { lessons: sample, t: studentEn, locale: 'en', classId: '', load })));
    expect(html).toContain('aria-expanded="false"');
    expect(load).not.toHaveBeenCalled();
  });

  // The web tests run in Node without a DOM library: the deck mounts into fake-dom.ts, and a button is pressed by calling
  // the onClick React gave it.
  let root: Root | undefined; let container: FakeNode;
  const walk = (node: FakeNode): FakeNode[] => [node, ...node.childNodes.flatMap(walk)];
  const find = (test: (node: FakeNode) => boolean) => walk(container).find(test);
  const toggle = () => find(node => node.nodeName === 'BUTTON' && node.attributes['aria-controls'] === 'trap-deck-cards')!;
  const region = () => find(node => node.attributes.id === 'trap-deck-cards')!;
  const press = async (node: FakeNode) => { await act(async () => { (reactProps(node).onClick as () => void)(); }); };
  const mount = async (load: DeckLoader, lessons = sample) => {
    await act(async () => { root!.render(createElement(MemoryRouter, null, createElement(TrapDeck, { lessons, t: studentEn, locale: 'en', classId: '', load }))); });
  };
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {}, location: { pathname: '/', search: '', hash: '' } });
    container = new FakeDocument().createElement('div');
    root = createRoot(container as unknown as HTMLElement);
  });
  afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; vi.unstubAllGlobals(); });

  it('opening loads the collected cards once, shows loading, then the cards; closing hides them and reopening reuses them', async () => {
    let resolve: (deck: LoadedDeck) => void = () => undefined;
    const load = vi.fn<DeckLoader>(() => new Promise(done => { resolve = done; }));
    await mount(load);
    expect(load).not.toHaveBeenCalled();
    expect(region().attributes.hidden).toBe('');
    await press(toggle());
    expect(load.mock.calls).toEqual([[['posn-2560-q1', 'posn-2564-q2']]]);
    expect(toggle().attributes['aria-expanded']).toBe('true');
    expect(region().attributes.hidden).toBeUndefined();
    expect(region().textContent).toBe(studentEn.trapDeckLoading);
    await act(async () => { resolve(loaded); });
    expect(walk(region()).filter(node => node.nodeName === 'ARTICLE')).toHaveLength(2);
    expect(region().textContent).toContain('Whatever was in y before is replaced.');
    await press(toggle());
    expect([toggle().attributes['aria-expanded'], region().attributes.hidden]).toEqual(['false', '']);
    await press(toggle());
    expect(load).toHaveBeenCalledTimes(1);
    expect(walk(region()).filter(node => node.nodeName === 'ARTICLE')).toHaveLength(2);
  });
  it('a failed load says so, and Try again loads again', async () => {
    const load = vi.fn<DeckLoader>().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(loaded);
    await mount(load);
    await press(toggle());
    const alert = find(node => node.attributes.role === 'alert')!;
    expect(alert.textContent).toBe(`${studentEn.trapDeckError}${studentEn.tryAgain}`);
    await press(walk(alert).find(node => node.nodeName === 'BUTTON')!);
    expect(load).toHaveBeenCalledTimes(2);
    expect(find(node => node.attributes.role === 'alert')).toBeUndefined();
    expect(walk(region()).filter(node => node.nodeName === 'ARTICLE')).toHaveLength(2);
  });
  it('Try again keeps the focus on the deck: it moves to the toggle, not to the page', async () => {
    const load = vi.fn<DeckLoader>().mockRejectedValueOnce(new Error('offline')).mockReturnValueOnce(new Promise(() => undefined));
    await mount(load);
    await press(toggle());
    const doc = container.ownerDocument!; doc.activeElement = doc.body;
    await press(walk(find(node => node.attributes.role === 'alert')!).find(node => node.nodeName === 'BUTTON')!);
    expect(region().textContent).toBe(studentEn.trapDeckLoading);
    expect(doc.activeElement).toBe(toggle());
  });
  it('hiding a failed deck and showing it again loads afresh and says so, not the old error', async () => {
    let resolve: (deck: LoadedDeck) => void = () => undefined;
    const load = vi.fn<DeckLoader>().mockRejectedValueOnce(new Error('offline')).mockReturnValueOnce(new Promise(done => { resolve = done; }));
    await mount(load);
    await press(toggle());
    expect(find(node => node.attributes.role === 'alert')).toBeDefined();
    await press(toggle());
    await press(toggle());
    expect(load).toHaveBeenCalledTimes(2);
    expect(find(node => node.attributes.role === 'alert')).toBeUndefined();
    expect(region().textContent).toBe(studentEn.trapDeckLoading);
    await act(async () => { resolve(loaded); });
    expect(walk(region()).filter(node => node.nodeName === 'ARTICLE')).toHaveLength(2);
  });
  it('another class picked while the deck is open: it loads that class’s cards and shows them', async () => {
    const other = await loadDeck(['posn-2560-q2']);
    const load = vi.fn<DeckLoader>().mockResolvedValueOnce(loaded).mockResolvedValueOnce(other);
    await mount(load);
    await press(toggle());
    expect(walk(region()).filter(node => node.nodeName === 'ARTICLE')).toHaveLength(2);
    await mount(load, [lesson('posn-2560-q2', 'mastered')]);
    expect(load.mock.calls).toEqual([[['posn-2560-q1', 'posn-2564-q2']], [['posn-2560-q2']]]);
    const cards = walk(region()).filter(node => node.nodeName === 'ARTICLE');
    expect(cards.map(node => node.attributes['aria-labelledby'])).toEqual(['trap-deck-posn-2560-q2']);
  });
  it('a slow load for the class left behind is ignored when it ends after the new one', async () => {
    const pending: ((deck: LoadedDeck) => void)[] = [];
    const load = vi.fn<DeckLoader>(() => new Promise(done => { pending.push(done); }));
    const other = await loadDeck(['posn-2560-q2']);
    await mount(load);
    await press(toggle());
    await mount(load, [lesson('posn-2560-q2', 'mastered')]);
    expect(load).toHaveBeenCalledTimes(2);
    await act(async () => { pending[1](other); });
    await act(async () => { pending[0](loaded); });
    expect(region().textContent).not.toContain(studentEn.trapDeckLoading);
    expect(walk(region()).filter(node => node.nodeName === 'ARTICLE').map(node => node.attributes['aria-labelledby'])).toEqual(['trap-deck-posn-2560-q2']);
  });
  it('nothing collected: no button, and nothing is ever loaded', async () => {
    const load = vi.fn<DeckLoader>(() => Promise.resolve(loaded));
    await mount(load, [lesson('posn-2560-q1', 'ready')]);
    expect(find(node => node.nodeName === 'BUTTON')).toBeUndefined();
    expect(load).not.toHaveBeenCalled();
  });
});

describe('the learner’s lessons page', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const map = (lessons: MapLesson[]): CourseMap => ({
    classes: [{ id: 'class-a', name: 'Synthetic class A', courseIds: ['posn'] }], elsewhere: [], courses: [{ id: 'posn', slug: 'posn', title: { en: 'POSN' } }],
    modules: [{ id: 'posn-loops', courseId: 'posn', title: { en: 'Loops' }, sortOrder: 1 }], lessons, byClass: new Map(),
  });
  const page = (lessons: MapLesson[], url = '/learn/courses', locale: 'en' | 'th' = 'en', data = map(lessons)) => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({ locale, status: 'ready', session: { user: { id: 'synthetic-student' } }, profile: { display_name: null }, student: null, roles: ['student'] } as unknown as ReturnType<typeof auth.useAuth>);
    vi.spyOn(courseMap, 'useCourseMap').mockReturnValue({ isPending: false, isError: false, data } as unknown as ReturnType<typeof courseMap.useCourseMap>);
    vi.spyOn(highlights, 'useHighlights').mockReturnValue({ data: undefined } as unknown as ReturnType<typeof highlights.useHighlights>);
    return renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [url] }, createElement(StudentHome, { courseList: true })));
  };
  for (const [courseId, prefix] of [['python', 'posn-py1'], ['scratch', 'hkico-sc1'], ['blocks', 'hkico-bl1']] as const) {
    for (const [locale, t] of [['en', studentEn], ['th', studentTh]] as const) {
      it(`${courseId}-only student gets the whole course deck in ${locale}, including passes outside the selected unit`, () => {
        const lessons = ['mastered', 'completed', 'ready'].map((state, i) => ({
          ...lesson(`${prefix}-l${i + 1}`, state as LessonState), courseId, moduleId: i === 0 ? 'unit-a' : 'unit-b',
        }));
        const data: CourseMap = {
          classes: [{ id: 'class-a', name: 'Synthetic class A', courseIds: [courseId] }], elsewhere: [],
          courses: [{ id: courseId, slug: courseId, title: { en: courseId } }],
          modules: ['unit-a', 'unit-b'].map(id => ({ id, courseId, title: { en: id }, sortOrder: 1 })),
          lessons, byClass: new Map(),
        };
        for (const suffix of ['', '&unit=unit-a']) {
          const html = page(lessons, `/learn/courses?course=${courseId}${suffix}`, locale, data);
          expect(html).toContain(`<summary>${t.trapDeckTitle}</summary>`);
          expect(html).toContain(`<p class="trap-deck-count">${t.trapDeckCount(2, 3)}</p>`);
          expect(html).not.toContain('<section class="practice-papers"');
        }
      });
    }
  }
  it('counts only the selected course, not cards passed in another course', () => {
    const lessons = [lesson('posn-2560-q1', 'mastered'), { ...lesson('hkico-sc1-l1', 'completed'), courseId: 'scratch', moduleId: 'scratch-unit' }];
    const data = map(lessons);
    data.courses.push({ id: 'scratch', slug: 'scratch', title: { en: 'Scratch' } });
    data.modules.push({ id: 'scratch-unit', courseId: 'scratch', title: { en: 'Scratch' }, sortOrder: 1 });
    data.classes[0].courseIds.push('scratch');
    expect(page(lessons, '/learn/courses?course=scratch', 'en', data)).toContain('1 of 1 review card collected');
  });
  it('the deck sits under the practice scorecard, outside the unit’s region, closed, with no lesson text on the page', () => {
    const html = page([lesson('posn-2560-q1', 'mastered'), lesson('posn-2560-q2', 'ready')], '/learn/courses?unit=posn-loops');
    expect(html.indexOf('<section class="practice-papers"')).toBeGreaterThan(0);
    expect(html.indexOf('<section class="trap-deck"')).toBeGreaterThan(html.indexOf('<section class="practice-papers"'));
    expect(html).toContain('<p class="trap-deck-count">1 of 2 review cards collected</p>');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('trace-trap');
    expect(html).not.toContain('brand-new value');
  });
});

describe('the deck stays light and in the theme', () => {
  const source = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
  it('the page reads the catalog only; the cards come through a dynamic import of the trace player, never a static one', () => {
    expect(source('./trapDeckModel.ts')).toContain("from '@algorithmics/posn/catalog';");
    for (const file of ['./trapDeckModel.ts', './TrapDeck.tsx', './StudentHome.tsx']) {
      expect(source(file), file).not.toMatch(/from '@algorithmics\/posn'/);
      expect(source(file), file).not.toMatch(/^import (?!type )[^;]*from '\.\/players\/trace'/m);
    }
    expect(source('./TrapDeck.tsx')).toContain("import('./players/trace').then(");
    expect(source('./TrapDeck.tsx')).toMatch(/^import type \{ TrapDeckModule \} from '\.\/players\/trace';\r?$/m);
    // The player's chunk carries the deck (no chunk of its own), and the player's own export is unchanged.
    expect(source('./players/trace.tsx')).toContain('export const trapDeck = { load: (slugs: readonly string[]) => loadTrapDeck(slugs, traceLessons, pyStepLessons), Card: TrapDeckCard };');
    expect(source('./players/trace.tsx')).toContain('Player: TracePlayer, finishInResult: true };');
  });
  const css = source('./student.css').replace(/\r\n/g, '\n');
  const block = css.slice(css.indexOf('/* The POSN Trap deck'), css.indexOf('/* Owner 28 Sep: more fun'));
  it('theme tokens only (no raw colour), no focus rule or motion of its own, cards in a grid that stacks on a phone', () => {
    expect(block.length).toBeGreaterThan(200);
    expect(block.match(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/gi)).toBeNull();
    expect(block).not.toMatch(/:focus|animation|transition/);
    expect(block).toContain('.trap-deck-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,440px),1fr));gap:14px}');
    // The link is underlined (not colour alone) and a full-size target.
    expect(block).toContain('.trap-deck-list h3 a{display:inline-flex;align-items:center;min-height:44px;color:var(--color-primary);text-decoration:underline;');
    // The closed region keeps the hidden attribute's display:none: no rule gives it a display of its own.
    expect(block).toContain('.trap-deck-cards{justify-self:stretch;min-width:0}');
    expect(css.match(/\.trap-deck-cards[^{]*\{[^}]*display/)).toBeNull();
  });
});
