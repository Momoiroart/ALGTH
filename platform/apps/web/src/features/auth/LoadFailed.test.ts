import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as auth from './AuthProvider';
import { LoadFailed, OpeningSpace, RoleGate } from './RoleGate';
import { FakeDocument, reactProps, type FakeNode } from './fake-dom';
import { contrast, mix, themeColors, themePresets } from '../shell/themeColors';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';

// Relief's 2 Oct 03:38 review: RoleGate's Try again failed without a word. auth-js keeps a failed refresh for 60 s, so a
// try inside that minute fails at once; every failed try now says so. Synthetic values only.
type Copy = ReturnType<typeof auth.useAuthCopy>;

describe('the view while the space could not be loaded', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  for (const [locale, t] of [['en', authEn], ['th', authTh]] as const) {
    it(`the first failure, a failed try, and while trying (${locale})`, () => {
      const html = (failedTries: number, trying = false) => renderToStaticMarkup(createElement(LoadFailed, { t: t as Copy, failedTries, trying, onRetry: () => {} }));
      expect(html(0)).toBe(`<div class="auth-state"><p role="alert">${t.network}</p><button class="auth-retry">${t.retry}</button></div>`);
      expect(html(1)).toBe(`<div class="auth-state"><p role="alert" class="auth-retry-failed">${t.signOutRetry}</p><button class="auth-retry">${t.retry}</button></div>`);
      expect(html(3, true)).toBe(`<div class="auth-state"><p role="alert" class="auth-retry-failed">${t.signOutRetry}</p><button class="auth-retry" aria-disabled="true" aria-busy="true">${t.retry}</button></div>`);
    });
  }
  it('the words: "in a minute" after a failed try, as Relief confirmed for the 60 s cooldown', () => {
    expect([authEn.network, authEn.signOutRetry]).toEqual(['We could not connect. Please try again.', 'We could not connect. Please try again in a minute.']);
    expect(authTh.signOutRetry).toBe('ยังเชื่อมต่อไม่ได้ กรุณาลองอีกครั้งในอีกหนึ่งนาที');
  });
  it('RoleGate shows loading and the failure through one component, so a try that passes through loading keeps its count', () => {
    vi.spyOn(auth, 'useAuthCopy').mockReturnValue(authEn as unknown as Copy);
    for (const status of ['loading', 'error'] as const) {
      vi.spyOn(auth, 'useAuth').mockReturnValue({ status } as unknown as ReturnType<typeof auth.useAuth>);
      expect((RoleGate({ children: 'inside the app' }) as { type: unknown }).type, status).toBe(OpeningSpace);
    }
  });
});

