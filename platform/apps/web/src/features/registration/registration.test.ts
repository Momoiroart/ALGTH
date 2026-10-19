import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { birthYears, draftErrors, emptyDraft, outcomeFor, phoneOk, readInfo, submitBody, CONSENT_VERSION } from './model';
import { registrationEn, registrationTh } from './copy';

const auth = vi.hoisted(() => ({ locale: 'en' }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => auth }));
vi.mock('../../lib/backend-client', () => ({ backendConfig: { url: 'http://127.0.0.1:54321/', publicKey: 'sb_publishable_synthetic0000000000' } }));
const { RegisterPage } = await import('./RegisterPage');
const { getRegistrationInfo, submitRegistration } = await import('./api');

// Synthetic values only (rule 38i).
const filled = () => ({ ...emptyDraft(), email: ' Parent@Example.test ', contact_name: 'Test Parent', phone: '081-234-5678', children: [{ nickname: 'Mali', birth_year: '2017' }], course_id: 'c1', weekdays: [6, 1], consent: true });
const now = new Date('2026-10-19T00:00:00Z');

describe('registration model (rule 38b)', () => {
  it('offers birth years for ages 2 to 20', () => {
    const years = birthYears(now);
    expect(years[0]).toBe(2024); expect(years.at(-1)).toBe(2006); expect(years).toHaveLength(19);
  });
  it('accepts Thai phone formats and rejects others', () => {
    for (const ok of ['081-234-5678', '0812345678', '02 123 4567', '+66812345678']) expect(phoneOk(ok), ok).toBe(true);
    for (const bad of ['12345', '+66 0812345678', 'abc', '']) expect(phoneOk(bad), bad).toBe(false);
  });
  it('marks every missing answer, including each child and the security check', () => {
    expect(Object.keys(draftErrors(emptyDraft(), '', now)).sort()).toEqual(['children.0.birth_year', 'children.0.nickname', 'consent', 'contact_name', 'email', 'phone', 'token']);
    expect(draftErrors(filled(), 'token', now)).toEqual({});
    expect(draftErrors({ ...filled(), children: [{ nickname: 'Mali', birth_year: '2000' }] }, 'token', now)).toEqual({ 'children.0.birth_year': 'birth_year' });
  });
  it('sends exactly the contract keys with integer birth years and a null course when none is chosen', () => {
    const body = submitBody(filled(), 'tok');
    expect(Object.keys(body).sort()).toEqual(['children', 'consent_version', 'contact_name', 'course_id', 'email', 'phone', 'time_band', 'turnstile_token', 'weekdays']);
    expect(body).toMatchObject({ email: 'parent@example.test', phone: '081-234-5678', children: [{ nickname: 'Mali', birth_year: 2017 }], weekdays: [1, 6], consent_version: CONSENT_VERSION, turnstile_token: 'tok' });
    expect(submitBody({ ...filled(), course_id: '' }, 'tok').course_id).toBeNull();
    expect(CONSENT_VERSION).toMatch(/^[A-Za-z0-9._-]{1,100}$/);
  });
  it('maps replies to one thank-you and generic failures', () => {
    expect([202, 400, 413, 503, 500, 403].map(outcomeFor)).toEqual(['thanks', 'invalid', 'invalid', 'closed', 'unavailable', 'unavailable']);
  });
  it('treats an open reply without a site key as closed', () => {
    expect(readInfo({ open: true, courses: [] }).open).toBe(false);
    expect(readInfo({ open: true, site_key: 'k', courses: [{ id: 'c1', name: 'Python' }, { id: 2 }] })).toEqual({ open: true, site_key: 'k', courses: [{ id: 'c1', name: 'Python' }] });
    expect(() => readInfo({})).toThrow();
  });
  it('has the same copy keys in Thai and English, and the Thai copy uses no pronouns', () => {
    expect(Object.keys(registrationTh).sort()).toEqual(Object.keys(registrationEn).sort());
    expect(JSON.stringify(registrationTh).replace(/ขอบคุณ|เท่านั้น/g, '')).not.toMatch(/คุณ|ท่าน|ฉัน|ผม|ดิฉัน|เรา/);
  });
});

describe('registration api', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('calls the edge function with the publishable key and no Authorization header', async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ open: false }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    expect(await getRegistrationInfo()).toEqual({ open: false, site_key: undefined, courses: [] });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('http://127.0.0.1:54321/functions/v1/submit-registration');
    expect(init.headers).toEqual({ apikey: 'sb_publishable_synthetic0000000000' });
  });
  it('posts JSON and turns a network failure into unavailable', async () => {
    const fetch = vi.fn(async () => new Response('{"ok":true}', { status: 202 }));
    vi.stubGlobal('fetch', fetch);
    expect(await submitRegistration({ a: 1 })).toBe('thanks');
    expect((fetch.mock.calls[0] as unknown as [string, RequestInit])[1]).toMatchObject({ method: 'POST', body: '{"a":1}' });
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    expect(await submitRegistration({})).toBe('unavailable');
  });
});

describe('the registration page', () => {
  const render = (data?: unknown) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    if (data) client.setQueryData(['registration-info'], data);
    return renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(RegisterPage)));
  };
  it('shows loading, then closed when the endpoint is not open', () => {
    expect(render()).toContain(registrationEn.loading);
    expect(render({ open: false, courses: [] })).toContain(registrationEn.closed);
  });
  it('shows the form with labelled fields, the draft notice and no free-text field', () => {
    const html = render({ open: true, site_key: 'k', courses: [{ id: 'c1', name: 'Python Start' }] });
    for (const text of [registrationEn.email, registrationEn.contactName, registrationEn.phoneHelp, registrationEn.nickname, registrationEn.birthYear, 'Python Start', 'DRAFT – wording awaiting the Owner', registrationEn.consent, registrationEn.send]) expect(html).toContain(text);
    expect(html).not.toContain('<textarea');
    expect(html).toContain('type="email"'); expect(html).toContain('type="tel"');
    expect(html.match(/type="checkbox"/g)).toHaveLength(8);
  });
});
