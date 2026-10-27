import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { InlineAsk } from './InlineAsk';

const render = (field?: boolean) => renderToStaticMarkup(createElement(InlineAsk, {
  text: 'Pause this account?', ok: 'Pause account', cancel: 'Cancel', field, onOk: () => {}, onCancel: () => {},
}));

describe('InlineAsk (M6b)', () => {
  it('asks in words with the action and a safe Cancel', () => {
    const html = render();
    expect(html).toMatch(/^<form class="admin-inline-ask" aria-labelledby="([^"]+)"><p id="\1">Pause this account\?<\/p><button type="submit" class="admin-classes-primary" aria-describedby="\1">Pause account<\/button><button type="button" aria-describedby="\1">Cancel<\/button>/);
    expect(html).not.toContain('<input');
  });

  it('labels a required email field when it asks for one', () => {
    const html = render(true);
    expect(html).toMatch(/<label id="[^"]+" class="ops-field">Pause this account\?<input type="email" required="" maxLength="254" autoComplete="off"\/><\/label>/);
    expect(html).not.toContain('aria-describedby');
  });
});