describe('Try again, live', () => {
  const ready = {
    session: { user: { id: 'synthetic-student' } }, roles: ['student'],
    profile: { id: 'synthetic-student', org_id: 'synthetic-org', display_name: 'Test Pupil 1', locale: 'en', status: 'active', must_change_password: false },
    student: { user_id: 'synthetic-student', org_id: 'synthetic-org', username: 'test.pupil.1', must_change_password: false, onboarding_complete: true },
  };
  let now: { status: 'loading' | 'error' | 'ready'; refresh: ReturnType<typeof vi.fn<() => Promise<void>>> };
  let root: Root | undefined; let container: FakeNode;
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {} });
    // A refresh that loads and fails leaves the status at 'error', as the provider's afterFailedLoad does.
    now = { status: 'error', refresh: vi.fn(async () => {}) };
    vi.spyOn(auth, 'useAuth').mockImplementation(() => ({ ...ready, status: now.status, refresh: now.refresh }) as unknown as ReturnType<typeof auth.useAuth>);
    vi.spyOn(auth, 'useAuthCopy').mockReturnValue(authEn as unknown as Copy);
    container = new FakeDocument().createElement('div');
    root = createRoot(container as unknown as HTMLElement);
  });
  afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  /** Renders the gate for the current auth state (the real provider's context change would do this). */
  const show = async () => { await act(async () => { root!.render(createElement(RoleGate, { roles: ['student'], children: 'inside the app' })); }); };
  const view = () => container.firstChild!;
  const alert = () => view().childNodes.find(node => node.attributes.role === 'alert') ?? null;
  const button = () => view().childNodes.find(node => node.nodeName === 'BUTTON')!;
  /** Lets the try's promises run (its handler returns nothing to await). */
  const settle = () => new Promise(resolve => setTimeout(resolve, 0));
  /** Presses Try again through its own onClick, as a click or Enter would. */
  const press = () => act(async () => { (reactProps(button()).onClick as () => void)(); await settle(); });
  /** The next try waits until the returned function ends it. */
  const holdNextTry = () => { let end!: () => void; now.refresh.mockImplementationOnce(() => new Promise<void>(resolve => { end = resolve; })); return () => act(async () => { end(); await settle(); }); };

  it('a failed try is said in a new alert each time, put on the page with its words; while it tries, Try again is aria-disabled and a press does nothing', async () => {
    await show();
    // The route's element renders LoadFailed's view as it is: the button's parent, with nothing around it (the ring test
    // reads the button's ancestors from here up).
    expect([container.childNodes.length, view().attributes.class, button().attributes.class]).toEqual([1, 'auth-state', 'auth-retry']);
    const first = alert();
    expect(first?.textContent).toBe(authEn.network);
    const end = holdNextTry();
    await press();
    expect(button().attributes['aria-disabled'], 'aria-disabled while it tries').toBe('true');
    expect(button().attributes.disabled, 'never disabled: it keeps the focus (Relief 15:37 P2 #1)').toBeUndefined();
    expect(button().attributes['aria-busy']).toBe('true');
    await press();
    expect(now.refresh, 'a second press while it tries does nothing').toHaveBeenCalledTimes(1);
    await end();
    const second = alert()!;
    expect(second.textContent).toBe(authEn.signOutRetry);
    expect(second.attributes.class).toBe('auth-retry-failed');
    expect(second, 'a new alert, not the old one changed').not.toBe(first);
    expect(button().attributes['aria-disabled']).toBeUndefined();
    expect(button().attributes['aria-busy']).toBeUndefined();
    // Inside auth-js's cooldown the session read fails at once and refresh throws: counted the same way.
    now.refresh.mockRejectedValueOnce(new Error('synthetic'));
    await press();
    const third = alert()!;
    expect(third, 'the same words again, in a new alert').not.toBe(second);
    expect(third.textContent).toBe(authEn.signOutRetry);
    expect(view().inserted.filter(text => text === authEn.signOutRetry), 'each failed try inserted a filled alert').toHaveLength(2);
    expect(now.refresh).toHaveBeenCalledTimes(2);
  });

  it('a try that passes through loading keeps the same Try again button (and so its focus) and the count; the loading view is for a load with no try', async () => {
    now.status = 'loading'; await show();
    expect(view().attributes.role, 'the first load, no try: the loading view').toBe('status');
    now.status = 'error'; await show();
    const before = button();
    const end = holdNextTry();
    await press();
    now.status = 'loading'; await show();
    expect(button(), 'the same button node through the try’s own loading').toBe(before);
    expect(view().attributes.role, 'still the failure view, not the loading one').toBeUndefined();
    now.status = 'error'; await show();
    await end();
    expect(button()).toBe(before);
    expect(alert()?.textContent, 'the failed try is counted').toBe(authEn.signOutRetry);
    now.refresh.mockImplementationOnce(async () => { now.status = 'ready'; });
    await press();
    await show();
    expect(container.textContent).toBe('inside the app');
    now.status = 'error'; await show();
    expect(alert()?.textContent, 'once the space opened, a later failure starts again').toBe(authEn.network);
  });

  it('after a failed try, Try again takes back a focus that fell to the page, and leaves one moved elsewhere (Relief 15:37 P2 #1)', async () => {
    await show();
    const doc = container.ownerDocument!;
    const end = holdNextTry();
    await press();
    doc.activeElement = doc.body;
    await end();
    expect(doc.activeElement, 'back on Try again, so Enter tries again').toBe(button());
    const elsewhere = doc.createElement('a');
    doc.activeElement = elsewhere;
    await press();
    expect(doc.activeElement, 'a focus the person moved stays').toBe(elsewhere);
  });
});

