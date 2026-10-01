import { describe, expect, it } from 'vitest';
import { allowedMeasurementRequest, type ReadRequest } from './ops-measurement';
import { payrollDemo } from './payroll-export';

// Pure guard regressions: no browser, local guard, network, Auth exchange or persisted fixture.
const api = 'http://127.0.0.1:54321';
const selected: ReadRequest = { url: `${api}/rest/v1/rpc/get_teaching_context`, method: 'POST',
  role: 'admin', authenticated: true, body: {} };
const decide = (change: Partial<ReadRequest> = {}) => allowedMeasurementRequest({ ...selected, ...change });

describe('operations measurement selected-actor read guard', () => {
  it('allows the existing dual-role admin context read without enabling admin pay summary', () => {
    expect(decide()).toBe('readonly-rpc');
    expect(decide({ role: 'teacher' })).toBe('readonly-rpc');
    expect(decide({ url: `${api}/rest/v1/rpc/my_pay_summary` })).toBeNull();
    expect(decide({ role: 'teacher', url: `${api}/rest/v1/rpc/my_pay_summary` })).toBe('readonly-rpc');
    expect(decide({ authenticated: false })).toBeNull();
    expect(decide({ role: 'teacher', authenticated: false })).toBeNull();
  });

  it('requires exact empty POST context bodies and refuses unknown or mutating RPCs', () => {
    for (const change of [
      { method: 'GET' }, { method: 'DELETE' }, { body: undefined }, { body: null }, { body: [] },
      { body: { p_class: 'synthetic' } }, { url: `${selected.url}?select=*` },
      { url: `${api}/rest/v1/rpc/unknown_read` }, { url: `${api}/rest/v1/rpc/save_teaching_log` },
      { url: `${api}/rest/v1/rpc/review_teaching_log` }, { url: `${api}/rest/v1/rpc/update_my_preferences` },
    ]) expect(decide(change)).toBeNull();
  });

  it('allows only the selected public password exchange with exact safe metadata', () => {
    const url = `${api}/auth/v1/token?grant_type=password`;
    const body = { email: 'demo.admin.a@example.test', password: 'LocalDemo!2026' };
    expect(decide({ url, authenticated: false, body })).toBe('auth-token');
    expect(decide({ url, body: { ...body, gotrue_meta_security: {} } })).toBe('auth-token');
    for (const invalid of [
      { ...body, email: 'demo.teacher.a@example.test' }, { ...body, password: 'other-public-test-value' },
      { ...body, role: 'admin' }, { ...body, gotrue_meta_security: { captcha_token: 'unexpected' } },
      { ...body, gotrue_meta_security: [] }, { ...body, gotrue_meta_security: null },
    ]) expect(decide({ url, body: invalid })).toBeNull();
    expect(decide({ url, role: 'teacher', body: { email: 'demo.teacher.a@example.test', password: 'LocalDemo!2026' } })).toBe('auth-token');
  });

  it('accepts only an in-memory refresh token already observed for this selected actor', () => {
    const url = `${api}/auth/v1/token?grant_type=refresh_token`;
    const knownRefreshTokens = new Set(['synthetic-selected-refresh']);
    expect(decide({ url, body: { refresh_token: 'synthetic-selected-refresh' }, knownRefreshTokens })).toBe('auth-token');
    expect(decide({ url, body: { refresh_token: 'synthetic-foreign-refresh' }, knownRefreshTokens })).toBeNull();
    expect(decide({ url, body: { refresh_token: 'synthetic-selected-refresh' } })).toBeNull();
    expect(decide({ url, body: { refresh_token: 'synthetic-selected-refresh', email: 'demo.admin.a@example.test' }, knownRefreshTokens })).toBeNull();
    expect(decide({ url: `${url}&grant_type=password`, body: { refresh_token: 'synthetic-selected-refresh' }, knownRefreshTokens })).toBeNull();
  });

  it('scopes narrow AuthProvider reads to this selected actor rather than another role profile', () => {
    const profile = (id: string) => `${api}/rest/v1/profiles?select=id,org_id,display_name,locale,status,must_change_password&id=eq.${id}`;
    const roles = (id: string) => `${api}/rest/v1/user_roles?select=role,org_id&user_id=eq.${id}`;
    expect(decide({ url: profile(payrollDemo.admin), method: 'GET', body: undefined })).toBe('own-auth-row');
    expect(decide({ url: roles(payrollDemo.admin), method: 'GET', body: undefined })).toBe('own-auth-row');
    for (const url of [profile(payrollDemo.teacher), roles(payrollDemo.teacher)]) {
      expect(decide({ url, method: 'GET', body: undefined })).toBeNull();
    }
    expect(decide({ url: profile(payrollDemo.admin), method: 'GET', body: undefined, authenticated: false })).toBeNull();
    expect(decide({ url: `${api}/auth/v1/user`, method: 'GET', body: undefined, authenticated: false })).toBeNull();
  });

  it('allows paged known table reads while rejecting table writes and additional filters', () => {
    const url = `${api}/rest/v1/classes?select=*&order=id.asc&offset=500&limit=500`;
    expect(decide({ url, method: 'GET', body: undefined })).toBe('operation-table');
    for (const method of ['POST', 'PATCH', 'PUT', 'DELETE']) expect(decide({ url, method })).toBeNull();
    for (const suffix of ['&teacher_id=eq.synthetic', '&select=*', '&offset=0', '&limit=0', '&offset=-1']) {
      expect(decide({ url: `${url}${suffix}`, method: 'GET', body: undefined })).toBeNull();
    }
    expect(decide({ url: `${api}/rest/v1/code_snapshots?select=*`, method: 'GET', body: undefined })).toBeNull();
  });

  it('refuses redirects, foreign origins, embedded credentials and all Edge/storage/GraphQL paths', () => {
    expect(decide({ redirected: true })).toBeNull();
    for (const url of [
      'https://example.test/rest/v1/rpc/get_teaching_context', 'http://127.0.0.1:54322/rest/v1/rpc/get_teaching_context',
      'http://127.0.0.1:5178/admin/classes', 'https://127.0.0.1:54321/rest/v1/rpc/get_teaching_context',
      'http://synthetic:synthetic@127.0.0.1:54321/rest/v1/rpc/get_teaching_context',
      `${selected.url}#unexpected`, `${api}/functions/v1/provision-students`, `${api}/storage/v1/object/example`, `${api}/graphql/v1`,
    ]) expect(decide({ url })).toBeNull();
    expect(decide({ url: 'http://127.0.0.1:5175/admin/classes', method: 'GET', body: undefined })).toBe('app-read');
    expect(decide({ url: 'http://127.0.0.1:5175/admin/classes', method: 'POST' })).toBeNull();
  });
});
