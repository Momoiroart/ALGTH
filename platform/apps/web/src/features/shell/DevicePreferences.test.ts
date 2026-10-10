import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';

describe('device preferences panel', () => {
  it.each([['en', authEn], ['th', authTh]])('shows labelled sound, typing and lite switches in %s', async (_, copy) => {
    vi.resetModules();
    vi.doMock('../auth/AuthProvider', () => ({ useAuthCopy: () => copy }));
    const { DevicePreferences } = await import('./DevicePreferences');
    const html = renderToStaticMarkup(createElement(DevicePreferences));
    expect(html.match(/role="switch"/g)).toHaveLength(3);
    expect(html).toContain(`<span>${copy.deviceSound}</span>`);
    expect(html).toContain(`<span>${copy.deviceLite}</span>`);
    expect(html).toContain(`<span>${copy.deviceTypingSound}</span>`);
    // Sound and typing are on; lite is off by default.
    expect(html.match(/aria-checked="(true|false)"/g)).toEqual(['aria-checked="true"', 'aria-checked="true"', 'aria-checked="false"']);
  });
});

describe('the lesson sound toggle (A3, v2 plan 10.4)', () => {
  it('shows level bars that are marked on while sound is on, and only move when motion is allowed (never Lite or calm)', async () => {
    vi.resetModules();
    vi.doMock('../auth/AuthProvider', () => ({ useAuthCopy: () => authEn }));
    const { LessonSoundToggle } = await import('./DevicePreferences');
    const html = renderToStaticMarkup(createElement(LessonSoundToggle));
    expect(html).toContain('<span class="lesson-sound-bars" data-on="true" aria-hidden="true"><i></i><i></i><i></i></span>');
    const { readFileSync } = await import('node:fs');
    const css = readFileSync(new URL('./shell.css', import.meta.url), 'utf8');
    const moving = css.slice(css.indexOf('@media (prefers-reduced-motion:no-preference){html:not([data-lite]):not([data-motion=calm]) .lesson-sound-bars'));
    expect(moving.length).toBeGreaterThan(0);
    expect(css.slice(0, css.indexOf('@media (prefers-reduced-motion:no-preference){html:not([data-lite])'))).not.toMatch(/lesson-sound-bars[^{]*\{[^}]*animation/);
  });
});
