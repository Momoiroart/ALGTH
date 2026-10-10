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
