import { describe, expect, it, vi } from 'vitest';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  HOSTED_ACCOUNTS, HOSTED_FIXTURE, HostedTargetError, LOCAL_PASSWORD, OWNER_PRIVATE, backendRequestAllowed, checkReviewDir, classifyHost,
  hostedTarget, isPosnTitle, isPrivateIdentifier, pngSize, redact, renderAccountsHtml, reviewFolderName,
} from './hosted-deck.ts';
import { buildPack } from '../../tests/review/build-index.ts';

const hosted = { HOSTED_URL: 'https://algth-boss-preview.netlify.app' };
const dry = { HOSTED_URL: 'http://127.0.0.1:5175', HOSTED_DRY_RUN: '1' };

describe('hosted deck target guard', () => {
  it('accepts a default Netlify address, and the local demo only for a dry run', () => {
    expect(hostedTarget(hosted)).toMatchObject({ mode: 'hosted', dryRun: false, writes: false, host: 'algth-boss-preview.netlify.app', releaseSha: null });
    expect(hostedTarget({ ...hosted, HOSTED_WRITES: '1', RELEASE_SHA: 'a'.repeat(40) })).toMatchObject({ writes: true, releaseSha: 'a'.repeat(40) });
    expect(hostedTarget(dry)).toMatchObject({ mode: 'dry-run', dryRun: true, host: '127.0.0.1:5175' });
  });
  it('refuses every other target with a fixed message that never echoes the input', () => {
    const refused = [
      {}, { HOSTED_URL: '' }, { HOSTED_URL: 'https://algth-boss-preview.netlify.app/' }, { HOSTED_URL: 'https://algth-boss-preview.netlify.app/login' },
      { HOSTED_URL: 'http://algth-boss-preview.netlify.app' }, { HOSTED_URL: 'https://Algth.netlify.app' }, { HOSTED_URL: 'https://x.netlify.app:8443' },
      { HOSTED_URL: 'https://x.netlify.app?a=1' }, { HOSTED_URL: 'https://evil.com/.netlify.app' }, { HOSTED_URL: 'https://a.b.netlify.app' },
      { HOSTED_URL: 'https://prod.example.com' }, { HOSTED_URL: 'http://127.0.0.1:5175' }, { HOSTED_URL: 'http://localhost:5175', HOSTED_DRY_RUN: '1' },
      { HOSTED_URL: 'http://127.0.0.1:5176', HOSTED_DRY_RUN: '1' }, { ...hosted, HOSTED_DRY_RUN: '1' },
      { ...dry, HOSTED_WRITES: '1' }, { ...hosted, HOSTED_DRY_RUN: 'true' }, { ...hosted, HOSTED_WRITES: 'yes' }, { ...hosted, RELEASE_SHA: 'HEAD' },
      { ...hosted, RELEASE_SHA: 'A'.repeat(40) },
    ];
    for (const env of refused) {
      expect(() => hostedTarget(env), JSON.stringify(env)).toThrow(HostedTargetError);
      try { hostedTarget(env); } catch (error) { if (env.HOSTED_URL && env.HOSTED_URL !== 'http://127.0.0.1:5175') expect(error.message).not.toContain(env.HOSTED_URL); }
    }
  });
  it('names the pack by Bangkok time and topic, always -dry-run for a dry run', () => {
    const now = new Date('2026-10-01T23:05:00Z');
    expect(reviewFolderName(now, undefined, false)).toBe('2026-10-02_0605_boss-preview-hosted');
    expect(reviewFolderName(now, undefined, true)).toBe('2026-10-02_0605_boss-preview-hosted-dry-run');
    expect(reviewFolderName(now, 'Boss preview hosted', true)).toBe('2026-10-02_0605_boss-preview-hosted-dry-run');
    expect(() => reviewFolderName(now, 'boss-preview-hosted-dry-run', false)).toThrow(HostedTargetError);
    expect(() => checkReviewDir('D:/prototype1/review/2026-10-02_0605_boss-preview-hosted', undefined, true)).toThrow(HostedTargetError);
    expect(() => checkReviewDir('D:/prototype1/review/2026-10-02_0605_payroll-export', undefined, false)).toThrow(HostedTargetError);
    expect(() => checkReviewDir('D:/prototype1/review/2026-10-02_0605_boss-preview-hosted', undefined, false)).not.toThrow();
  });
});

