import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Relief 13 Nov 09:01: the student shell's nav labels, the side-quest button and the course list read at 16px.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = (css: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector!.trim(), body: body! }));
const ruleFor = (css: string, selector: string) => rules(css).filter(rule => rule.selector.split(',').map(part => part.trim()).includes(selector));
const STUDENT_NAV = '.app-frame>.app-body:has(>main[data-learner])>.app-navigation';

describe('student shell nav labels', () => {
  const css = read('./student.css');
  it('every nav link of the student shell is 16px with a 1.4 line height', () => {
    const [rule] = ruleFor(css, `${STUDENT_NAV} a`);
    expect(rule?.body).toContain('font-size:16px');
    expect(rule?.body).toContain('line-height:1.4');
  });
  it('only the student shell: the rule is scoped by main[data-learner], never the adult sidebar', () => {
    const navRules = rules(css).filter(rule => rule.selector.includes('.app-navigation'));
    expect(navRules.length).toBeGreaterThan(0);
    for (const { selector } of navRules) {
      expect(selector).toContain('main[data-learner]');
      expect(selector).not.toMatch(/admin-v2|school/);
    }
  });
  it('the phone bar packs the padding, never shrinks, cuts or one-lines a label', () => {
    const start = css.search(/@media\(max-width:639px\)\{\s*\.app-frame>\.app-body:has\(>main\[data-learner\]\)/);
    expect(start).toBeGreaterThanOrEqual(0);
    const phone = css.slice(start);
    const phoneRules = rules(phone.slice(0, phone.indexOf('\n}\n') + 3)).filter(rule => rule.selector.includes('.app-navigation'));
    expect(phoneRules.map(rule => rule.selector)).toEqual([STUDENT_NAV, `${STUDENT_NAV} a`, `${STUDENT_NAV} a>span`]);
    for (const { selector, body } of phoneRules) expect(body, selector).not.toMatch(/font-size|white-space:nowrap|overflow:hidden|text-overflow/);
  });
  it('"Schedule" fits its phone tab (Relief 09:53): 2px between tabs, no side padding, no tab under its longest word', () => {
    expect(css).toContain(`${STUDENT_NAV}{padding-inline:2px;gap:2px}`);
    expect(css).toContain(`${STUDENT_NAV} a{padding:4px 0;gap:2px;min-width:min-content}`);
  });
  it('under 360 the tabs sit 6px apart, so "Schedule" keeps clear of "World" (Relief 10:37)', () => {
    const narrow = css.slice(css.indexOf('@media(max-width:359px){'));
    expect(narrow).not.toBe(css);
    expect(narrow.startsWith(`@media(max-width:359px){${STUDENT_NAV}{gap:6px}}`)).toBe(true);
  });
  it('the student page keeps room above the taller phone bar', () => {
    expect(css).toContain('.app-frame:not(.workspace)>.app-body>main[data-learner].app-content{padding-bottom:calc(112px + env(safe-area-inset-bottom))}');
  });
});

describe('side-quest button and course list at 16px', () => {
  it('the side-quest label and its count are 1rem', () => {
    const css = read('./student-lobby.css');
    expect(ruleFor(css, '.side-quest-toggle')[0]?.body).toMatch(/font-size: 1rem;\s*line-height: 1\.4;/);
    const badge = ruleFor(css, '.side-quest-toggle-badge')[0]?.body ?? '';
    expect(badge).toContain('font-size: 1rem;');
    expect(badge).toContain('min-width: 26px;');
  });
  it('tablets: the side-quest button floats, out of a transformed lobby (Claude 13 Nov 09:33); phones: in the greeting row', () => {
    const css = read('./student-lobby.css');
    // The page rise must not leave a transform on the lobby, or every fixed part (button, scrim, tray) is boxed in it.
    expect(ruleFor(css, '.student-home > .student-lobby')[0]?.body).toContain('animation-fill-mode: backwards;');
    expect(ruleFor(css, 'html[data-motion="calm"] .student-home > .student-lobby')[0]?.body).toContain('animation: none !important;');
    const floating = css.slice(css.indexOf('@media (max-width: 900px)'));
    const tablet = floating.slice(0, floating.indexOf('\n}\n') + 3);
    expect(ruleFor(tablet, '.side-quest-toggle')[0]?.body).toContain('position: fixed;');
    expect(ruleFor(tablet, '.student-lobby')[0]?.body).toContain('padding-bottom: 96px;');
    // Part 2 fix 3 (Relief self-review 27 Nov): floating on a phone it covered the friend's words and then Continue, so a
    // phone keeps it in the greeting row as a 48 px round button, with no floating offsets left on it.
    const phone = css.slice(css.indexOf('@media (max-width: 639px) {'));
    expect(phone).not.toBe(css);
    const round = ruleFor(phone, '.lobby-hud-explorer .side-quest-toggle')[0]?.body ?? '';
    for (const line of ['position: relative;', 'inset: auto;', 'width: 48px;', 'height: 48px;']) expect(round).toContain(line);
  });
  it('every line in the side-quest tray is 1rem, and its links are 44px tall (Relief 10:37)', () => {
    const css = read('./student-lobby.css');
    for (const selector of ['.side-quest-card-copy p', '.side-quest-note', '.side-quest-growth-header p', '.side-quest-link']) {
      const body = ruleFor(css, selector)[0]?.body ?? '';
      expect(body, selector).toContain('font-size: 1rem;');
      expect(body, selector).toContain('line-height: 1.4;');
    }
    expect(ruleFor(css, '.side-quest-link')[0]?.body).toContain('min-height: 44px;');
  });
  it('the course map hint and toolbar are 1rem, the hint keeps half the shoreline, the phone strip holds it', () => {
    const css = read('./chart/chart.css');
    expect(css).toContain('.course-chart .module-voyage-toolbar>span,.course-chart .module-voyage-toolbar button,.course-chart .voyage-drag-hint{font-size:1rem;line-height:1.4}');
    expect(css).toContain('.course-chart .voyage-explore-tools .voyage-drag-hint{flex:1 1 0;min-width:min(50%,16em)}');
    expect(css).toContain('@container(max-width:500px){.course-chart .module-voyage-world{--voyage-tools-height:220px}.course-chart .voyage-explore-tools .voyage-drag-hint{flex:none;min-width:0}}');
  });
  it('the sea-map grid letters A–F and numbers 1–4 are 1rem (Relief 11:22)', () => {
    const css = read('./chart/sea-map.css');
    expect(ruleFor(css, '.sea-map-columns')[0]?.body).toContain('font-size:1rem;line-height:1.4');
    expect(css).not.toMatch(/\.sea-map-(columns|rows)[^{]*\{[^}]*font-size:\.85rem/);
  });
  it('the course list: name, done line and the open link are 1rem', () => {
    const css = read('./chart/chart.css');
    expect(ruleFor(css, '.course-chart-direct')[0]?.body).toContain('font-size:1rem;line-height:1.4');
    for (const part of ['strong', 'small']) expect(ruleFor(css, `.course-chart-choice .module-island-choice ${part}`)[0]?.body).toBe('font-size:1rem;line-height:1.4');
  });
});
