import { readdirSync, readFileSync } from 'node:fs';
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
  /** The declarations of a rule written exactly as `selector{...}`. */
  const rule = (selector: string) => {
    const at = css.indexOf(`${selector}{`);
    return at < 0 ? '' : css.slice(at + selector.length + 1, css.indexOf('}', at));
  };
  /** A declaration's value, with the spaces CSS allows around the name and the value (Relief's 22:29 P3 #2). */
  const value = (body: string, property: string) => body.split(';').map(part => part.split(':')).find(([name]) => name.trim() === property)?.slice(1).join(':').trim() ?? '';
  it('the theme’s primary colours, so the child’s colour and the dark theme hold: label 4.5:1, fill 3:1 on the page (Relief 18:30 P3 #1)', () => {
    const body = rule('.auth-state .auth-retry');
    expect([value(body, 'background'), value(body, 'border-color'), value(body, 'color')])
      .toEqual(['var(--color-primary,#663bc4)', 'var(--color-primary,#663bc4)', 'var(--color-on-primary,#fff)']);
    // The spinner takes the label's colour, whatever the theme makes it.
    expect(value(rule('.auth-state .auth-retry[aria-busy=true]::before'), 'border')).toBe('2px solid currentColor');
    // Its focus ring takes the primary too: the view has no background of its own, so the ring sits on the page (Relief's
    // 22:29 P3 #1; app.css's fixed purple is the fallback for every other control).
    expect(value(rule('.auth-state .auth-retry:focus-visible'), 'outline-color')).toBe('var(--color-primary,#663bc4)');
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
  it('no rule in any stylesheet fades or recolours it while it is aria-disabled or busy, keyed on either state; it is never disabled (Relief 18:30 and 22:29 P3 #2)', () => {
    // Every stylesheet the app can load (a page's CSS stays once loaded), every rule, inside @media too.
    const src = new URL('../../', import.meta.url);
    const sheets = readdirSync(src, { recursive: true }).map(file => String(file).replace(/\\/g, '/')).filter(file => file.endsWith('.css'))
      .map(file => [file, readFileSync(new URL(file, src), 'utf8').replace(/\r\n/g, '\n')] as const);
    expect(sheets.map(([file]) => file)).toEqual(expect.arrayContaining(['app.css', 'features/auth/auth.css', 'features/student/student.css']));
    /** Splits at the top level only: a comma or a combinator inside :is(…) or […] does not count. */
    const split = (text: string, at: RegExp) => {
      const out: string[] = []; let depth = 0; let start = 0;
      for (let i = 0; i < text.length; i++) {
        if ('(['.includes(text[i])) depth++; else if (')]'.includes(text[i])) depth--;
        else if (depth === 0 && at.test(text[i])) { out.push(text.slice(start, i)); start = i + 1; }
      }
      return [...out, text.slice(start)].map(part => part.trim()).filter(Boolean);
    };
    const rules = sheets.flatMap(([file, text]) => [...text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}@]+)\{([^{}]*)\}/g)]
      .flatMap(match => split(match[1], /,/).map(part => ({ file, part, body: match[2] }))));
    // A part reaches Try again when the compound it styles (after its last combinator: a space, >, + or ~) could be it:
    // no class but .auth-retry, no id, and button, * or no type. Its ancestors are not narrowed: any may match.
    const reaches = (part: string) => {
      const compound = split(part, /[\s>+~]/).at(-1)!.replace(/\[[^\]]*\]/g, '').replace(/::?[\w-]+(\([^)]*\))?/g, '');
      const type = /^(?:[a-z][\w-]*|\*)/i.exec(compound)?.[0] ?? '';
      return !compound.includes('#') && (compound.match(/\.[\w-]+/g) ?? []).every(name => name === '.auth-retry') && ['', '*', 'button'].includes(type.toLowerCase());
    };
    // The states, however the selector writes them: [aria-busy], [aria-busy=true], ='true', ="true", spaced.
    const state = /\[\s*aria-(?:disabled|busy)\s*(?:=\s*(?:true|'true'|"true")\s*(?:[is]\s*)?)?\]/i;
    const found = rules.filter(({ part }) => state.test(part) && reaches(part));
    expect(found.map(({ file, part }) => `${file}: ${part}`)).toEqual(['.auth-state .auth-retry[aria-busy=true]', '.auth-state .auth-retry[aria-busy=true]::before', '.auth-state .auth-retry[aria-busy=true]::before'].map(part => `features/auth/auth.css: ${part}`));
    for (const { part, body } of found) {
      // The spinner draws its own ring (border); the button itself keeps every colour.
      const banned = part.endsWith('::before') ? ['opacity', 'filter'] : ['opacity', 'filter', 'background', 'background-color', 'color', 'border-color'];
      for (const property of banned) expect(value(body, property), `${part} ${property}`).toBe('');
    }
    // A :disabled fade reaches every disabled button (student.css's unscoped button:disabled{opacity:.55}), so Try again
    // is never disabled, trying or not: aria-disabled keeps its focus and its colours.
    const fades = rules.filter(({ part, body }) => /:disabled\b/.test(part) && reaches(part) && ['opacity', 'filter'].some(property => value(body, property) !== ''));
    expect(fades.map(({ file, part }) => `${file}: ${part}`)).toContain('features/student/student.css: button:disabled');
    for (const trying of [false, true]) expect(renderToStaticMarkup(createElement(LoadFailed, { t: authEn as Copy, failedTries: 1, trying, onRetry: () => {} })), `trying ${trying}`).not.toMatch(/<button[^>]*\sdisabled/);
    expect(rule('.auth-state .auth-retry[aria-busy=true]::before')).toContain('animation:auth-spin');
    expect(css).toContain('@media(prefers-reduced-motion:reduce){.auth-state .auth-retry[aria-busy=true]::before{animation:none}}');
    // The old fade took the ink label on white under 4.5:1; no fade rule is left for this view.
    expect(css).not.toContain('.auth-state button[aria-disabled=true]');
    expect(contrast(mix('#25334b', '#ffffff', 0.65), '#ffffff'), 'what the fade did to the old label').toBeLessThan(4.5);
  });
});