describe('hosted deck network rules', () => {
  const target = hostedTarget(hosted), local = hostedTarget(dry);
  it('classifies the site, its one backend and anything else', () => {
    expect(classifyHost('algth-boss-preview.netlify.app', target)).toBe('site');
    expect(classifyHost('abcdefghijklmnopqrst.supabase.co', target)).toBe('backend');
    expect(classifyHost('127.0.0.1:54321', target)).toBe('other');
    expect(classifyHost('fonts.googleapis.com', target)).toBe('other');
    expect(classifyHost('127.0.0.1:5175', local)).toBe('site');
    expect(classifyHost('127.0.0.1:54321', local)).toBe('backend');
    expect(classifyHost('abcdefghijklmnopqrst.supabase.co', local)).toBe('other');
  });
  it('lets reads, the Auth session and read-only RPCs through; never a write', () => {
    const url = path => new URL(`https://abcdefghijklmnopqrst.supabase.co${path}`);
    expect(backendRequestAllowed('GET', url('/rest/v1/classes?select=id'), false)).toBe(true);
    expect(backendRequestAllowed('HEAD', url('/rest/v1/classes'), false)).toBe(true);
    expect(backendRequestAllowed('POST', url('/auth/v1/token?grant_type=password'), false)).toBe(true);
    expect(backendRequestAllowed('POST', url('/auth/v1/token?grant_type=refresh_token'), false)).toBe(true);
    expect(backendRequestAllowed('POST', url('/auth/v1/logout?scope=global'), false)).toBe(true);
    expect(backendRequestAllowed('POST', url('/rest/v1/rpc/get_my_course_map'), false)).toBe(true);
    // The admin Import page lists its batches on load (blocked on 2 Oct).
    expect(backendRequestAllowed('POST', url('/rest/v1/rpc/list_import_batches'), false)).toBe(true);
    // Read-only (STABLE) RPCs the role pages call on load (29 Oct); the registrations list writes an audit row and stays blocked.
    for (const rpc of ['my_fee_access', 'my_report_ask', 'my_schedule_changes', 'child_attendance', 'family_report_feedback'])
      expect(backendRequestAllowed('POST', url(`/rest/v1/rpc/${rpc}`), false), rpc).toBe(true);
    expect(backendRequestAllowed('POST', url('/rest/v1/rpc/list_parent_registrations'), false)).toBe(false);
    for (const [method, path] of [['POST', '/rest/v1/classes'], ['PATCH', '/rest/v1/classes?id=eq.1'], ['DELETE', '/rest/v1/class_members'],
      ['POST', '/rest/v1/rpc/review_teaching_log'], ['POST', '/rest/v1/rpc/complete_lesson'], ['POST', '/rest/v1/rpc/save_lesson_draft'],
      ['POST', '/functions/v1/invite-parent'], ['POST', '/auth/v1/signup'], ['PUT', '/auth/v1/user'], ['POST', '/auth/v1/token?grant_type=pkce'],
      ['POST', '/storage/v1/object/x'], ['POST', '/graphql/v1']])
      expect(backendRequestAllowed(method, url(path), false), `${method} ${path}`).toBe(false);
    expect(backendRequestAllowed('POST', url('/rest/v1/rpc/save_lesson_draft'), true)).toBe(true);
    expect(backendRequestAllowed('POST', url('/rest/v1/rpc/complete_lesson'), true)).toBe(false);
  });
  it('redacts the project reference, keys and tokens', () => {
    const text = redact('Refused to connect to https://abcdefghijklmnopqrst.supabase.co/rest/v1/x?apikey=sb_publishable_ABCdef123456789012 eyJhbGciOiJIUzI1.eyJzdWIiOiIxMjM0NTY3.c2lnbmF0dXJlMTIz');
    expect(text).not.toMatch(/abcdefghijklmnopqrst|ABCdef|eyJ/);
    expect(text).toContain('<project>.supabase.co');
    expect(redact(redact('x.supabase.co'))).toBe('<project>.supabase.co');
  });
  it('tells POSN lesson titles from Luau ones in both languages', () => {
    expect(isPosnTitle('POSN 2560 · Question 1: find the output')).toBe(true);
    expect(isPosnTitle('สอวน. 2560 ข้อ 1: หาผลลัพธ์ของโปรแกรม')).toBe(true);
    expect(isPosnTitle('Choose with if')).toBe(false);
    expect(isPosnTitle('ค้นหาแพลตฟอร์มที่หายไป')).toBe(false);
  });
});

