import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { firstInviteStep, inviteStep, readInviteLink } from './parentInvite';

// P3 (GPT). The invite email (supabase/templates/invite.html) is a Go template filled in by Auth. Relief 00:22 #1: when
// Auth does not allow the app's redirect it falls back to the site URL (it sets .RedirectTo to exactly .SiteURL), which
// has no "?", so "{{ .RedirectTo }}&token_hash=…" would be a dead page. The template must give a working link either way.
// Auth's template engine is not run here: this renders the few actions the template is allowed to use, and the first
// test fails if the template starts using any other.
const template = readFileSync(new URL('../../../../../supabase/templates/invite.html', import.meta.url), 'utf8');
type Fields = { RedirectTo: string; SiteURL: string; TokenHash: string };
const ACTION = /\{\{-?\s*(.*?)\s*-?\}\}/g;
const ALLOWED = new Set(['if eq .RedirectTo .SiteURL', 'else', 'end', '.RedirectTo', '.SiteURL', '.TokenHash']);
function render(fields: Fields): string {
  const same = fields.RedirectTo === fields.SiteURL;
  const branched = template.replace(/\{\{\s*if eq \.RedirectTo \.SiteURL\s*\}\}([\s\S]*?)\{\{\s*else\s*\}\}([\s\S]*?)\{\{\s*end\s*\}\}/g, (_, yes: string, no: string) => same ? yes : no);
  return branched.replace(/\{\{\s*\.(RedirectTo|SiteURL|TokenHash)\s*\}\}/g, (_, key: keyof Fields) => fields[key]);
}
const buttonLink = (html: string) => {
  const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map(match => match[1].replaceAll('&amp;', '&'));
  expect(hrefs).toHaveLength(1);
  return new URL(hrefs[0]);
};
const site = 'http://127.0.0.1:5175';
const code = 'c'.repeat(48);
const hash = 'd2'.repeat(28);

describe('the invite email link', () => {
  it('uses only the template actions this test knows how to render', () => {
    const actions = [...template.matchAll(ACTION)].map(match => match[1]);
    expect(actions.length).toBeGreaterThan(0);
    for (const action of actions) expect(ALLOWED, action).toContain(action);
  });

  it('opens the invite page with the code and the one-time sign-in when the app link was allowed', () => {
    const link = buttonLink(render({ RedirectTo: `${site}/invite?code=${code}`, SiteURL: site, TokenHash: hash }));
    expect(link.origin + link.pathname).toBe(`${site}/invite`);
    expect(readInviteLink(link.search)).toEqual({ code, tokenHash: hash });
  });

  it('still opens the invite page when Auth fell back to the site address, and the parent is asked for the code after the password', () => {
    const link = buttonLink(render({ RedirectTo: site, SiteURL: site, TokenHash: hash }));
    expect(link.origin + link.pathname).toBe(`${site}/invite`);
    const read = readInviteLink(link.search);
    expect(read).toEqual({ code: null, tokenHash: hash });
    expect(firstInviteStep({ authLoading: false, signedIn: false, staff: false, link: read })).toBe('verifying');
    const start = { step: 'verifying' as const, problem: null, hasCode: read.code !== null };
    const afterPassword = inviteStep(inviteStep(inviteStep(start, { type: 'verified' }), { type: 'save' }), { type: 'saved' });
    expect(afterPassword.step).toBe('enterCode');
  });

  it('the local site address ends without "/" or a path, so "{{ .SiteURL }}/invite" is the invite page', () => {
    const config = readFileSync(new URL('../../../../../supabase/config.toml', import.meta.url), 'utf8');
    const siteUrl = config.match(/^site_url = "([^"]+)"/m)?.[1] ?? '';
    expect(new URL(siteUrl).origin).toBe(siteUrl);
  });
});
