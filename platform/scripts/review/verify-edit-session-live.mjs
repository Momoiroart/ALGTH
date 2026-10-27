// One-time Owner-authorized GPT QA, adapted from Relief's calendar role verifier.
// Usage: node scripts/review/verify-mixed-booking-live.mjs --pack YYYY-MM-DD_HHMM_edit-mixed-session --url http://127.0.0.1:5180
// Read-only: GET reads continue; only the selected public demo account's token exchange and named empty or
// read-only RPCs may POST; every other write is refused before it leaves the browser. Loopback 5180 only.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { assertDemoTarget } from '../demo-target.mjs';

assertDemoTarget({ everyDatabase: true });

const require = createRequire(import.meta.url);
const { chromium, expect } = require('@playwright/test');
const flags = new Map(process.argv.slice(2).reduce((pairs, value, index, all) => index % 2 === 0 ? [...pairs, [value, all[index + 1]]] : pairs, []));
const pack = flags.get('--pack') ?? '';
if (!/^\d{4}-\d{2}-\d{2}_\d{4}_edit-mixed-session$/.test(pack)) throw new Error('--pack must be a dated edit-mixed-session pack');
const app = new URL(flags.get('--url') ?? 'http://127.0.0.1:5180');
if (app.hostname !== '127.0.0.1' || !['5180'].includes(app.port)) throw new Error('Loopback 5180 only');
const gitDir = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim();
const dir = join(gitDir, '..', 'review', pack);
mkdirSync(join(dir, 'checks'), { recursive: true });
const password = 'LocalDemo!2026';
const roles = [
  { role: 'student', identifier: 'demo.student.ready', path: '/learn' },
  { role: 'parent', identifier: 'demo.parent.a@example.test', path: '/family' },
  { role: 'teacher', identifier: 'demo.teacher.a@example.test', path: '/teach' },
  { role: 'admin', identifier: 'demo.admin.a@example.test', path: '/admin' },
];
const readOnlyRpcs = { student: ['get_my_course_map'], parent: [], teacher: ['get_teaching_context', 'my_pay_summary', 'meeting_report_summaries'], admin: ['get_teaching_context', 'meeting_report_summaries'] };
const browser = await chromium.launch({ headless: true, channel: 'msedge' });
const checks = [];
let fingerprints = [];
try {
  for (const [device, viewport] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
    for (const actor of roles) {
      const context = await browser.newContext({ viewport, isMobile: device === 'phone', hasTouch: device === 'phone', reducedMotion: 'reduce' });
      // The old admin look on purpose (Y3 made the new look the default). Key from apps/web/src/features/operations/admin-v2/preference.ts:2.
      if (actor.role === 'admin') await context.addInitScript(() => localStorage.setItem('algorithmics:admin-workspace:v3:00000000-0000-4000-8000-000000000001', 'off'));
      const page = await context.newPage(), blocked = [], failedReads = [], inspected = [];
      try {
        await context.route('**/*', async route => {
          const req = route.request(), url = new URL(req.url()), method = req.method();
          const refuse = code => { blocked.push(code); return route.fulfill({ status: 403, json: { message: 'Read-only handoff check' } }); };
          if (url.origin === app.origin && ['GET', 'HEAD'].includes(method)) return route.continue();
          if (!(url.hostname === '127.0.0.1' && url.port === '54321')) return refuse('unexpected_origin');
          if (url.pathname.startsWith('/auth/v1/')) {
            if (method === 'GET') return route.continue();
            if (method === 'POST' && url.pathname === '/auth/v1/token') return route.continue();
            return refuse(`auth_${method}`);
          }
          const rpc = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(url.pathname)?.[1];
          if (rpc) return method === 'POST' && ['platform_health', 'staff_password_pending', 'class_round_meetings', 'get_calendar_sessions', 'get_teaching_calendar_context', ...readOnlyRpcs[actor.role]].includes(rpc) ? route.continue() : refuse(`rpc_${rpc}`);
          if (url.pathname.startsWith('/rest/v1/') && ['GET', 'HEAD'].includes(method)) return route.continue();
          return refuse(`blocked_${method}`);
        });
        page.on('response', response => { const url = new URL(response.url()); if (url.port === '54321' && response.status() >= 400) failedReads.push(`${response.request().method()} ${url.pathname} ${response.status()}`); });
        await page.goto(`${app.origin}/login`);
        if (!fingerprints.length) {
          const paths = await page.evaluate(() => [...document.querySelectorAll('script[type=module][src],link[rel=stylesheet][href]')].map(n => new URL(n.src || n.href).pathname));
          for (const path of paths) {
            const bytes = await (await context.request.get(`${app.origin}${path}`)).body();
            const hash=createHash('sha256').update(bytes).digest('hex');
            const disk=readFileSync(join(process.cwd(),'apps/web/dist',path));
            if(createHash('sha256').update(disk).digest('hex')!==hash) throw new Error('Served asset differs from this candidate build');
            fingerprints.push({path,bytes:bytes.length,sha256:hash});
          }
        }
        await page.locator('.language-switch select').selectOption('en');
        await page.locator('.auth-kind button').nth(actor.role === 'student' ? 0 : 1).click();
        await page.locator('#login-identifier').fill(actor.identifier);
        await page.locator('#login-password').fill(password);
        await page.locator('form .auth-primary').click();
        await page.waitForURL(url => url.pathname === actor.path, { timeout: 20_000 });
        // The pin check: only the old home draws .admin-hub (AdminHub.tsx); the new Today redirects /admin to /admin/today.
        if (actor.role === 'admin') await page.locator('.admin-hub').waitFor({ timeout: 20_000 });
        if (actor.role === 'admin' || actor.role === 'teacher') {
          await page.goto(`${app.origin}${actor.path}/calendar`);
          await expect(page.locator('.session-calendar .calendar-legend li')).toHaveCount(6);
          await page.locator('.calendar-view-options').getByRole('button',{name:'Week',exact:true}).click();
          await expect(page.locator('.week-calendar .calendar-legend li')).toHaveCount(6);
          inspected.push('staff Month and Week with six-item calendar legend');
        } else if (actor.role === 'parent') {
          await expect(page.locator('.family-child-hero h2')).not.toBeEmpty();
          await expect(page.locator('#family-calendar .calendar-legend li')).toHaveCount(6);
          inspected.push('linked child and new family calendar');
        } else {
          await page.goto(`${app.origin}/learn/schedule`);
          await expect(page.locator('.student-schedule')).toBeVisible();
          await expect(page.locator('#family-calendar .sched-view button').first()).toHaveAttribute('aria-pressed','true');
          await expect(page.locator('#family-calendar .calendar-legend li')).toHaveCount(6);
          inspected.push('student Schedule and default Week; no lesson opened');
        }
        if(actor.role==='admin'){
          await page.goto(`${app.origin}/admin/class-database`);
          await expect(page.locator('.class-register .register-list')).toBeVisible();
          inspected.push('Class database actual RLS directory read');
        } else {
          await page.goto(`${app.origin}/admin/class-database`);
          await expect(page.locator('.class-register')).toHaveCount(0);
          await expect(page.locator('h1')).toContainText('This space is not available');
          inspected.push('Admin class register role gate denies this account');
          await page.goto(`${app.origin}${actor.path}`);
        }
        await expect(page.locator('[role=alert]').filter({ hasText: /unavailable|ไม่พร้อม/ })).toHaveCount(0);
        const file = `checks/${device}-${actor.role}.png`;
        await page.screenshot({ path: join(dir, file), animations: 'disabled' });
        checks.push({ device, role: actor.role, identifier: actor.identifier, landed: actor.path, inspected, blocked, failedReads, screenshot: file, ok: blocked.length === 0 && failedReads.length === 0 });
      } catch (error) {
        checks.push({ device, role: actor.role, identifier: actor.identifier, ok: false, error: String(error?.message ?? error).slice(0, 400), blocked, failedReads });
      } finally { await context.close(); }
    }
  }
} finally { await browser.close(); }
const result = { url: app.origin, checkedAt: new Date().toISOString(), fingerprints, checks, allOk: checks.length === 8 && checks.every(c => c.ok) };
writeFileSync(join(dir, 'checks', 'live-roles.json'), `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify({ allOk: result.allOk, failed: checks.filter(c => !c.ok).map(c => `${c.device}/${c.role}: ${c.error ?? c.blocked.concat(c.failedReads).join(',')}`), fingerprints: fingerprints.map(f => f.path) }, null, 1));
process.exitCode = result.allOk ? 0 : 1;