describe('hosted deck fixture (4 Oct update: sections 1b, 1c and 3)', () => {
  it('expects 18 Luau + 37 POSN = 55 lessons, 42 open and 13 locked', () => {
    expect(HOSTED_FIXTURE).toMatchObject({ luauOpen: 5, luauLocked: 13, posnOpen: 37, total: 55 });
    expect(HOSTED_FIXTURE.luauOpen + HOSTED_FIXTURE.luauLocked + HOSTED_FIXTURE.posnOpen).toBe(HOSTED_FIXTURE.total);
    expect(HOSTED_FIXTURE.luauOpen + HOSTED_FIXTURE.posnOpen).toBe(42);
    expect(HOSTED_ACCOUNTS.student.inspect).toContain('all 37 POSN open');
  });
  it('keeps a private teacher address out of the harness: only a label is shown and recorded', async () => {
    expect(isPrivateIdentifier(HOSTED_ACCOUNTS.teacher)).toBe(false);
    const before = process.env.HOSTED_TEACHER_PRIVATE;
    process.env.HOSTED_TEACHER_PRIVATE = '1';
    try {
      vi.resetModules();
      const fresh = await import('./hosted-deck.ts');
      expect(fresh.HOSTED_ACCOUNTS.teacher.identifier).toBe(fresh.TEACHER_PRIVATE_LABEL);
      expect(fresh.isPrivateIdentifier(fresh.HOSTED_ACCOUNTS.teacher)).toBe(true);
      expect(fresh.TEACHER_PRIVATE_LABEL).not.toContain('@');
      expect(fresh.isPrivateIdentifier(fresh.HOSTED_ACCOUNTS.admin)).toBe(false);
    } finally {
      if (before === undefined) delete process.env.HOSTED_TEACHER_PRIVATE; else process.env.HOSTED_TEACHER_PRIVATE = before;
      vi.resetModules();
    }
  });
});

describe('hosted deck pack files', () => {
  it('reads PNG sizes', () => {
    const png = Buffer.alloc(24); Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(png); png.writeUInt32BE(390, 16); png.writeUInt32BE(844, 20);
    expect(pngSize(png)).toEqual({ width: 390, height: 844 });
    expect(pngSize(Buffer.from('not a png at all, long enough'))).toBeNull();
  });
  it('publishes no hosted password, keeps the local accounts separate and labelled', () => {
    const html = renderAccountsHtml({ target: hostedTarget({ ...hosted, RELEASE_SHA: 'b'.repeat(40) }), pack: '2026-10-02_0900_boss-preview-hosted', generatedAt: 'now', summary: null });
    const [hostedPart, localPart] = html.split('Local demo only');
    expect(hostedPart).toContain('https://algth-boss-preview.netlify.app/login');
    expect(hostedPart.split(OWNER_PRIVATE).length - 1).toBe(4);
    expect(hostedPart).not.toContain(LOCAL_PASSWORD);
    for (const id of ['preview.admin@example.test', 'preview.teacher@example.test', 'preview.parent@example.test', 'preview.student']) expect(hostedPart).toContain(id);
    expect(localPart.split(LOCAL_PASSWORD).length - 1).toBe(4);
    expect(localPart).toContain('do <b>not</b> work on the hosted site');
    expect(html).toContain('b'.repeat(40));
    const dryHtml = renderAccountsHtml({ target: hostedTarget(dry), pack: 'x', generatedAt: 'now', summary: null });
    expect(dryHtml).toContain('DRY RUN');
    expect(dryHtml).not.toContain('netlify.app');
  });
  it('build-index links a pack card only when the pack has one', () => {
    const root = mkdtempSync(join(tmpdir(), 'hosted-deck-')), shared = join(root, '2026-10-02_0900_other'), own = join(root, '2026-10-02_0901_boss-preview-hosted');
    for (const dir of [shared, own]) {
      mkdirSync(join(dir, 'desktop'), { recursive: true });
      writeFileSync(join(dir, 'manifest.jsonl'), `${JSON.stringify({ id: '01-a', title: 'A', check: 'c', project: 'desktop', file: 'desktop/01-a.png' })}\n`);
    }
    writeFileSync(join(own, 'accounts.html'), '<p>card</p>'); writeFileSync(join(own, 'verification.json'), '{}');
    buildPack(shared); buildPack(own);
    const sharedIndex = readFileSync(join(shared, 'index.html'), 'utf8'), ownIndex = readFileSync(join(own, 'index.html'), 'utf8');
    expect(sharedIndex).toContain('<a href="../accounts.html">Test accounts (student, parent, teacher, admin)</a>');
    expect(sharedIndex).not.toContain('href="accounts.html"');
    expect(ownIndex).toContain('href="accounts.html"');
    expect(ownIndex).toContain('href="verification.json"');
    expect(ownIndex).not.toContain('href="../accounts.html"');
  });
});
