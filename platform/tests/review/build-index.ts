import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

// Runs after a review pack: writes <pack>/index.html (desktop and phone side by side, with what to
// check) and review/index.html (every pack, newest first).
// Every picture says which device and screen size it shows.
const deviceLabel = (project: string) => ({ desktop: 'PC 1440×900', wide: 'Wide PC 1920×1080', 'school-laptop': 'School laptop 1366×657', tablet: 'Tablet 834×1112', phone: 'Phone 390×844', 'user-2048': 'Owner viewport 2048×1152' } as Record<string, string>)[project] ?? project;
type Entry = { id: string; title: string; check: string; project: string; file: string };
const escape = (text: string) => text.replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]!));
const style = `<style>
:root{color-scheme:light;font-family:system-ui,"Noto Sans Thai",sans-serif;--ink:#231438;--muted:#6b6180;--line:#e4def0;--soft:#f3effb;--accent:#663bc4}
body{margin:0;background:#faf8fe;color:var(--ink)}main{max-width:1500px;margin:0 auto;padding:24px 16px 64px}
h1{margin:0 0 4px;font-size:28px}.meta{color:var(--muted);margin:0 0 24px}
section{background:#fff;border:1px solid var(--line);border-radius:20px;padding:20px;margin:0 0 20px}
h2{margin:0 0 6px;font-size:20px}.check{background:var(--soft);border-radius:12px;padding:10px 14px;margin:8px 0 14px;line-height:1.55}
.shots{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap}figure{margin:0;min-width:0;max-width:100%}figcaption{font-weight:700;color:var(--muted);margin:0 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.04em}
figure img{display:block;box-sizing:border-box;border:1px solid var(--line);border-radius:12px;max-height:720px;max-width:100%;object-fit:contain}figure.desktop img,figure.wide img,figure.school-laptop img,figure.user-2048 img{max-width:min(900px,100%)}figure.phone img{max-width:min(260px,100%)}figure.tablet img{max-width:min(420px,100%)}
nav a{display:block;padding:12px 16px;margin:0 0 8px;background:#fff;border:1px solid var(--line);border-radius:14px;color:var(--accent);font-weight:700;text-decoration:none}
</style>`;

export function buildPack(dir: string) {
  const manifest = join(dir, 'manifest.jsonl');
  if (!existsSync(manifest)) return;
  const entries = readFileSync(manifest, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line) as Entry);
  const byId = new Map<string, Entry[]>();
  for (const entry of entries) byId.set(entry.id, [...(byId.get(entry.id) ?? []), entry]);
  const order = ['desktop', 'wide', 'school-laptop', 'tablet', 'phone', 'user-2048'];
  const sections = [...byId.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([id, shots]) => {
    const first = shots[0];
    const screenLabel = (file: string) => { const match = /-(\d+)\.png$/.exec(file); return match ? ` · screen ${match[1]}` : ''; };
    const figures = shots.sort((a, b) => order.indexOf(a.project) - order.indexOf(b.project) || a.file.localeCompare(b.file, undefined, { numeric: true })).map(shot =>
      `<figure class="${shot.project}"><figcaption>${escape(deviceLabel(shot.project))}${screenLabel(shot.file)}</figcaption><a href="${shot.file}" target="_blank"><img src="${shot.file}" alt="${escape(first.title)} (${shot.project})" loading="lazy"></a></figure>`).join('');
    return `<section id="${escape(id)}"><h2>${escape(id.replace(/^(\d+)-.*/, '$1.'))} ${escape(first.title)}</h2><p class="check"><b>Check:</b> ${escape(first.check)}</p><div class="shots">${figures}</div></section>`;
  }).join('\n');
  const name = basename(dir);
  // A pack that already has its own account card (and verification record) links to them; other packs keep the
  // shared card exactly as before.
  const accounts = existsSync(join(dir, 'accounts.html'))
    ? `<a href="accounts.html">This pack's live URL and accounts (student, parent, teacher, admin)</a>${existsSync(join(dir, 'verification.json')) ? ' · <a href="verification.json">Verification</a>' : ''}`
    : '<a href="../accounts.html">Test accounts (student, parent, teacher, admin)</a>';
  writeFileSync(join(dir, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(name)}</title>${style}</head><body><main><p><a href="../index.html">← All review packs</a> · ${accounts}</p><h1>${escape(name)}</h1><p class="meta">${byId.size} screens · click a picture to open it full size. Phone pages longer than one screen are shown as screen 1, 2, 3… exactly as a child scrolls through them.</p>${sections}</main></body></html>`);
  buildRoot(dirname(dir));
}

export function buildRoot(root: string) {
  const packs = readdirSync(root, { withFileTypes: true }).filter(entry => entry.isDirectory() && existsSync(join(root, entry.name, 'index.html'))).map(entry => entry.name).sort().reverse();
  const links = packs.map(pack => `<a href="${encodeURI(pack)}/index.html">${escape(pack)}</a>`).join('\n');
  writeFileSync(join(root, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Review packs</title>${style}</head><body><main><h1>Review packs</h1><p class="meta">Newest first. Open one, look at each "Check", then reply approve or feedback. <a href="accounts.html">Test accounts for every role</a>.</p><nav>${links}</nav></main></body></html>`);
}

export default function teardown() {
  if (process.env.REVIEW_DIR) buildPack(process.env.REVIEW_DIR);
}
