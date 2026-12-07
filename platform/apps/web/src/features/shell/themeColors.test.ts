import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { contrast, themeColors, themePresets } from './themeColors';

const picks = ['#663bc4', '#7652c8', '#147d92', '#ca506d', '#397c54', '#d78326', '#f7c948', '#ffd66b', '#f59ac1', '#ffffff', '#000000', '#00ffff', '#8fd0c5'];
// Plus a coarse sweep of the whole colour cube.
for (let r = 0; r <= 255; r += 51) for (let g = 0; g <= 255; g += 51) for (let b = 0; b <= 255; b += 51) picks.push(`#${[r, g, b].map(value => value.toString(16).padStart(2, '0')).join('')}`);

describe('theme primary colour always reaches AA', () => {
  for (const dark of [false, true]) {
    test(`${dark ? 'dark' : 'light'} mode, ${picks.length} colours`, () => {
      for (const color of picks) {
        const { primary, onPrimary, soft } = themeColors(color, dark);
      const surfaces = dark ? ['#20283b', '#151b2b'] : ['#ffffff', '#fbf8f3'];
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
/** The padding each side ends with, the shorthand and its longhands read in order, as the cascade reads them (Relief's
 * 3 Oct 16:54 P3 #11). Left to right: inline-start is the left. */
const padding = (file: string, selector: string) => {
  const sides = { top: 0, right: 0, bottom: 0, left: 0 };
  const LONG: Record<string, (keyof typeof sides)[]> = {
    'padding-top': ['top'], 'padding-right': ['right'], 'padding-bottom': ['bottom'], 'padding-left': ['left'], 'padding-block-start': ['top'],
    'padding-block-end': ['bottom'], 'padding-inline-start': ['left'], 'padding-inline-end': ['right'],
  };
  for (const [name, text] of rules.filter(rule => rule.file === file && rule.selector === selector).flatMap(({ body }) => declarations(body))) {
    const v = text.split(/\s+/).map(part => parseFloat(part) || 0);
    if (name === 'padding') [sides.top, sides.right, sides.bottom, sides.left] = [v[0], v[1] ?? v[0], v[2] ?? v[0], v[3] ?? v[1] ?? v[0]];
    else if (name === 'padding-block') [sides.top, sides.bottom] = [v[0], v[1] ?? v[0]];
    else if (name === 'padding-inline') [sides.left, sides.right] = [v[0], v[1] ?? v[0]];
    else for (const side of LONG[name] ?? []) sides[side] = v[0];
  }
  return sides;
};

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
      // The primary itself, by its full name: --color-primary-soft is no ring colour (1:1 on the soft tint; Relief's 16:54 P2).
      .filter(([, colour]) => !/^var\(--color-primary\s*[,)]/.test(colour)).map(([where, colour]) => `${where} → ${colour}`);
    expect(kept.sort()).toEqual([
      // S3 ink ring supersedes the feature-local primary rings. Forced colours use the OS palette.
      'apps/web/src/lantern.css: html body :is(button, a, input, select, textarea, summary, [tabindex]):not(.auth-retry):focus-visible → var(--focus-width) var(--color-focus)',
      'apps/web/src/lantern.css: html body :is(button, a, input, select, textarea, summary, [tabindex]):not(.auth-retry):focus-visible → Highlight',
      // Focus targets of the skip link and the page heading, not controls.
      'apps/web/src/app.css: main → none',
      'apps/web/src/features/shell/platform-shell.css: .app-content:focus → none',
      // P3 /invite: the step heading takes programmatic focus (tabindex -1), not a control. The primary action and
      // focusable Coming soon switch use Lantern Isles' shared ink-ring tokens, as lantern.css does above.
      'apps/web/src/features/parent-invite/parent-invite.css: .pi-main .pi-title:focus → none',
      'apps/web/src/features/parent-invite/parent-invite.css: .pi-primary:focus-visible → var(--focus-width) var(--color-focus)',
      'apps/web/src/features/parent-invite/parent-invite.css: .pi-switch:focus-visible → var(--focus-width) var(--color-focus)',
      // The opened unit's heading, focused by the page when a unit opens (tabindex -1), not a control.
      'apps/web/src/features/student/chart/chart.css: .course-map-unit #unit-heading:focus → none',
      // The staff password page's heading, focused on load and after Save (tabindex -1; Relief 19 Nov D7).
      'apps/web/src/features/auth/auth.css: html body .staff-password-page h1[tabindex="-1"]:focus → none',
      // The registration page's heading, focused when the form turns into the thank-you or the closed notice (tabindex -1).
      'apps/web/src/features/registration/registration.css: .registration-page h1:focus → none',
      // The saved class setups' heading, focused after a setup is deleted (tabindex -1); :focus-visible keeps the primary ring.
      'apps/web/src/features/operations/admin-v2/setup-drafts.css: .setup-drafts h3:focus → none',
      // Parent-link panel result heading (LinkParentPanel.tsx:79,95): receives programmatic focus (tabIndex={-1}), not a control.
      'apps/web/src/features/operations/admin-v2/class-page.css: .admin-parent-link > h4:focus → none',
      // The Parent Home week's today marker: an ink ring round the day's dot, not a focus ring.
      'apps/web/src/features/family/family.css: .family-week-days li[data-today] .family-week-dot → var(--color-ink)',
      // A5 (30 Oct lesson plan): Look here's orange ring round the stage while Look here is pointed at, not a focus ring.
      'courses/posn/src/pysteps.css: .py-player[data-kind=code] .pc-game-slot[data-look-ring] → #ea580c',
      // B1 (30 Oct lesson plan): the task card's Look here ring on any step kind, the same pointer marker.
      'courses/posn/src/pysteps.css: .py-player [data-look-ring] → #ea580c',
      // REWORK (Owner 30 Oct 20:42): the same pointer marker, drawn inside its target so the page's clip never cuts it.
      'courses/posn/src/lesson-rework.css: html[data-lesson-layout=rework] .py-player:not(#rw) [data-look-ring] → #ea580c',
      // REWORK (Relief 31 Oct 07:02): the step's heading, focused when a step opens (tabindex -1), not a control.
      'courses/posn/src/lesson-rework.css: html[data-lesson-layout=rework] .py-player .py-heading>h2:focus:not(#rw) → none',
      // Scored full test (Relief 19 Nov item 6): the result page's heading, focused when the summary opens (tabindex -1), not a control.
      'courses/posn/src/pysteps.css: .py-player[data-test] .py-test-result>h2:focus → none',
      // Self-score 19 Nov round 6: a lesson's done heading, focused when the done page opens (tabindex -1), not a control.
      'courses/posn/src/pysteps.css: .py-player .py-done>h2[tabindex="-1"]:focus → none',
      // Two staff views, which always show the light default theme.
      'apps/web/src/features/operations/extra-withdrawal.css: .extra-withdrawal [role="alert"]:focus-visible → var(--accent)',
      'apps/web/src/features/operations/reports.css: .report-review-context a:focus-visible → currentColor',
      // The POSN game view's dark panel (#141a2b), where the primary is about 2.2:1: a light teal ring, about 9.5:1 there.
      'courses/posn/src/trace.css: .trace-game .trace-game-dot:focus-visible → #4fd1c5',
      // The slimes on the game's pastel sky (Relief's 10 Oct 07:06 notes): a dark ring, about 13:1 there.
      'courses/posn/src/trace.css: .trace-game-scene .trace-game-slot:focus-visible → #1b2440',
      // The engine's stones and plots stand on the same pastel ground (brief B5, R2: the one round tracker).
      'courses/posn/src/trace.css: .trace-game-scene .scene-stone:focus-visible,.trace-game .scene-plot:focus-visible,.trace-game .garden-plot:focus-visible,.trace-game .garden-packet:focus-visible → #1b2440',
      // The garden's and the train's tags stand on their pastel scenes: the dark ring, as the slimes' (10 Oct).
      'courses/posn/src/trace.css: .trace-game .trace-garden-tag:focus-visible → #1b2440',
      // "Try it freely" (HKICO M3): the sandbox dialog, focused when it opens (tabindex -1), not a control.
      'courses/posn/src/blocks/blocks.css: .block-sandbox:focus → none',
      // The Scratch look's category column (Stage FIX, Relief 27 Oct 20:41 #7): Blockly focuses the container, and the primary
      // ring is drawn on the row inside it instead (the column clips a ring outside).
      'apps/web/src/features/operations/admin-v2/payroll-preview.css: .payroll-preview-btn:focus-visible → var(--amethyst)',
      'apps/web/src/features/operations/admin-v2/payroll-preview.css: .payroll-preview-input:focus → var(--amethyst)',
      'apps/web/src/features/operations/admin-v2/payroll-preview.css: .payroll-tab-btn:focus-visible → var(--amethyst)',
      'courses/posn/src/blocks/blocks.css: .block-editor[data-look=scratch] .blocklyToolboxCategoryContainer → none',
      // The kit's house ring (S3, tokens.css): --color-focus, the theme's ink, as lantern.css draws it. The map's controls
      // stand on the map grounds, so their ring is checked on those grounds below ("the map grounds").
      'packages/ui/src/map.css: .kit-map-card:focus-visible → var(--focus-width) var(--color-focus)',
      'packages/ui/src/map.css: .kit-map-go:focus-visible → var(--focus-width) var(--color-focus)',
      'packages/ui/src/map.css: .kit-map-stop:focus-visible → var(--focus-width) var(--color-focus)',
      'apps/web/src/features/student/chart/chart.css: .course-map-modes button:focus-visible → var(--focus-width) var(--color-focus)',
      'apps/web/src/features/student/chart/course-sea.css: .course-sea-open:focus-visible → var(--focus-width) var(--color-focus)',
      'apps/web/src/features/student/chart/desert-map.css: button.desert-map-pill:focus-visible → var(--focus-width) var(--color-focus)',
      'packages/ui/src/game.css: .kit-game-card:focus-visible → var(--focus-width) var(--color-focus)',
      'packages/ui/src/game.css: .kit-game-next:focus-visible → var(--focus-width) var(--color-focus)',
      // C3 game zone: the move keys sit on the Midnight Ink dock, where a purple ring would barely show; the ring is the
      // light surface colour there (the keys themselves are the primary).
      'packages/ui/src/gameZone.css: .kit-gamezone-dock .kit-move-key:focus-visible → var(--surface)',
      // Frost uses a fixed light dock; its dark ink ring remains visible regardless of the learner accent.
      'apps/web/src/features/student/players/grid.css: .ck .kit-gamezone[data-world=frost] .kit-gamezone-dock .kit-move-key:focus-visible → var(--ink)',
      // The lit lantern outline is a terrain-state cue that survives Lite, not a focus ring.
      'apps/web/src/features/student/players/grid.css: .ck [data-terrain=lantern] .kit-gamezone-board-slot .kit-grid-tile[data-lit] → var(--island-desert-ink)',
      // Camp s6 fallback board (QA #8436): the ember lit-lantern tile and the lantern sign's edge are state cues that survive
      // Lite (outline, no glow); neither is a control or a focus ring.
      'apps/web/src/features/student/players/knight/desertStage.css: .ck [data-terrain=lantern] .kit-gamezone-board-slot .ck-desert-stage .kit-grid-tile[data-lit] → var(--ck-ember)',
      'apps/web/src/features/student/players/knight/desertStage.css: .ck-lantern-sign → var(--island-desert-soft)',
      'apps/web/src/features/student/players/knight/desertStage.css: .ck-lantern-sign[data-lit] → var(--ink)',
      // BUG-001: goal and disabled-state outlines are semantic borders, not keyboard focus indicators.
      'packages/ui/src/grid.css: .kit-grid-tile[data-kind=flag] → var(--trail-now-edge)',
      'packages/ui/src/grid.css: .kit-program-controls button:disabled → var(--color-input-border)',
      // Rubble uses a decorative outline; PlayGame uses the shared focus token.
      'packages/ui/src/grid.css: .kit-grid-tile[data-kind=rubble][data-guardian-state=rubble] → var(--map-stone-dark)',
      'packages/ui/src/playGame.css: .kit-play-tile:focus-visible, .kit-play-bin:focus-visible, .kit-play-undo:focus-visible → var(--focus-width) var(--color-focus)',
      // The game's missed row: a dashed edge drawn inside the row (offset -2px) beside its words, not a focus ring.
      'packages/ui/src/game.css: .kit-game-row[data-state=miss] → var(--edge-strong)',
      // The expedition's places: no ring on a mouse click only; :focus-visible keeps the house ring.
      'apps/web/src/features/student/expedition/expedition.css: .exp-place:focus → none',
      // S1 Harbor (#8735): on the dark harbour sea a purple ring would barely show, so the sea's controls and its focused
      // heading (tabindex -1, :focus has none) use the harbour gold; the light story card keeps the house rings.
      'apps/web/src/features/student/harbor/harbor-lobby.css: .harbor-atlas button:focus-visible, .harbor-atlas a:focus-visible → var(--focus-width) var(--harbor-gold)',
      'apps/web/src/features/student/harbor/harbor-lobby.css: .harbor-atlas-bar h2:focus → none',
      'apps/web/src/features/student/harbor/harbor-lobby.css: .harbor-atlas-bar h2:focus-visible → var(--focus-width) var(--harbor-gold)',
      'apps/web/src/features/student/harbor/harbor-lobby.css: .harbor-dispatch a:focus-visible → var(--focus-width) var(--color-focus)',
      'apps/web/src/features/student/harbor/harbor-lobby.css: .harbor-jump:focus-visible → var(--focus-width) var(--color-focus)',
      'apps/web/src/features/student/harbor/harbor-lobby.css: .harbor-talk:focus-visible → var(--focus-width) var(--color-primary)',
      // HARBOR-10558 Lobby sea: a focused island rings its name in the harbour gold (the island art itself has no ring);
      // the camp story's Talk sits on the light card and keeps the house focus ring. r5: the Mars and HKICO wallpapers'
      // Talk buttons share that rule (same ring, one selector list); r6 adds the Coding Knight Overlook (Owner #11127).
      'apps/web/src/features/student/harbor/harbor-sea.css: .harbor-atlas[data-lobby] .harbor-sea[data-view="map"] .harbor-island:focus-visible .harbor-island-name → var(--focus-width) var(--harbor-gold)',
      'apps/web/src/features/student/harbor/harbor-sea.css: .harbor-atlas[data-lobby] .harbor-sea[data-view="map"] .harbor-island:focus-visible → none',
      'apps/web/src/features/student/harbor/harbor-story.css: .harbor :is([data-story="lanterns"], [data-wallpaper="mars"], [data-wallpaper="hkico"], [data-wallpaper="ck-overlook"]) .harbor-talk:focus-visible → var(--focus-width) var(--color-focus)',
      // Quest Picker (S1, Owner #7242/#11777): the module banner is the dark harbour sea or a dusk scene, where a purple ring
      // would barely show; its Talk and Explore take the lamp gold, as the harbour does. The rest of the page keeps the house ring.
      'apps/web/src/features/student/quest/quest-picker.css: .quest-banner a:focus-visible, .quest-banner button:focus-visible → var(--focus-width) var(--map-lamp)',
    ].sort());
  });
  // The colours of every background gradient, from every sheet. A light rule's colours count in dark mode too, unless a
  // :root[data-theme=dark] rule replaces it. The theme's own colours (the surface, the soft tint, the page) are checked
  // above. A fill that is no backdrop is named: the custom colour's swatch, the XP bar, the staff pay bars, and the POSN
  // code view's own scroll shadows (a focusable list whose ring is drawn outside it). Any other colour must be one the
  // reader converts (#abc to #aabbccdd, rgb(), white, black), or the test fails: hsl(), a named colour, currentColor,
  // color-mix() (Relief's 3 Oct 16:54 P3 #2).
  const DARK = ':root[data-theme=dark] ';
  const FILLS = ['.theme-custom-swatch', '.xp-bar span', ".pay-visual [data-kind='waiting'], .pay-visual [data-kind='submitted']", ".pay-visual [data-kind='rejected']", ".pay-visual [data-kind='cancelled-history']", '.trace-code-lines',
    // The lobby C+B's XP fill, its quest card's label badge and the dashed voyage connector: fills with no control inside (21 Oct lobby).
    // (.quest-scroll-badge left this list in Part 2 fix pass 2: it is one solid token fill now, white on it 5.8:1.)
    '.lobby-xp-fill', '.voyage-chain-link',
    // Q7 G1 Pong's desert trail (pysteps/trek.css): the wrong-verdict gust over the sand. The trail draws no control (the 3D
    // stage's view buttons are left out in trail mode; Pong, the bubbles and the gust take no pointer or focus). Since P6 the
    // sand band itself is a flat sky colour with drawn layers, no gradient, so it is no longer named here.
    '.trek-gust', '.sand-seal-stage-canvas',
    // Camp s6 fallback board: the fog over the hidden route until its lantern is lit. A fog tile holds no control and no words.
    '.ck [data-terrain=lantern] .ck-desert-stage .kit-grid .kit-grid-tile[data-fog]',
    // H8 (8) (lesson-rework.css): the code box's sideways scroll shade, light and dark. The box (LineRunner's figure) holds
    // only the program's lines; it is focusable only while it scrolls, and its ring is drawn outside it, as .trace-code-lines.
    'html[data-lesson-layout=rework] .py-player:not(#rw) .py-code', 'html[data-lesson-layout=rework][data-theme=dark] .py-player:not(#rw) .py-code'];
  // The maps' 2D grounds (MAP and P2): the desert's sand and the all-courses sea, drawn with tokens and color-mix(). Their
  // controls ring in the house ink (--color-focus), not the primary, so they are checked on their own below.
  const MAP_GROUNDS = ['.kp-map-flat', '.desert-map-flat', '.course-sea-flat'];
  const MARS_GROUNDS = ['.mars-board'];
  const gradients = rules.filter(({ body }) => declarations(body).some(([name, text]) => /^background(?:-image)?$/.test(name) && /gradient\(/.test(text)));
  const replaced = new Set(gradients.filter(({ selector }) => selector.startsWith(DARK)).map(({ selector }) => selector.slice(DARK.length)));
  /** #abc, #abcd, #aabbcc, #aabbccdd, rgb() and rgba() as #aabbcc (the alpha left out), white and black too. */
  const hex = (colour: string) => {
    const short = /^#([0-9a-f]{3,4})$/i.exec(colour); if (short) return `#${[...short[1].slice(0, 3)].map(digit => digit + digit).join('')}`.toLowerCase();
    if (/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(colour)) return colour.slice(0, 7).toLowerCase();
    const rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(colour); if (rgb) return `#${rgb.slice(1, 4).map(part => Number(part).toString(16).padStart(2, '0')).join('')}`;
    return ({ white: '#ffffff', black: '#000000' } as Record<string, string>)[colour.toLowerCase()] ?? null;
  };
  /** A background value's parts: split at spaces, commas and slashes outside brackets, a gradient's own parts read alike. */
  const parts = (text: string): string[] => {
    const out: string[] = []; let depth = 0; let token = '';
    for (const char of text.replace(/!important\s*$/i, '')) {
      if (char === '(') depth++; else if (char === ')') depth--;
      if (depth === 0 && /[\s,/]/.test(char)) { if (token) out.push(token); token = ''; } else token += char;
    }
    if (token) out.push(token);
    return out.flatMap(part => { const gradient = /^(?:repeating-)?(?:linear|radial|conic)-gradient\(([\s\S]*)\)$/i.exec(part); return gradient ? parts(gradient[1]) : [part]; });
  };
  /** A gradient's words that are no colour: directions, shapes, positions, sizes, repeats, boxes, lengths and angles, and
   * transparent, which shows what lies behind it. */
  const SYNTAX = /^(?:to|left|right|top|bottom|center|circle|ellipse|at|closest-side|closest-corner|farthest-side|farthest-corner|in|srgb|no-repeat|repeat|repeat-x|repeat-y|space|round|local|scroll|fixed|padding-box|border-box|content-box|cover|contain|auto|transparent|none|-?[\d.]+(?:%|px|em|rem|deg|turn|rad|grad|vw|vh|ch)?)$/i;
  const THEME = /^var\(--color-(?:surface|primary-soft|background)\s*(?:,[^)]*)?\)$/;
  /** A colour's alpha, 0 to 1: rgb()/rgba()'s fourth part (a number or a %) or #rgba/#rrggbbaa; 1 for any other colour. */
  const alpha = (colour: string) => {
    const fn = /^rgba?\([^,)]*,[^,)]*,[^,)]*,\s*([\d.]+)(%?)\s*\)$/i.exec(colour) ?? /^rgba?\([^)]*\/\s*([\d.]+)(%?)\s*\)$/i.exec(colour);
    if (fn) return Number(fn[1]) / (fn[2] ? 100 : 1);
    const hexa = /^#(?:[0-9a-f]{3}([0-9a-f])|[0-9a-f]{6}([0-9a-f]{2}))$/i.exec(colour);
    return hexa ? parseInt(hexa[1] ? hexa[1] + hexa[1] : hexa[2], 16) / 255 : 1;
  };
  // A see-through stop is a shade over the box's own fill (H8's scroll shades: navy at 16% over the theme's surface), not a
  // backdrop of its own: it is checked as it shows, laid over each of the theme's own colours (the surface and the page).
  const ends = { light: new Set<string>(), dark: new Set<string>() }; const shades = { light: new Set<string>(), dark: new Set<string>() };
  const unknown: string[] = [];
  for (const { file, selector, body } of gradients) {
    if (FILLS.includes(selector) || MAP_GROUNDS.includes(selector) || MARS_GROUNDS.includes(selector)) continue;
    for (const [name, text] of declarations(body)) if (/^background(?:-image|-color)?$/.test(name)) for (const part of parts(text)) {
      if (SYNTAX.test(part) || THEME.test(part)) continue;
      const six = hex(part);
      if (!six) { unknown.push(`${file}: ${selector} ${part}`); continue; }
      const a = alpha(part); const into = a < 1 ? shades : ends; const key = a < 1 ? `${six}@${Math.round(a * 100) / 100}` : six;
      if (selector.startsWith(DARK)) into.dark.add(key); else { into.light.add(key); if (!replaced.has(selector)) into.dark.add(key); }
    }
  }
  /** fg laid over bg at alpha a, as #rrggbb. */
  const over = (fg: string, a: number, bg: string) => `#${[1, 3, 5].map(i => Math.round(parseInt(fg.slice(i, i + 2), 16) * a + parseInt(bg.slice(i, i + 2), 16) * (1 - a))
    .toString(16).padStart(2, '0')).join('')}`;
  const THEME_GROUNDS = { light: ['#ffffff', '#fbf8f3'], dark: ['#20283b', '#151b2b'] };
  test('the backdrop gradients’ colours, read from every sheet in any form (Relief’s 3 Oct 13:38 P3 #3)', () => {
    expect([[...ends.light], [...ends.dark]]).toEqual([['#fff4d6'], ['#3a2f14']]);
    expect([[...shades.light], [...shades.dark]]).toEqual([['#1b2440@0.16'], ['#1b2440@0.16']]);
    // Exact decorative board gradients; these do not serve as text backdrops.
    // Circuit art sits behind the board; bridge stripes are inside a non-interactive tile marker.
    expect(unknown.sort()).toEqual([
      'apps/web/src/features/student/players/grid.css: .ck-circuit-backdrop var(--circuit-base)',
      'apps/web/src/features/student/players/grid.css: .ck-circuit-backdrop var(--circuit-base)',
      'apps/web/src/features/student/players/grid.css: .ck-circuit-backdrop var(--circuit-tile)',
      'apps/web/src/features/student/players/grid.css: .ck-circuit-backdrop span var(--circuit-trace)',
      'apps/web/src/features/student/players/grid.css: .ck-circuit-marker[data-piece=bridge] var(--circuit-base)',
      'apps/web/src/features/student/players/grid.css: .ck-circuit-marker[data-piece=bridge] var(--circuit-powered)',
      'apps/web/src/features/student/players/grid.css: .ck-circuit-marker[data-piece=bridge] var(--circuit-powered)',
      'packages/ui/src/gameZone.css: .kit-gamezone[data-world=desert][data-bloom]::after color-mix(in oklab, var(--island-garden) 35%, transparent)',
      'packages/ui/src/grid.css: .kit-grid-bridge-support var(--map-stone-open)',
      'packages/ui/src/grid.css: .kit-grid-bridge-support var(--map-stone-dark)',
      'packages/ui/src/grid.css: .kit-grid-bridge-plank var(--map-stone-open)',
      'packages/ui/src/grid.css: .kit-grid-bridge-plank color-mix(in oklab,var(--map-stone-open) 45%,var(--map-stone-dark))',
      'packages/ui/src/grid.css: 18% var(--map-lamp)',
      'packages/ui/src/grid.css: 18% var(--color-look)',
      // S1 Harbor (#8735): the picture sea's waves (Lite / no WebGL) and the HKICO desert cover's sand; no text sits on them.
      'apps/web/src/features/student/harbor/harbor-lobby.css: .harbor-dispatch-art[data-cover="render"] var(--island-desert)',
      'apps/web/src/features/student/harbor/harbor-lobby.css: .harbor-dispatch-art[data-cover="render"] var(--island-desert-soft)',
      'apps/web/src/features/student/harbor/harbor-lobby.css: .harbor-waves color-mix(in oklab, var(--harbor-sea) 80%, var(--map-sea))',
      'apps/web/src/features/student/harbor/harbor-lobby.css: .harbor-waves var(--harbor-sea-line)',
      // HARBOR-10558: the Lobby's blue picture sea (the same waves, Lobby sea tokens); no text sits on them.
      'apps/web/src/features/student/harbor/harbor-sea.css: .harbor-atlas[data-lobby] .harbor-waves color-mix(in srgb, var(--map-lobby-sea-shallows) 27%, transparent)',
      'apps/web/src/features/student/harbor/harbor-sea.css: .harbor-atlas[data-lobby] .harbor-waves color-mix(in srgb, var(--map-lobby-sea-shallows) 34%, transparent)',
      'apps/web/src/features/student/harbor/harbor-sea.css: .harbor-atlas[data-lobby] .harbor-waves var(--harbor-sea)',
      'apps/web/src/features/student/harbor/harbor-sea.css: .harbor-atlas[data-lobby] .harbor-waves var(--harbor-sea-deep)',
      'apps/web/src/features/student/harbor/harbor-sea.css: .harbor-atlas[data-lobby] .harbor-waves var(--harbor-sea-deep)',
    ].sort());
    expect(gradients.filter(({ selector }) => FILLS.includes(selector)).map(({ selector }) => selector)).toEqual(expect.arrayContaining(FILLS));
    expect(gradients.filter(({ selector }) => MAP_GROUNDS.includes(selector)).map(({ selector }) => selector)).toEqual(expect.arrayContaining(MAP_GROUNDS));
    expect(gradients.filter(({ selector }) => MARS_GROUNDS.includes(selector)).map(({ selector }) => selector)).toEqual(expect.arrayContaining(MARS_GROUNDS));
  });
  test('the Mars stage ground: the two-tone ink ring keeps 3:1 across every gradient shade in light and dark, with forced-colors preserved', () => {
    const mars = 'apps/web/src/features/student/players/mars/mars.css';
    const marsInk = value(mars, '.mars-player', '--mars-ink');
    const marsSurface = value(mars, '.mars-player', '--mars-surface');
    expect([marsInk, marsSurface]).toEqual(['#2a1a16', '#fffaf3']);
    // Mars stage sets the two-tone ink ring tokens so any focusable element inside keeps high contrast in both light and dark themes.
    expect(value(mars, '.mars-stage', '--color-focus')).toBe('var(--mars-ink)');
    expect(value(mars, '.mars-stage', '--color-focus-offset')).toBe('var(--mars-surface)');
    expect(value(mars, '.mars-board', 'background')).toBe('linear-gradient(180deg, #e7a57a, #c46a46)');
    // Current-step decoration uses box-shadow rather than outline so it never overrides keyboard :focus-visible, and no low-contrast rust ring overrides lantern.css.
    expect(value(mars, '.mars-steps [data-state=now] button', 'outline')).toBe('');
    expect(value(mars, '.mars-steps button:focus-visible', 'outline')).toBe('');
    expect(value(mars, '.mars-btn:focus-visible', 'outline')).toBe('');
    const lantern = readFileSync(new URL('../../lantern.css', import.meta.url), 'utf8');
    expect(lantern).toMatch(/@media\s*\(forced-colors:\s*active\)\s*\{[^}]*outline:\s*3px\s+solid\s+Highlight;\s*box-shadow:\s*none;/);
    const lerp = (a: string, b: string, t: number) => `#${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const shade = lerp('#e7a57a', '#c46a46', t);
      expect(contrast(marsInk, shade), `Mars ink ring on ${shade} (t=${t})`).toBeGreaterThanOrEqual(3);
    }
    expect(contrast(marsInk, marsSurface), 'Mars ink ring vs offset stroke').toBeGreaterThanOrEqual(4.5);
  });
  test('the map grounds: the ink ring keeps 3:1 on the sand and the sea in both themes, and the bar and cards keep their words (MAP dark fix)', () => {
    const tokens = 'packages/ui/src/tokens.css', map = 'packages/ui/src/map.css';
    // The tokens the grounds are made of, read from the sheet, so the numbers below follow them.
    const SAND = value(tokens, ':root', '--island-desert-soft'), SAND_INK = value(tokens, ':root', '--island-desert-ink');
    const MEADOW = value(tokens, ':root', '--island-meadow'), PAPER = value(tokens, ':root', '--surface'), INK = value(tokens, ':root', '--ink');
    expect([SAND, SAND_INK, MEADOW, PAPER, INK]).toEqual(['#f4e3bc', '#8a5a2b', '#2ba59a', '#ffffff', '#1b2440']);
    expect(value(tokens, ':root', '--island-meadow-soft')).toBe('color-mix(in oklab, var(--island-meadow) 16%, var(--color-surface))');
    const DARK_INK = '#ecf0fb', DARK_MUTED = '#b7c3dc', [SURFACE] = THEME_GROUNDS.dark;
    // The sand is light in both themes (as the 3D desert is): its far dunes take the paper white, not the theme's surface.
    for (const [file, selector] of [['apps/web/src/features/student/chart/desert-map.css', '.desert-map-flat'], ['apps/web/src/dev/kit-page.css', '.kp-map-flat']])
      expect(value(file, selector, 'background'), selector).toMatch(/linear-gradient\(180deg, var\(--surface\) 0%, var\(--island-desert-soft\)/);
    // On the sand the ring is the paper theme's ink in the dark theme too (the dark theme's light ink was 1.1:1 there).
    expect(value(map, ':root[data-theme=dark] .kit-map:not([data-ground=sea]) .kit-map-stage', '--color-focus')).toBe('var(--ink)');
    expect(value(map, ':root[data-theme=dark] .kit-map[data-ground=sea]', '--kit-map-ground-ink')).toBe('color-mix(in oklab, var(--island-meadow) 60%, var(--color-ink))');
    // These sRGB estimates are regression checks, not measurements of the browser's Oklab mix.
    // Final rendered ground, text and focus-ring contrast still require the live gate.
    const sand = [PAPER, SAND, over(SAND_INK, 0.14, SAND), over(SAND_INK, 0.07, SAND)];
    const seaLight = over(MEADOW, 0.16, '#ffffff'), seaDark = over(MEADOW, 0.16, SURFACE);
    const sea = { light: ['#ffffff', seaLight, over(MEADOW, 0.26, seaLight), over('#ffffff', 0.46, seaLight)], dark: [SURFACE, seaDark, over(MEADOW, 0.26, seaDark), over(SURFACE, 0.46, seaDark)] };
    for (const ground of sand) expect(contrast(INK, ground), `ink ring on sand ${ground}`).toBeGreaterThanOrEqual(3);
    for (const ground of sea.light) expect(contrast(INK, ground), `ink ring on the light sea ${ground}`).toBeGreaterThanOrEqual(3);
    for (const ground of sea.dark) expect(contrast(DARK_INK, ground), `light ink ring on the dark sea ${ground}`).toBeGreaterThanOrEqual(3);
    // The dark sea's ground ink (stop marks, trail dots, edges) reads on the dark sea; the bar and the cards take 16% of the
    // ground ink over the dark surface, and the dark ink and muted words keep 4.5:1 there.
    const seaInkDark = over(MEADOW, 0.6, DARK_INK);
    expect(contrast(seaInkDark, seaDark)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(seaInkDark, SURFACE)).toBeGreaterThanOrEqual(3);
    // Every card, including a locked card, must replace the light tag fill under dark-theme words.
    expect(value(map, ':root[data-theme=dark] .kit-map-bar, :root[data-theme=dark] .kit-map-card', 'background'))
      .toBe('color-mix(in oklab, var(--kit-map-ground-ink) 16%, var(--color-surface))');
    expect(value(map, ':root[data-theme=dark] .kit-map-card[aria-pressed=true]', 'background'))
      .toBe('color-mix(in oklab, var(--color-primary) 18%, var(--color-surface))');
    expect(value(map, ':root[data-theme=dark] .kit-map-card-count', 'color')).toBe('var(--color-muted)');
    for (const tint of [over(SAND_INK, 0.16, SURFACE), over(seaInkDark, 0.16, SURFACE)]) for (const words of [DARK_INK, DARK_MUTED])
      expect(contrast(words, tint), `${words} on ${tint}`).toBeGreaterThanOrEqual(4.5);
  });
  test('a shade’s alpha is read in every form', () => {
    expect(['rgb(27 36 64 / .16)', 'rgba(27,36,64,.16)', 'rgb(27 36 64 / 16%)', '#1b244029', '#1b2440', 'rgb(27 36 64)'].map(c => Math.round(alpha(c) * 100) / 100))
      .toEqual([0.16, 0.16, 0.16, 0.16, 1, 1]);
    expect(over('#000000', 0.5, '#ffffff')).toBe('#808080');
  });
  for (const dark of [false, true]) {
    test(`${dark ? 'dark' : 'light'} mode: 3:1 or more on those ends and shades, ${picks.length} colours`, () => {
      const mode = dark ? 'dark' : 'light';
      const grounds = [...ends[mode], ...[...shades[mode]].flatMap(key => { const [six, a] = key.split('@'); return THEME_GROUNDS[mode].map(bg => over(six, Number(a), bg)); })];
      for (const color of picks) for (const end of grounds) expect(contrast(themeColors(color, dark).primary, end), `${color} on ${end}`).toBeGreaterThanOrEqual(3);
    });
  }
  test('the Luau player: the symbol strip and the pressed buttons take the soft tint, and the strip has room for the ring (Relief’s 3 Oct 13:38 P3 #4)', () => {
    const luau = 'courses/luau/src/playground.css';
    // Their fixed light colours put the dark theme's ring at 2.1-2.2:1; the soft tint keeps it 4.5:1 or more.
    expect(value(luau, '.luau-code-pane .code-keys', 'background')).toBe('var(--color-primary-soft,#eee8fa)');
    expect([value(luau, '.luau-playground button[aria-pressed=true]', 'background'), value(luau, '.luau-playground button[aria-pressed=true]', 'color')])
      .toEqual(['var(--color-primary-soft,#ede5fc)', 'var(--color-primary,#5830a8)']);
    // The ring is drawn 4px out and 3px wide, inside the strip's scroll box and Run's box: every side, the shorthand and
    // its longhands read in order (Relief's 3 Oct 13:38 P3 #4, 16:54 P3s #3 and #11).
    for (const box of ['.luau-code-pane .code-keys', '.luau-editor-actions']) expect(Math.min(...Object.values(padding(luau, box))), box).toBeGreaterThanOrEqual(7);
    // A focused key or part is lifted over its neighbours, which were painted over one side of its ring (the keys are 4px
    // apart, the parts touch). Not the phone's Run button, which is position:fixed.
    const lifted = '.luau-code-pane .code-keys button:focus-visible,.luau-world-pane button:focus-visible';
    expect([value(luau, lifted, 'position'), value(luau, lifted, 'z-index')]).toEqual(['relative', '1']);
  });
  test('the Luau answer box, the robotics guide’s code and Luau’s Run buttons follow the theme (Relief’s 3 Oct 16:54 P3s #4 and #5)', () => {
    // A light fill under the dark theme's light ink was 1.01:1; the soft tint keeps the ink readable in both modes.
    expect(value('courses/luau/src/playground.css', '.luau-guide-pane pre', 'background')).toBe('var(--color-primary-soft,#f3eff9)');
    expect(value('courses/robotics/src/course.css', '.robot-course-guide pre', 'background')).toBe('var(--color-primary-soft,#f1edf8)');
    // The Run buttons were the fixed purple in every theme.
    const luau = 'courses/luau/src/playground.css';
    expect([value(luau, '.luau-editor-actions>button:first-child', 'background'), value(luau, '.luau-editor-actions>button:first-child', 'color')]).toEqual(['var(--color-primary,#663bc4)', 'var(--color-on-primary,#fff)']);
    expect([value(luau, '.luau-mobile-run', 'background'), value(luau, '.luau-mobile-run', 'color')]).toEqual(['var(--color-primary,#663bc4)!important', 'var(--color-on-primary,#fff)!important']);
    // Ink on the soft tint, light and dark, for the presets.
    for (const color of themePresets.map(preset => preset.color)) for (const dark of [false, true]) expect(contrast(dark ? '#ecf0fb' : '#25334b', themeColors(color, dark).soft), `${color} ${dark}`).toBeGreaterThanOrEqual(4.5);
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
    // The shadow reaches 6px out; the ring starts at 8px, and the focused swatch is lifted over a pressed neighbour's
    // shadow, which was painted over a piece of its ring (Relief's 3 Oct 16:54 P3 #9).
    expect(['outline-offset', 'position', 'z-index'].map(property => value(student, '.color-choices button:focus-visible', property))).toEqual(['8px', 'relative', '1']);
  });
  test('the Home dock clips its art only, so the Pause button keeps its whole ring (Relief’s 3 Oct 13:38 P3 #5)', () => {
    const student = 'apps/web/src/features/student/dock/dock.css';
    // Nothing on the dock itself clips: no overflow (or its longhands), paint containment or clip (Relief's 16:54 P3 #11).
    const clips = rules.filter(({ file, selector }) => file === student && ['.dock-hero', '.dock-content', '.dock-controls'].includes(selector)).flatMap(({ body }) => declarations(body))
      .filter(([name, text]) => (/^overflow(?:-x|-y|-block|-inline)?$/.test(name) && text !== 'visible') || (name === 'contain' && /paint|strict|content/.test(text)) || /^clip(?:-path)?$/.test(name));
    expect(clips).toEqual([]);
    expect(value(student, '.dock-art', 'overflow')).toBe('hidden');
  });
  test('the fixed purple it replaces fell below 3:1 in dark: 2.44:1 on the page, 2.09:1 on the top bar', () => {
    expect([contrast('#663bc4', '#151b2b'), contrast('#663bc4', '#20283b')].map(value => Math.round(value * 100) / 100)).toEqual([2.44, 2.09]);
  });
});

// HOTFIX-D (Relief 1 Nov 10:49, the Owner's dark-mode report): the simulator output, the step cards, the stepper, the trace
// answer, the eyebrow, the Blockly palette and the Luau lines in dark mode. Each light tint mixes into the dark surface and
// each tone takes its light shade there, so text keeps 4.5:1 and edges and marks 3:1; the light rules stay as they were.
describe('HOTFIX-D dark-mode text (Relief 1 Nov 10:49)', () => {
  const D = ':root[data-theme=dark] ';
  const SURFACE = '#20283b', PAGE = '#151b2b', INK = '#ecf0fb', MUTED = '#b7c3dc';
  /** color-mix(in srgb, a pct%, b) of two #aabbcc colours. */
  const mix = (a: string, pct: number, b: string) => `#${[1, 3, 5].map(at => Math.round(parseInt(a.slice(at, at + 2), 16) * pct / 100 + parseInt(b.slice(at, at + 2), 16) * (1 - pct / 100))
    .toString(16).padStart(2, '0')).join('')}`;
  const reads = (pairs: [string, string][], least: number) => { for (const [fg, bg] of pairs) expect(contrast(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(least); };
  const steps = 'courses/posn/src/pysteps.css', trace = 'courses/posn/src/trace.css', map = 'courses/posn/src/components/lesson-map.css';
  const blocks = 'courses/posn/src/blocks/blocks.css', luau = 'courses/luau/src/playground.css', app = 'apps/web/src/app.css';
  const GREEN = mix('#22c55e', 18, SURFACE), ORANGE = mix('#f97316', 18, SURFACE), SLATE = mix('#94a3b8', 14, SURFACE);
  test('the simulator output: the goal row, the code card, the verdicts, the choices and the tray', () => {
    expect([value(steps, `${D}.pc-goal code`, 'color'), value(steps, `${D}.pc-goal-got code`, 'color'), value(steps, `${D}.pc-goal[data-match=false] .pc-goal-got code`, 'color')])
      .toEqual(['#86efac', 'var(--color-ink)', '#fdba74']);
    expect(value(steps, `${D}.py-code`, 'background')).toBe('var(--color-background)');
    expect(value(steps, `${D}.py-verdict[data-verdict=right]`, 'background')).toBe('color-mix(in srgb,#22c55e 18%,var(--color-surface))');
    expect(value(steps, `${D}.py-verdict[data-verdict=look]`, 'background')).toBe('color-mix(in srgb,#f97316 18%,var(--color-surface))');
    expect(value(steps, `${D}.py-tray>.py-verdict`, 'color')).toBe('var(--color-ink)');
    expect(value(steps, `${D}.py-player[data-kind]:not([data-done]) .py-tray[data-plain]`, '--tray-tone')).toBe('#fdba74');
    expect(value(steps, `${D}.py-player[data-kind]:not([data-done]) .py-tray[data-drawer]:not(#rw):not(#rw)`, '--rw-tone')).toBe('#fdba74');
    expect(value(steps, `${D}.py-checked:not(#rw):not(#rw)`, 'color')).toBe('#86efac');
    reads([['#86efac', SURFACE], ['#86efac', PAGE], ['#fdba74', SURFACE], ['#cbd5e1', SURFACE], ['#a5b4fc', SURFACE], [MUTED, SURFACE], [INK, PAGE], [INK, GREEN], [INK, ORANGE], [INK, SLATE],
      ['#fdba74', ORANGE], [MUTED, GREEN], [MUTED, ORANGE], [INK, mix('#eab308', 20, SURFACE)], [INK, mix('#f59e0b', 18, SURFACE)]], 4.5);
    reads([['#4ade80', SURFACE], ['#fb923c', SURFACE], ['#94a3b8', SURFACE], ['#facc15', mix('#eab308', 20, SURFACE)], ['#ffffff', '#1f7a4d'], ['#ffffff', '#a8490c']], 3);
  });
  test('the trace answer card, its line numbers and the run log', () => {
    const answer = mix('#f59e0b', 10, SURFACE);
    expect(value(trace, `${D}.trace-answer-story`, 'color')).toBe('#e7c98f');
    expect(value(trace, `${D}.trace-player[data-wide] .trace-panel>.trace-answer`, 'background')).toBe('color-mix(in srgb,#f59e0b 10%,var(--color-surface))');
    expect(value(trace, `${D}.trace-runlog-lines`, 'background')).toBe('var(--color-background)');
    reads([['#e7c98f', answer], [INK, answer], [MUTED, answer], [MUTED, mix('#000000', 45, PAGE)], [MUTED, PAGE], ['#86efac', PAGE], ['#fdba74', ORANGE], [INK, ORANGE]], 4.5);
  });
  test('the stepper’s pills, the eyebrow and the Blockly palette', () => {
    expect(value(map, `${D}.py-map li[data-done]:not([data-now])>*`, 'color')).toBe('#bbf7d0');
    expect(value(map, `${D}.py-map li[data-star]:not([data-now])>*`, 'color')).toBe('#fcd34d');
    expect(value(map, `${D}.py-map li[data-now] .py-map-count`, 'color')).toBe('var(--color-on-primary,#15213a)');
    // The eyebrow takes the primary, which ThemeSync keeps at 4.5:1 on the surface, the page and the soft tint (above).
    expect(value(app, `${D}.eyebrow`, 'color')).toBe('var(--color-primary)');
    // The Blockly canvas stays light (#ddd palette), so the editor keeps the light ink.
    expect(value(blocks, `${D}.block-editor`, 'color')).toBe('#1b2440');
    reads([[MUTED, mix(INK, 10, SURFACE)], ['#bbf7d0', GREEN], ['#bbf7d0', SURFACE], ['#fcd34d', mix('#f59e0b', 16, SURFACE)], ['#fcd34d', SURFACE], ['#15213a', '#b9a0f0'], ['#1b2440', '#dddddd']], 4.5);
    reads([['#94a3b8', SURFACE], ['#4ade80', SURFACE], ['#fbbf24', SURFACE]], 3);
  });
  test('the Luau mission list and the run’s error lines', () => {
    expect(['.luau-run-error', '.luau-missing', '.luau-error'].map(selector => value(luau, D + selector, 'color'))).toEqual(['#fdba74', '#fdba74', '#fca5a5']);
    reads([['#86efac', SURFACE], ['#fdba74', SURFACE], ['#fca5a5', SURFACE], ['#fdba74', PAGE], ['#fca5a5', PAGE]], 4.5);
  });
  test('light mode is unchanged', () => {
    // 13 Nov (Owner run-now fixes, tokens only): the code box takes the paper token (#fbf8f3), was a fixed #fbf8f2.
    expect(value(steps, '.py-code', 'background')).toBe('var(--paper)');
    expect(value('courses/posn/src/pycode/pycode.css', '.pc-goal code', 'color')).toBe('#1f7a4d');
    expect(value(trace, '.trace-answer-story', 'color')).toBe('#6b5b3e');
    expect(value(map, '.py-map li[data-done]>*', 'color')).toBe('#1f7a4d');
    expect(value(app, '.eyebrow', 'color')).toBe('#63429e');
    expect(value(luau, '.luau-error', 'color')).toBe('#b42318');
  });
});
