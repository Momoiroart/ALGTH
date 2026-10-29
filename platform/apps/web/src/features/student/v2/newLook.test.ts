// Student v2 P0: the new look stays out of the old one, Me's new settings, and word-aware Thai breaks.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { authEn } from '../../../i18n/auth.en';
import { authTh } from '../../../i18n/auth.th';
import { en } from '../../../i18n/en';
import { th } from '../../../i18n/th';
import { thaiWordGroups, ThaiWords } from '../thaiWords';

describe('the new look stylesheet', () => {
  const css = readFileSync(new URL('./newLook.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  it('scopes every rule to html[data-look=v2], so the old look never changes', () => {
    const selectors = [...css.matchAll(/([^{}@;]+)\{[^{}]*\}/g)].flatMap(match => match[1]!.split(/,(?![^(]*\))/).map(part => part.trim())).filter(Boolean);
    expect(selectors.length).toBeGreaterThan(10);
    for (const selector of selectors) expect(selector, selector).toMatch(/^html\[data-look=v2\]/);
  });
  it('draws the soft ring through the shared focus tokens (no rings of its own), with 48px targets', () => {
    expect(css).not.toMatch(/outline/);
    expect(css).toContain('--color-focus: #5b8def;');
    expect(css).toContain('--target-size: 48px;');
    expect(css).toMatch(/env\(safe-area-inset-bottom\)/);
  });
  it('P1: the lesson page has no developer footer, a one-row header and the step actions in a bar at the bottom', () => {
    expect(css).toContain('html[data-look=v2] .app-footer { display: none; }');
    expect(css).toMatch(/\.lesson-header-v2 \{[^}]*position: sticky;[^}]*top: 0;/);
    expect(css).toMatch(/\.lesson-page \.py-actions \{[^}]*position: sticky;[^}]*bottom: 0;/);
    expect(css).toMatch(/\.py-actions \.trace-btn\.primary, \.trace-btn\.trace-run\) \{[^}]*min-height: 56px;/);
  });
  it('HKICO stage item 1: on a wide screen the lesson row keeps the player\'s width (2000 px from 1600, 2400 px from 2200)', () => {
    expect(css).toMatch(/@media \(min-width: 1600px\) \{\s*html\[data-look=v2\] \.lesson-page:has\(\.py-player\) > \.lesson-header-v2 \{[^}]*max-width: 2000px; margin-inline: auto;/);
    expect(css).toMatch(/@media \(min-width: 2200px\) \{\s*html\[data-look=v2\] \.lesson-page:has\(\.py-player\) > \.lesson-header-v2 \{ max-width: 2400px; \}/);
  });
});

describe('Me in the new look', () => {
  it.each([['en', authEn], ['th', authTh]] as const)('shows the look switch and Motion, Sound, Typing and Graphics in %s', async (locale, copy) => {
    vi.resetModules();
    vi.doMock('../../auth/AuthProvider', () => ({ useAuthCopy: () => copy, useAuth: () => ({ locale }) }));
    const { DeviceSettings, NewLookCard } = await import('../../shell/DevicePreferences');
    const card = renderToStaticMarkup(createElement(NewLookCard));
    expect(card).toContain(copy.lookTitle);
    expect(card).toContain('role="switch" aria-checked="false"');
    const html = renderToStaticMarkup(createElement(DeviceSettings));
    // No local voice is known before the browser lists them, so Read aloud stays hidden.
    expect(html.match(/role="switch"/g)).toHaveLength(3);
    for (const label of [copy.deviceMotion, copy.deviceSound, copy.deviceTypingSound, copy.deviceGraphics]) expect(html).toContain(label);
    expect(html).not.toContain(copy.deviceReadAloud);
    expect(html.match(/type="radio"/g)).toHaveLength(3);
    expect(html).toMatch(/<input(?=[^>]*value="auto")(?=[^>]*checked="")/);
  });
  it('uses pronoun-free Thai nav labels', () => {
    expect([th.nav.worldShort, th.nav.profile, th.nav.map]).toEqual(['โลก', 'โปรไฟล์', 'แผนที่']);
    expect([en.nav.worldShort, en.nav.profile, en.nav.map]).toEqual(['World', 'Me', 'Map']);
  });
});

describe('word-aware Thai breaks', () => {
  it('never splits a word and keeps a number with the words beside it', () => {
    const groups = thaiWordGroups('ผู้เล่น 1 จาก 18 บท')!;
    expect(groups.join('')).toBe('ผู้เล่น 1 จาก 18 บท');
    expect(groups).toContain('ผู้เล่น');
    expect(groups).toContain('1 จาก 18 บท');
  });
  it('leaves text without Thai as it is', () => {
    expect(thaiWordGroups('Lesson 3')).toBeNull();
    expect(renderToStaticMarkup(createElement(ThaiWords, { text: 'Lesson 3' }))).toBe('Lesson 3');
    expect(renderToStaticMarkup(createElement(ThaiWords, { text: 'ผู้เล่น' }))).toBe('<span class="v2-word">ผู้เล่น</span><wbr/>');
  });
});