// Relief's 17:00 P3 #2: Try again is the view's one action and keeps a readable label while it tries (aria-disabled
// keeps the focus, so a fade would leave a focused control below 4.5:1).
describe('Try again’s colours', () => {
  const css = readFileSync(new URL('./auth.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  /** CSS escapes undone: `\2d `, `\-` and `-` are one character (Relief's 3 Oct 12:11 P3 #1). */
  const unescape = (text: string) => text.replace(/\\(?:([0-9a-f]{1,6})[ \t\n]?|(.))/gi, (_: string, hex: string | undefined, char: string | undefined) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : char ?? ''));
  /** A rule's declarations, each name as CSS reads it (escapes undone, any case) with the spaces CSS allows around the
   * name and the value (Relief's 22:29 P3 #2, 3 Oct 12:11 P3 #1). */
  const declarations = (body: string) => body.split(';').map(part => part.split(':')).filter(([name]) => name.trim())
    .map(([name, ...rest]) => [unescape(name).trim().toLowerCase(), rest.join(':').trim()] as const);
  const names = (body: string) => declarations(body).map(([name]) => name);
  /** A property's value as the cascade reads it: the last declaration wins. */
  const value = (body: string, property: string) => declarations(body).filter(([name]) => name === property).at(-1)?.[1] ?? '';
  /** A sheet without its comments, each string's contents emptied: a brace, a semicolon, an @ or a comment mark inside a
   * string is not CSS (Relief's 3 Oct 13:38 P3 #2). */
  const plain = (text: string) => {
    let out = '';
    for (let i = 0; i < text.length; i++) {
      if (text.startsWith('/*', i)) { const end = text.indexOf('*/', i + 2); i = end < 0 ? text.length : end + 1; continue; }
      const char = text[i];
      if (char === '"' || char === "'") { let j = i + 1; while (j < text.length && text[j] !== char) j += text[j] === '\\' ? 2 : 1; out += char + char; i = j; continue; }
      out += char;
    }
    return out;
  };
  // Every stylesheet a page can load (a stylesheet stays once loaded), .css or .pcss, paths from platform/: the app's,
  // the shared tokens on every page, and the courses' lesson sheets (Relief's 3 Oct 12:11 P3 #2).
  const platform = new URL('../../../../../', import.meta.url);
  const roots = ['apps/web/src/', ...['packages', 'courses'].flatMap(group => readdirSync(new URL(`${group}/`, platform), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && existsSync(new URL(`${group}/${entry.name}/src/`, platform))).map(entry => `${group}/${entry.name}/src/`))];
  const sheets = roots.flatMap(root => readdirSync(new URL(root, platform), { recursive: true }).map(file => root + String(file).replace(/\\/g, '/')))
    .filter(file => /\.p?css$/.test(file)).map(file => [file, plain(readFileSync(new URL(file, platform), 'utf8').replace(/\r\n/g, '\n'))] as const);
  /** Splits at the top level only: a comma or a combinator inside :is(…) or […] does not count. */
  const split = (text: string, at: RegExp) => {
    const out: string[] = []; let depth = 0; let start = 0;
    for (let i = 0; i < text.length; i++) {
      if ('(['.includes(text[i])) depth++; else if (')]'.includes(text[i])) depth--;
      else if (depth === 0 && at.test(text[i])) { out.push(text.slice(start, i)); start = i + 1; }
    }
    return [...out, text.slice(start)].map(part => part.trim()).filter(Boolean);
  };
  /** Every rule, inside @media too, one selector of its list at a time, escapes undone. */
  const rules = sheets.flatMap(([file, text]) => [...text.matchAll(/([^{}@;]+)\{([^{}]*)\}/g)]
    .flatMap(match => split(match[1], /,/).map(part => ({ file, part: unescape(part), body: match[2] }))));
  /** The declarations of every auth.css rule for this selector (alone or in a list), in order, so a later one is read
   * last, as the cascade reads it (Relief's 3 Oct 13:38 P3 #2: the colour test read only the first). */
  const rule = (selector: string) => rules.filter(({ file, part }) => file === 'apps/web/src/features/auth/auth.css' && part === selector).map(({ body }) => body).join(';');
  /** Blocks opened inside a style rule (CSS nesting, or an at-rule inside one): the reader above would take them without
   * their parents' selectors (Relief's 3 Oct 12:11 P3 #1). Strings are skipped. */
  const nested = (text: string) => {
    const out: string[] = []; const open: string[] = []; let start = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '"' || char === "'") { const end = text.indexOf(char, i + 1); if (end < 0) break; i = end; continue; }
      if (char === '{') {
        const prelude = text.slice(start, i).trim(); const parent = open.at(-1);
        if (parent === 'style' || parent === 'frame') out.push(prelude);
        open.push(/^@(?:-[a-z]+-)?keyframes\b/i.test(prelude) ? 'keyframes' : prelude.startsWith('@') ? 'at' : parent === 'keyframes' ? 'frame' : 'style');
        start = i + 1;
      } else if (char === '}') { open.pop(); start = i + 1; } else if (char === ';') start = i + 1;
    }
    return out;
  };
  /** A compound's type, ids and classes: its attribute selectors go, then its pseudo-classes' arguments, innermost first
   * so a nested one goes whole (":is(button:not(.chip), .account-password)"; Relief's 3 Oct 13:38 P2), then the pseudo
   * names. An argument may hold any element, so dropping it can only make a part reach more. */
  const bare = (compound: string) => {
    let text = compound.replace(/\[[^\]]*\]/g, '');
    for (let next = text.replace(/\([^()]*\)/g, ''); next !== text; next = text.replace(/\([^()]*\)/g, '')) text = next;
    return text.replace(/::?[\w-]+/g, '');
  };
  // A part reaches Try again when the compound it styles (after its last combinator: a space, >, + or ~) could be it:
  // no class but .auth-retry, no id, and button, * or no type. Its ancestors are not narrowed: any may match.
  const reaches = (part: string) => {
    const compound = bare(split(part, /[\s>+~]/).at(-1)!);
    const type = /^(?:[a-z][\w-]*|\*)/i.exec(compound)?.[0] ?? '';
    return !compound.includes('#') && (compound.match(/\.[\w-]+/g) ?? []).every(name => name === '.auth-retry') && ['', '*', 'button'].includes(type.toLowerCase());
  };
  // A state is an attribute selector on aria-busy or aria-disabled, however it is written: any operator or value, quoted
  // or not, any case, with or without a namespace (Relief's 3 Oct 12:11 P3 #1).
  const state = /\[\s*(?:(?:[\w-]+|\*)?\|(?!=)\s*)?aria-(?:disabled|busy)(?![\w-])/i;
  /** A state inside :has() keys the rule on what an element contains, so the element can be any ancestor of Try again:
   * .auth-state:has([aria-busy=true]){opacity:.5} fades the button with its view (Relief's 3 Oct 12:11 P3 #1). */
  const throughHas = (part: string) => [...part.matchAll(/:has\(/gi)].some(match => state.test(part.slice(match.index)));
  it('reads a nested pseudo-class whole: :is(button:not(.chip), …) can be Try again (Relief 3 Oct 13:38 P2)', () => {
    expect([':is(button:not(.chip), .account-password)[aria-disabled=true]', ':is(button:not(.icon-only), a.button-link):focus-visible',
      'button:not(:is(.a, .b)):focus-visible', '.auth-state .auth-retry[aria-busy=true]'].map(reaches)).toEqual([true, true, true, true]);
    expect(['a:is(.x, .y)', '.chip:not(.auth-retry)', 'input:focus-visible'].map(reaches)).toEqual([false, false, false]);
  });
  it('the theme’s primary colours, so the child’s colour and the dark theme hold: label 4.5:1, fill 3:1 on the page (Relief 18:30 P3 #1)', () => {
    const body = rule('.auth-state .auth-retry');
    expect([value(body, 'background'), value(body, 'border-color'), value(body, 'color')])
      .toEqual(['var(--color-primary,#663bc4)', 'var(--color-primary,#663bc4)', 'var(--color-on-primary,#fff)']);
    // The spinner takes the label's colour, whatever the theme makes it.
    expect(value(rule('.auth-state .auth-retry[aria-busy=true]::before'), 'border')).toBe('2px solid currentColor');
    // Its focus ring is app.css's, in the primary like every control's (the ring test below), with no override of its own:
    // the view has no background of its own, so the ring sits on the page (Relief's 22:29 P3 #1, 3 Oct 12:11 P3 #4).
    expect(rule('.auth-state .auth-retry:focus-visible')).toBe('');
    expect(rule('.auth-state')).not.toMatch(/background/);
    // What ThemeSync sets (themeColors) for the four presets and for a pale and a near-black pick, light and dark,
    // against themeColors' pages (light #f7f8fc, dark #151b2b). The fallbacks are the light default.
    for (const color of [...themePresets.map(preset => preset.color), '#ffd166', '#1b1b1b']) for (const dark of [false, true]) {
      const { primary, onPrimary } = themeColors(color, dark); const page = dark ? '#151b2b' : '#f7f8fc';
      expect(contrast(onPrimary, primary), `${color} ${dark ? 'dark' : 'light'} label`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(primary, page), `${color} ${dark ? 'dark' : 'light'} fill and focus ring on the page`).toBeGreaterThanOrEqual(3);
    }
    expect([contrast('#ffffff', '#663bc4') >= 4.5, contrast('#663bc4', '#f7f8fc') >= 3]).toEqual([true, true]);
    // The fixed purple of a1d17c4 on the dark page, which this replaces.
    expect(contrast('#663bc4', '#151b2b')).toBeLessThan(3);
  });
  it('no rule in any stylesheet fades or recolours it while it is aria-disabled or busy, keyed on either state; it is never disabled (Relief 18:30 and 22:29 P3 #2, 3 Oct 12:11 P3s #1 and #2)', () => {
    expect(sheets.map(([file]) => file)).toEqual(expect.arrayContaining(['apps/web/src/app.css', 'apps/web/src/features/auth/auth.css', 'apps/web/src/features/student/student.css',
      'packages/ui/src/tokens.css', 'courses/posn/src/trace.css', 'courses/luau/src/playground.css']));
    // A nested rule would be read without its parents, so none may hide a state there; nor may an @import the reader
    // does not follow, or an @scope whose prelude could hold a state (Relief's 3 Oct 13:38 P3 #2).
    expect(sheets.flatMap(([file, text]) => nested(text).map(prelude => `${file}: ${prelude}`))).toEqual([]);
    expect(sheets.filter(([, text]) => /@(?:import|scope)\b/i.test(text)).map(([file]) => file)).toEqual([]);
    // The spinner's turn is auth.css's own @keyframes auth-spin, defined once, and no @keyframes anywhere moves or
    // recolours a ring.
    const frames = sheets.flatMap(([file, text]) => [...text.matchAll(/@(?:-[a-z]+-)?keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/gi)].map(match => ({ file, name: match[1], body: match[2] })));
    expect(frames.filter(({ name }) => name === 'auth-spin').map(({ file }) => file)).toEqual(['apps/web/src/features/auth/auth.css']);
    expect(frames.filter(({ body }) => /(?:^|[{;\s])(?:outline|all)\b/i.test(body)).map(({ file, name }) => `${file}: ${name}`)).toEqual([]);
    const found = rules.filter(({ part }) => state.test(part) && (reaches(part) || throughHas(part)));
    expect(found.map(({ file, part }) => `${file}: ${part}`)).toEqual(['.auth-state .auth-retry[aria-busy=true]', '.auth-state .auth-retry[aria-busy=true]::before', '.auth-state .auth-retry[aria-busy=true]::before'].map(part => `apps/web/src/features/auth/auth.css: ${part}`));
    // What each of them may set: the busy cursor, and the spinner's own box, ring and turn (its ring takes the label's
    // colour). Anything else fails, however its name is written: a fade, a filter, a colour, a custom property such as
    // --color-primary, a shadow or a text fill (Relief's 3 Oct 12:11 P3 #1).
    const may: Record<string, string[]> = {
      '.auth-state .auth-retry[aria-busy=true]': ['cursor'],
      '.auth-state .auth-retry[aria-busy=true]::before': ['content', 'display', 'width', 'height', 'margin-right', 'vertical-align', 'border', 'border-right-color', 'border-radius', 'animation'],
    };
    for (const { part, body } of found) expect(names(body).filter(name => !may[part].includes(name)), part).toEqual([]);
    // Each property once: a second border would replace the spinner's ring (Relief's 3 Oct 13:38 P3 #2).
    for (const { part, body } of found) expect(names(body).filter((name, i, list) => list.indexOf(name) !== i), part).toEqual([]);
    // A :disabled fade reaches every disabled button (student.css's unscoped button:disabled{opacity:.55}), so Try again
    // is never disabled, trying or not: aria-disabled keeps its focus and its colours.
    const fades = rules.filter(({ part, body }) => /:disabled\b/.test(part) && reaches(part) && names(body).some(name => ['opacity', 'filter'].includes(name)));
    expect(fades.map(({ file, part }) => `${file}: ${part}`)).toContain('apps/web/src/features/student/student.css: button:disabled');
    for (const trying of [false, true]) expect(renderToStaticMarkup(createElement(LoadFailed, { t: authEn as Copy, failedTries: 1, trying, onRetry: () => {} })), `trying ${trying}`).not.toMatch(/<button[^>]*\sdisabled/);
    expect(rule('.auth-state .auth-retry[aria-busy=true]::before')).toContain('animation:auth-spin');
    expect(css).toContain('@media(prefers-reduced-motion:reduce){.auth-state .auth-retry[aria-busy=true]::before{animation:none}}');
    // The old fade took the ink label on white under 4.5:1; no fade rule is left for this view.
    expect(css).not.toContain('.auth-state button[aria-disabled=true]');
    expect(contrast(mix('#25334b', '#ffffff', 0.65), '#ffffff'), 'what the fade did to the old label').toBeLessThan(4.5);
  });
  // Try again's ancestors as the shell renders them, its parent first: LoadFailed's view (the route's element, RoleGate,
  // returns it as it is: see the live tests), PlatformApp's main, body and frame (the frame may also be a workspace or a
  // scene page), then the page's #root, body and html. The ring test pins them to the shell's source.
  const ancestors = [
    { tag: 'div', id: '', classes: ['auth-state'] }, { tag: 'main', id: 'main-content', classes: ['app-content'] }, { tag: 'div', id: '', classes: ['app-body'] },
    { tag: 'div', id: '', classes: ['app-frame', 'workspace', 'scene-page'] }, { tag: 'div', id: 'root', classes: [] }, { tag: 'body', id: '', classes: [] }, { tag: 'html', id: '', classes: [] },
  ];
  /** Whether a compound could be this element: its type, ids and classes (its attributes and pseudo-classes may hold). */
  const fits = (compound: string, element: (typeof ancestors)[number]) => {
    const plain = bare(compound);
    const type = /^(?:[a-z][\w-]*|\*)/i.exec(plain)?.[0].toLowerCase() ?? '';
    return ['', '*', element.tag].includes(type) && (plain.match(/#[\w-]+/g) ?? []).every(id => id === `#${element.id}`)
      && (plain.match(/\.[\w-]+/g) ?? []).every(name => element.classes.includes(name.slice(1)));
  };
  const chain = [{ tag: 'button', id: '', classes: ['auth-retry'] }, ...ancestors];
  const pseudoBranches = (compound: string): string[][] => {
    const groups: string[][] = [];
    for (let i = 0; i < compound.length; i++) {
      if (compound[i] === '[') { const end = compound.indexOf(']', i + 1); if (end < 0) break; i = end; continue; }
      if (compound[i] === '(') {
        let depth = 1, j = i + 1;
        while (j < compound.length && depth > 0) { if (compound[j] === '(') depth++; else if (compound[j] === ')') depth--; j++; }
        if (/:(?:is|where)$/i.test(compound.slice(0, i))) groups.push(split(compound.slice(i + 1, j - 1), /,/));
        i = j - 1;
      }
    }
    return groups;
  };
  const fitsAt = (compound: string, idx: number): boolean => {
    if (!fits(compound, chain[idx])) return false;
    if (idx === 0) {
      const topLevel = compound.replace(/:(?:is|where|has)\((?:[^()]|\([^()]*\))*\)/g, '');
      if (/:not\(\.auth-retry\)/.test(topLevel)) return false;
    }
    return pseudoBranches(compound).every(branches => branches.some(branch => matchesBranch(branch, idx)));
  };
  const matchesBranch = (branch: string, startIdx: number): boolean => {
    const seq = split(branch, /[\s>+~]/);
    if (seq.length === 0 || !fitsAt(seq.at(-1)!, startIdx)) return false;
    if (seq.length > 1 && /[+~]/.test(branch.replace(/\([^)]*\)|\[[^\]]*\]/g, ''))) return true;
    let next = startIdx + 1;
    return seq.slice(0, -1).reverse().every(compound => {
      while (next < chain.length && !fitsAt(compound, next)) next++;
      return next++ < chain.length;
    });
  };
  /** A part reaches Try again where it stands: the compound it styles could be the button, and the compounds before it
   * fit the button's ancestors in order (a child combinator is read as a descendant one). A sibling combinator (+ ~)
   * counts as reaching, as in reaches(). */
  const reachesHere = (part: string) => {
    // Native transition snapshots are document pseudo-elements, never recovery controls.
    if (/^::view-transition(?:-[\w-]+)?\(/.test(part)) return false;
    if (!reaches(part)) return false;
    return matchesBranch(part, 0);
  };
  it('only an explicit exclusion on the recovery button removes a rule from its local pins', () => {
    expect(reachesHere('::view-transition-old(learner-page)')).toBe(false);
    expect(reachesHere('::view-transition-new(learner-page)')).toBe(false);
    expect(reachesHere('html body button:not(.auth-retry):focus-visible')).toBe(false);
    expect(reachesHere('html body button:not(.auth-retry)::before')).toBe(false);
    expect(reachesHere('html:not(.auth-retry) body button:focus-visible')).toBe(true);
    expect(reachesHere('html body :is(button:not(.auth-retry), button):focus-visible')).toBe(true);
  });
  it('its focus ring is app.css’s 3px solid ring in the theme’s primary, 4px outside the button, so it never merges with the same-coloured fill; no other rule recolours, thins or moves it (Relief 3 Oct 12:11 P3s #3 and #4)', () => {
    // The shell's frame, body and main open in this order before the routes.
    const shell = readFileSync(new URL('../../PlatformApp.tsx', import.meta.url), 'utf8');
    const opens = ['className={`app-frame', '<div className="app-body">', '<main data-learner={activeRole === \'student\' && showNavigation || undefined} className="app-content" id="main-content" tabIndex={-1}><Routes>'].map(text => shell.indexOf(text));
    expect(opens.every((at, k) => at >= 0 && (k === 0 || at > opens[k - 1])), `${opens}`).toBe(true);
    // And nothing wraps them: the body follows the top bar, and only the menu, closed again, comes between the body and
    // the main (Relief's 3 Oct 13:38 P3 #2: a wrapper added to the shell).
    expect(shell).toContain('</header><div className="app-body">');
    // Owner #10764: the student Harbor shows its own top navbar in the header, so the side menu is skipped there
    // (`!harborMasthead`); it is still the only thing between the body and the main, and it closes again.
    expect(shell.slice(opens[1] + '<div className="app-body">'.length, opens[2]).replace(/^\{showNavigation(?: && !harborMasthead)? && <nav [\s\S]*<\/nav>\}$/, '')).toBe('');
    // all: unset or the like resets the ring too (Relief's 3 Oct 13:38 P3 #2).
    const ring = (body: string) => names(body).some(name => /^(?:outline(?:-style|-width|-offset|-color)?|all)$/.test(name));
    const outline = rules.filter(({ part, body }) => reachesHere(part) && ring(body));
    expect(outline.map(({ file, part }) => `${file}: ${part}`)).toEqual(['apps/web/src/app.css: button', 'apps/web/src/app.css: button:focus-visible']);
    expect(declarations(outline[0].body)).toEqual([['outline-offset', '4px']]);
    // The theme's primary, which themeColors keeps 4.5:1 or more on the page, the surface and the soft tint
    // (themeColors.test); the fallback is the light default.
    expect(declarations(outline[1].body)).toEqual([['outline', '3px solid var(--color-primary, #663bc4)']]);
    // The rings scoped to other views stay theirs: the lesson player's, the sign-in scene's, the family page's.
    const elsewhere = rules.filter(({ part, body }) => reaches(part) && !reachesHere(part) && ring(body)).map(({ file, part }) => `${file}: ${part}`);
    // All of them, pinned: a ring on a wrapper the shell pin misses (around the header and body, above the frame, around
    // one route) would land here unseen (Relief's 3 Oct 16:54 P3 #7). Strings read empty ([role=""]).
    expect(elsewhere.sort()).toEqual([
      // S3's ink rings explicitly exclude the recovery button (which keeps its
      // primary 3px ring and 4px gap), including lite and forced-colour modes.
      'apps/web/src/lantern.css: html body :is(button, a, input, select, textarea, summary, [tabindex]):not(.auth-retry):focus-visible',
      'apps/web/src/lantern.css: html body :is(button, a, input, select, textarea, summary, [tabindex]):not(.auth-retry):focus-visible',
      'apps/web/src/lantern.css: html[data-lite] body :not(.auth-retry):focus-visible',
      'apps/web/src/features/family/family.css: .family-page :is(button,input,select,summary):focus-visible',
      'apps/web/src/features/operations/admin-pay-scope.css: .admin-pay-controls :focus-visible',
      'apps/web/src/features/operations/calendar.css: .calendar-dialog button:focus-visible',
      'apps/web/src/features/operations/calendar.css: .session-calendar button:focus-visible',
      'apps/web/src/features/operations/class-browser.css: .ops-class-browser button:focus-visible',
      // The class register's and the meeting editor's rings: app.css's 3px primary ring, scoped to their own views
      // (GPT's class register 75290b38 and edit clarity e7a4b8c5; pinned by CLAUDE for Relief's 8 Oct 22:33 item C).
      "apps/web/src/features/operations/class-register.css: .class-register :is(button, input, select, a, summary):focus-visible",
      "apps/web/src/features/operations/class-register.css: .class-register [tabindex='']:focus",
      'apps/web/src/features/operations/denseDay.css: .dense-day-agenda button:focus-visible',
      'apps/web/src/features/operations/extra-withdrawal.css: .extra-withdrawal [role=""]:focus-visible',
      'apps/web/src/features/operations/imports/imports.css: .import-workspace :is(button, input, select, textarea, summary, h3):focus-visible',
      // W1's course catalog, editor and class picker: app.css's 3px primary ring, 4px out (GPT 4 Oct 11:05).
      'apps/web/src/features/operations/operational-courses.css: .class-course-picker :focus-visible',
      'apps/web/src/features/operations/operational-courses.css: .course-editor :focus-visible',
      'apps/web/src/features/operations/operational-courses.css: .ops-course-catalog :focus-visible',
      'apps/web/src/features/operations/pay-correction.css: .pay-correction :is(button, input, fieldset, h2, [role=""]):focus-visible',
      'apps/web/src/features/operations/payroll-export.css: .payroll-export :focus-visible',
      'apps/web/src/features/operations/session-edit.css: .session-edit :is(input, select, button, a, summary):focus-visible',
      "apps/web/src/features/operations/teacherAccounts.css: .teacher-accounts [role='']:focus",
      'apps/web/src/features/student/student.css: .color-choices button:focus-visible',
      // The module and course charts' toolbar, markers and camera controls (R12-R16): the primary 3px ring, scoped to the chart.
      'apps/web/src/features/student/chart/chart.css: .module-voyage button:focus-visible',
      'apps/web/src/features/student/chart/chart.css: .voyage-camera-controls button:focus-visible',
      'apps/web/src/features/student/chart/chart.css: .course-map-modes button:focus-visible',
      // S1 Harbor (#8735): the harbour sea's controls, scoped to the sea (gold on the dark sea; themeColors.test keeps it).
      'apps/web/src/features/student/harbor/harbor-lobby.css: .harbor-atlas button:focus-visible',
      // Quest Picker (v2): the Talk/Explore button sits inside .quest-banner (dark sea/wallpaper, lamp-gold ring).
      'apps/web/src/features/student/quest/quest-picker.css: .quest-banner button:focus-visible',
      // The Luau new-look frame (L1): app.css's 3px primary ring, 2px out, scoped to the lesson frame.
      'courses/luau/src/playground.css: .luau-frame :focus-visible',
      // The POSN game view's dark panel: a light teal 3px ring (themeColors.test keeps its colour on purpose).
      'courses/posn/src/trace.css: .trace-player :where(a,button,input,textarea,summary,[tabindex]):focus-visible',
      // "Try it freely" (HKICO M3): app.css's 3px primary ring, 2px out, scoped to the sandbox.
      'courses/posn/src/blocks/blocks.css: .block-sandbox :where(button,textarea):focus-visible',
      // The Code view's small stage (Stage FIX, Relief 27 Oct 20:31 #2): app.css's 3px primary ring, 2px out, scoped to it.
      'courses/posn/src/pysteps.css: .py-player[data-kind=code] .pc-mini>button:focus-visible',
      // BUG-001: the disabled program border is an inset state cue, scoped away from recovery and not a focus ring.
      'packages/ui/src/grid.css: .kit-program-controls button:disabled',
      // Coding Knight program controls are scoped to the board, not the recovery button.
      'packages/ui/src/grid.css: .kit-program-controls button:focus-visible',
      'packages/ui/src/grid.css: .kit-program-strip li button:focus-visible',
      // B1 (30 Oct lesson plan): the task card's Look here ring, set only on what it points at inside the lesson player.
      'courses/posn/src/pysteps.css: .py-player [data-look-ring]',
      // REWORK (Owner 30 Oct 20:42): the same Look here ring, drawn inside its target so the page's clip never cuts it.
      'courses/posn/src/lesson-rework.css: html[data-lesson-layout=rework] .py-player:not(#rw) [data-look-ring]',
      // HKICO embedded runner (embedded): the primary 3px ring, 2px out, on zone-tab-btn, playback-btn, verdict-action-btn
      'apps/web/src/features/student/v2/hkicoExamRunner.css: .hkico-exam-runner-embedded :is(.zone-tab-btn, .playback-btn, .verdict-action-btn):focus-visible',
    ].sort());
  });
  it('every rule that can paint Try again where it stands is pinned: its fill, label, border, fade, filter or animation (Relief 3 Oct 16:54 P3 #8)', () => {
    // An equivalent selector (.auth-state>.auth-retry), an !important, a renamed spinner or a rule in another sheet shows
    // here as a new line, whatever the state readers above make of it.
    // A keyframe's steps (from, 50%) are read by the @keyframes checks above.
    const paint = /^(?:background(?:-color|-image)?|color|border(?:-color)?|opacity|filter|all|animation(?:-name)?)$/;
    const painting = rules.filter(({ part, body }) => !/^(?:from|to|[\d.]+%)$/i.test(part) && reachesHere(part) && names(body).some(name => paint.test(name)))
      .map(({ file, part, body }) => `${file}: ${part} {${[...new Set(names(body).filter(name => paint.test(name)))].join(', ')}}`);
    expect(painting.sort()).toEqual([
      // The page's own colours, which Try again would inherit only if it set none.
      'apps/web/src/app.css: :root {color, background}',
      // Try again's own colours, over the view's buttons; its spinner, and the spinner held still with reduced motion.
      'apps/web/src/features/auth/auth.css: .auth-state .auth-retry {background, border-color, color}',
      'apps/web/src/features/auth/auth.css: .auth-state .auth-retry[aria-busy=true]::before {animation}',
      'apps/web/src/features/auth/auth.css: .auth-state .auth-retry[aria-busy=true]::before {border, animation}',
      'apps/web/src/features/auth/auth.css: .auth-state button {border, background, color}',
      // Every disabled button's fade: Try again is never disabled (pinned above).
      'apps/web/src/features/student/student.css: button:disabled {opacity}',
    ]);
  });
});
