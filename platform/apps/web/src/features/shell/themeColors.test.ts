import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { contrast, themeColors } from './themeColors';

const picks = ['#663bc4', '#7652c8', '#147d92', '#ca506d', '#397c54', '#d78326', '#f7c948', '#ffd66b', '#f59ac1', '#ffffff', '#000000', '#00ffff', '#8fd0c5'];
// Plus a coarse sweep of the whole colour cube.
for (let r = 0; r <= 255; r += 51) for (let g = 0; g <= 255; g += 51) for (let b = 0; b <= 255; b += 51) picks.push(`#${[r, g, b].map(value => value.toString(16).padStart(2, '0')).join('')}`);

describe('theme primary colour always reaches AA', () => {
  for (const dark of [false, true]) {
    test(`${dark ? 'dark' : 'light'} mode, ${picks.length} colours`, () => {
      for (const color of picks) {
        const { primary, onPrimary, soft } = themeColors(color, dark);
        const surfaces = dark ? ['#20283b', '#151b2b'] : ['#ffffff', '#f7f8fc'];
        for (const partner of [onPrimary, soft, ...surfaces]) expect(contrast(primary, partner), `${color} → ${primary} on ${partner}`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
  test('the default purple is kept exactly in light mode', () => {
    expect(themeColors('#663bc4', false)).toMatchObject({ primary: '#663bc4', onPrimary: '#ffffff' });
  });
  test('a pale yellow is darkened only as much as needed', () => {
    const { primary } = themeColors('#f7c948', false);
    expect(contrast(primary, '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast(primary, '#ffffff')).toBeLessThan(6);
  });
});

// Every rule of every stylesheet a page can load (.css or .pcss, comments dropped, paths from platform/): the app's, the
// shared tokens on every page and the courses' sheets, which stay once a lesson has loaded them.
const platform = new URL('../../../../../', import.meta.url);
const roots = ['apps/web/src/', ...['packages', 'courses'].flatMap(group => readdirSync(new URL(`${group}/`, platform), { withFileTypes: true })
  .filter(entry => entry.isDirectory() && existsSync(new URL(`${group}/${entry.name}/src/`, platform))).map(entry => `${group}/${entry.name}/src/`))];
const rules = roots.flatMap(root => readdirSync(new URL(root, platform), { recursive: true }).map(file => root + String(file).replace(/\\/g, '/'))).filter(file => /\.p?css$/.test(file))
  .flatMap(file => [...readFileSync(new URL(file, platform), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}@;]+)\{([^{}]*)\}/g)]
    .map(match => ({ file, selector: match[1].trim().replace(/\s+/g, ' '), body: match[2] })));
/** A rule's declarations: each name in lower case, each value trimmed. */
const declarations = (body: string) => body.split(';').map(part => part.split(':')).filter(([name]) => name.trim()).map(([name, ...rest]) => [name.trim().toLowerCase(), rest.join(':').trim()] as const);
const value = (file: string, selector: string, property: string) => rules.filter(rule => rule.file === file && rule.selector === selector)
  .flatMap(({ body }) => declarations(body)).filter(([name]) => name === property).at(-1)?.[1] ?? '';

// Every control's focus ring is the theme's primary (Relief's 3 Oct 12:11 P3 #4), so it keeps 3:1 or more (WCAG 1.4.11)
// wherever a control sits: the page, the surface (top bar, cards, dialogs) and the soft tint above, and every gradient
// behind a control. No control sits on a full primary fill: those are the controls themselves, whose ring is drawn 4px
// outside them, or decorations.
describe('the focus ring in the theme’s primary', () => {
  test('app.css draws the ring of every button, link and select in the primary: all three parts (Relief’s 3 Oct 13:38 P3 #3)', () => {
    const ring = rules.filter(({ file, selector }) => file === 'apps/web/src/app.css' && selector.includes(':focus-visible'));
    expect(ring.map(({ selector }) => selector)).toEqual(['button:focus-visible, a:focus-visible, select:focus-visible']);
    expect(declarations(ring[0].body)).toEqual([['outline', '3px solid var(--color-primary, #663bc4)']]);
  });
  test('every ring colour in every sheet is the primary, but for a few kept on purpose (Relief’s 3 Oct 13:38 P3 #3)', () => {
    // A ring's colour: an outline-color, or an outline's value without its width and style.
    const style = /^(?:\d|thin$|medium$|thick$|solid$|dashed$|dotted$|double$|groove$|ridge$|inset$|outset$|hidden$|auto$)/i;
    const kept = rules.flatMap(({ file, selector, body }) => declarations(body).filter(([name]) => name === 'outline' || name === 'outline-color')
      .map(([name, text]) => [`${file}: ${selector}`, name === 'outline-color' ? text : text.split(/\s+(?![^(]*\))/).filter(token => !style.test(token)).join(' ')] as const))
      .filter(([, colour]) => !/^var\(--color-primary\b/.test(colour)).map(([where, colour]) => `${where} → ${colour}`);
    expect(kept.sort()).toEqual([
      // Focus targets of the skip link and the page heading, not controls.
      'apps/web/src/app.css: main → none',
      'apps/web/src/features/shell/platform-shell.css: .app-content:focus → none',
      // The sign-in scene is dark under any theme: a white ring, with the purple around it (box-shadow).
      'apps/web/src/features/auth/auth.css: .login-scene button:focus-visible → #fff',
      // Parents' tiles and two staff views, which always show the light default theme.
      'apps/web/src/features/family/family.css: .family-page button.family-tile:focus-visible → var(--tile-ink)',
      'apps/web/src/features/operations/extra-withdrawal.css: .extra-withdrawal [role="alert"]:focus-visible → var(--accent)',
      'apps/web/src/features/operations/reports.css: .report-review-context a:focus-visible → currentColor',
    ].sort());
  });
  // The colours of every background gradient, in any form, from every sheet. A light rule's colours count in dark mode
  // too, unless a :root[data-theme=dark] rule replaces it. The theme's own colours (the surface, the soft tint, the page)
  // are checked above; a fill that is no backdrop is named, and any other colour fails: the custom colour's swatch, the XP
  // bar, the staff pay bars, and the POSN code view's own scroll shadows (a focusable list whose ring is drawn outside it).
  const DARK = ':root[data-theme=dark] ';
  const FILLS = ['.theme-custom-swatch', '.xp-bar span', ".pay-visual [data-kind='waiting'], .pay-visual [data-kind='submitted']", ".pay-visual [data-kind='rejected']", ".pay-visual [data-kind='cancelled-history']", '.trace-code-lines'];
  const gradients = rules.filter(({ body }) => declarations(body).some(([name, text]) => /^background(?:-image)?$/.test(name) && /gradient\(/.test(text)));
  const replaced = new Set(gradients.filter(({ selector }) => selector.startsWith(DARK)).map(({ selector }) => selector.slice(DARK.length)));
  /** #abc, #abcd, #aabbcc, #aabbccdd, rgb() and rgba() as #aabbcc (the alpha left out), white and black too. */
  const hex = (colour: string) => {
    const short = /^#([0-9a-f]{3,4})$/i.exec(colour); if (short) return `#${[...short[1].slice(0, 3)].map(digit => digit + digit).join('')}`.toLowerCase();
    if (/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(colour)) return colour.slice(0, 7).toLowerCase();
    const rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(colour); if (rgb) return `#${rgb.slice(1, 4).map(part => Number(part).toString(16).padStart(2, '0')).join('')}`;
    return ({ white: '#ffffff', black: '#000000' } as Record<string, string>)[colour.toLowerCase()] ?? null;
  };
  const ends = { light: new Set<string>(), dark: new Set<string>() }; const unknown: string[] = [];
  for (const { file, selector, body } of gradients) {
    if (FILLS.includes(selector)) continue;
    const text = declarations(body).filter(([name]) => /^background(?:-image)?$/.test(name)).map(([, colour]) => colour).join(' ');
    for (const [colour] of text.matchAll(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|\b(?:white|black)\b/gi)) {
      const six = hex(colour)!;
      if (selector.startsWith(DARK)) ends.dark.add(six); else { ends.light.add(six); if (!replaced.has(selector)) ends.dark.add(six); }
    }
    for (const [name] of text.matchAll(/var\(--[\w-]+/g)) if (!['var(--color-surface', 'var(--color-primary-soft', 'var(--color-background'].includes(name)) unknown.push(`${file}: ${selector} ${name})`);
  }
  test('the backdrop gradients’ colours, read from every sheet in any form (Relief’s 3 Oct 13:38 P3 #3)', () => {
    expect([[...ends.light], [...ends.dark]]).toEqual([['#fff4d6'], ['#3a2f14']]);
    expect(unknown).toEqual([]);
    expect(gradients.filter(({ selector }) => FILLS.includes(selector)).map(({ selector }) => selector)).toEqual(expect.arrayContaining(FILLS));
  });
  for (const dark of [false, true]) {
    test(`${dark ? 'dark' : 'light'} mode: 3:1 or more on those ends, ${picks.length} colours`, () => {
      for (const color of picks) for (const end of ends[dark ? 'dark' : 'light']) expect(contrast(themeColors(color, dark).primary, end), `${color} on ${end}`).toBeGreaterThanOrEqual(3);
    });
  }
  test('the Luau player: the symbol strip and the pressed buttons take the soft tint, and the strip has room for the ring (Relief’s 3 Oct 13:38 P3 #4)', () => {
    const luau = 'courses/luau/src/playground.css';
    // Their fixed light colours put the dark theme's ring at 2.1-2.2:1; the soft tint keeps it 4.5:1 or more.
    expect(value(luau, '.luau-code-pane .code-keys', 'background')).toBe('var(--color-primary-soft,#eee8fa)');
    expect([value(luau, '.luau-playground button[aria-pressed=true]', 'background'), value(luau, '.luau-playground button[aria-pressed=true]', 'color')])
      .toEqual(['var(--color-primary-soft,#ede5fc)', 'var(--color-primary,#5830a8)']);
    // The ring is drawn 4px out and 3px wide, inside the strip's scroll box.
    expect(parseFloat(value(luau, '.luau-code-pane .code-keys', 'padding'))).toBeGreaterThanOrEqual(7);
  });
  test('the skip link takes the theme’s surface and ink: white with the dark theme’s ink was 1.14:1 (Relief’s 3 Oct 13:38 P3 #5)', () => {
    expect([value('apps/web/src/app.css', '.skip-link', 'background'), value('apps/web/src/app.css', '.skip-link', 'color')]).toEqual(['var(--color-surface, #fff)', 'var(--color-ink, #25334b)']);
    expect(Math.round(contrast('#ecf0fb', '#ffffff') * 100) / 100).toBe(1.14);
  });
  test('a pressed colour swatch shows its choice with a shadow, so its focus ring shows, clear of it (Relief’s 3 Oct 13:38 P3 #5)', () => {
    const student = 'apps/web/src/features/student/student.css';
    // An outline there (0,2,1) beat the focus ring (0,1,1).
    expect(value(student, '.color-choices button[aria-pressed=true]', 'outline')).toBe('');
    expect(value(student, '.color-choices button[aria-pressed=true]', 'box-shadow')).toBe('0 0 0 3px var(--color-surface),0 0 0 6px var(--color-ink)');
    // The shadow reaches 6px out; the ring starts at 8px.
    expect(value(student, '.color-choices button:focus-visible', 'outline-offset')).toBe('8px');
  });
  test('the Home ticker clips in its window only, so the Pause button keeps its whole ring (Relief’s 3 Oct 13:38 P3 #5)', () => {
    const student = 'apps/web/src/features/student/student.css';
    expect([value(student, '.ticker', 'overflow'), value(student, '.ticker-window', 'overflow')]).toEqual(['', 'hidden']);
  });
  test('the fixed purple it replaces fell below 3:1 in dark: 2.44:1 on the page, 2.09:1 on the top bar', () => {
    expect([contrast('#663bc4', '#151b2b'), contrast('#663bc4', '#20283b')].map(value => Math.round(value * 100) / 100)).toEqual([2.44, 2.09]);
  });
});
