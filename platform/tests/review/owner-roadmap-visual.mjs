// Visual Owner roadmap (answerable): node tests/review/owner-roadmap-visual.mjs [roadmap-data.json] [decisions.json] [out.html]
// With no args it reads tests/review/owner-roadmap-data/*.json and writes C:\prototype1\docs\proposals\2026-11-09-owner-roadmap-visual.html.
// Renders the whole page from the two JSON files. Pictures are inlined as webp (max 1400 px wide). No external scripts or fonts.
// Answer-flow contract kept from v1: #p6, article.dec#dN[data-n], radios name=dN + data-label, textarea[data-note=N], .state,
// .zoom + dialog#big, #done-count "X of N answered", #copy, #clear (two-press), #copy-msg, textarea#out, localStorage key below.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { extname } from 'node:path';
import { chromium } from '@playwright/test';
import { TH, LEAD, WHY, SHORT } from './owner-roadmap-visual-th.mjs';
import { CSS } from './owner-roadmap-visual-css.mjs';
import { client } from './owner-roadmap-visual-client.mjs';
import { loadLooks, looksSection } from './owner-roadmap-visual-looks.mjs';

// Defaults: the committed data folder next to this file, and the Owner page in docs/proposals. Positional args still override.
import { fileURLToPath } from 'node:url';
const here = f => fileURLToPath(new URL(f, import.meta.url));
const [, , DATA = here('./owner-roadmap-data/roadmap-data.json'), DEC = here('./owner-roadmap-data/decisions.json'),
  OUT = 'C:\\prototype1\\docs\\proposals\\2026-11-09-owner-roadmap-visual.html'] = process.argv;
const R = JSON.parse(readFileSync(DATA, 'utf8'));
const D = JSON.parse(readFileSync(DEC, 'utf8')).sort((a, b) => a.decision - b.decision);
const N = D.length;
const OWN = D.filter(d => d.answered).length, OPEN = N - OWN; // answered by the Owner in TEAM_CHAT vs still open
const KEY = 'owner-roadmap-answers-2026-11-09';

// ---------- helpers ----------
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// block bilingual: EN line + TH line. Missing Thai -> English only (never machine-translated).
const bi = (en, th, cls = '') => th
  ? `<span class="bi ${cls}"><span class="en">${esc(en)}</span><span class="th" lang="th">${esc(th)}</span></span>`
  : `<span class="bi eno ${cls}"><span>${esc(en)}</span></span>`;
// inline bilingual: "EN · TH"
const bil = (en, th) => th
  ? `<span class="bil"><span class="en">${esc(en)}</span><span class="sep" aria-hidden="true"> · </span><span class="th" lang="th">${esc(th)}</span></span>`
  : esc(en);
const ENONLY = '<span class="eno-tag">EN only · ยังไม่มีภาษาไทย</span>';
const ic = (id, cls = '') => `<svg class="ic ${cls}" aria-hidden="true" focusable="false"><use href="#i-${id}"/></svg>`;
const ST = R.statusKey;
const SICON = { done: 'check-circle', review: 'eye', build: 'hammer', plan: 'circle-dashed', owner: 'user-check', blocked: 'octagon-x' };
const chip = s => `<span class="chip s-${s}">${ic(SICON[s] || 'circle-dashed')}${bil(...(ST[s] || [s, '']))}</span>`;
const linkify = s => esc(s).replace(/(https?:\/\/[^\s)'"<,]*[^\s)'"<,.])/g, '<a href="$1">$1</a>');
// lead = first sentence that is >= 20 chars and does not end inside a quote; rest goes behind "More"
const splitLead = s => {
  s = String(s || ''); const ends = []; const re = /[.!?]["')\]]*(?=\s|$)/g; let m;
  while ((m = re.exec(s))) ends.push(m.index + m[0].length);
  let lead = s; for (const e of ends) { const c = s.slice(0, e); if (c.trim().length >= 20 && (c.match(/"/g) || []).length % 2 === 0) { lead = c; break; } }
  return [lead.trim(), s.slice(lead.length).trim()];
};
// translated text from the TH map (exact English keys). Codes stay as they are; anything else untranslated gets the EN-only tag.
const isCode = s => /^[A-Za-z0-9+ .]{1,14}$/.test(s) && !/\s[a-z]/.test(s);
const tbi = (en, cls = '') => TH[en] ? bi(en, TH[en], cls) : isCode(en) ? `<span class="${cls}">${esc(en)}</span>` : `<span class="${cls}">${esc(en)} ${ENONLY}</span>`;
const tbil = en => TH[en] ? bil(en, TH[en]) : isCode(en) ? esc(en) : `${esc(en)} ${ENONLY}`;
// data text with an optional _th field: given Thai wins, else the TH map, else the EN-only tag (never untagged English).
const bx = (en, th, cls = '') => th ? bi(en, th, cls) : tbi(en, cls);
const bxl = (en, th) => th ? bil(en, th) : tbil(en);
const ROLE_TH = { Student: 'นักเรียน', Parent: 'ผู้ปกครอง', Teacher: 'ครู', Admin: 'แอดมิน' };

// ---------- icons (Lucide-style, stroke 1.75) ----------
const ICONS = {
  'check-circle': '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  eye: '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
  hammer: '<path d="m15 12-8.37 8.37a1 1 0 1 1-3-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.91-1.91A2 2 0 0 1 19 8.17V7l-2.26-2.26a6 6 0 0 0-4.2-1.76L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.17a2 2 0 0 1 1.42.59L18.5 14.5"/>',
  'circle-dashed': '<path d="M10.1 2.18a10 10 0 0 1 3.8 0"/><path d="M13.9 21.82a10 10 0 0 1-3.8 0"/><path d="M17.61 3.72a10 10 0 0 1 2.69 2.7"/><path d="M2.18 13.9a10 10 0 0 1 0-3.8"/><path d="M20.28 17.61a10 10 0 0 1-2.7 2.69"/><path d="M21.82 10.1a10 10 0 0 1 0 3.8"/><path d="M3.72 6.39a10 10 0 0 1 2.7-2.69"/><path d="M6.39 20.28a10 10 0 0 1-2.69-2.7"/>',
  'user-check': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/>',
  'octagon-x': '<path d="m15 9-6 6"/><path d="M2.59 16.73A2 2 0 0 1 2 15.31V8.69a2 2 0 0 1 .59-1.42l4.69-4.68A2 2 0 0 1 8.69 2h6.62a2 2 0 0 1 1.42.59l4.68 4.68A2 2 0 0 1 22 8.69v6.62a2 2 0 0 1-.59 1.42l-4.68 4.68a2 2 0 0 1-1.42.59H8.69a2 2 0 0 1-1.42-.59z"/><path d="m9 9 6 6"/>',
  package: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 8.7 5 8.7-5"/>',
  'git-merge': '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9a9 9 0 0 0 9 9"/>',
  'git-branch': '<path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  'shield-check': '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  star: '<path d="M11.53 2.3a.53.53 0 0 1 .95 0l2.31 4.68a2.12 2.12 0 0 0 1.6 1.16l5.16.76a.53.53 0 0 1 .3.9l-3.74 3.64a2.12 2.12 0 0 0-.61 1.88l.88 5.14a.53.53 0 0 1-.77.56l-4.62-2.43a2.12 2.12 0 0 0-1.97 0L6.4 21.01a.53.53 0 0 1-.77-.56l.88-5.14a2.12 2.12 0 0 0-.61-1.88L2.16 9.8a.53.53 0 0 1 .3-.91l5.16-.75a2.12 2.12 0 0 0 1.6-1.16z"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'chevron-left': '<path d="m15 18-6-6 6-6"/>',
  'chevron-right': '<path d="m9 18 6-6-6-6"/>',
  'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  'zoom-in': '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/><path d="M11 8v6"/><path d="M8 11h6"/>',
  'folder-lock': '<rect width="8" height="5" x="14" y="17" rx="1"/><path d="M10 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v2.5"/><path d="M20 17v-2a2 2 0 1 0-4 0v2"/>',
  'list-checks': '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  'eye-off': '<path d="M10.73 5.08a10.74 10.74 0 0 1 11.2 6.57 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-1.44 2.49"/><path d="M14.08 14.16a3 3 0 0 1-4.24-4.24"/><path d="M17.48 17.5a10.75 10.75 0 0 1-15.42-5.15 1 1 0 0 1 0-.7 10.75 10.75 0 0 1 4.45-5.14"/><path d="m2 2 20 20"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  'rotate-ccw': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  'user-x':'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" x2="22" y1="8" y2="13"/><line x1="22" x2="17" y1="8" y2="13"/>',
  key: '<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
  'file-text': '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  'map-pin': '<path d="M20 10c0 5-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  send: '<path d="M14.54 21.69a.5.5 0 0 0 .94-.03l6.5-19a.5.5 0 0 0-.64-.63l-19 6.5a.5.5 0 0 0-.02.93l7.93 3.18a2 2 0 0 1 1.11 1.11z"/><path d="m21.85 2.15-10.94 10.94"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  toggle: '<rect width="20" height="12" x="2" y="6" rx="6"/><circle cx="16" cy="12" r="2"/>',
  'book-open': '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
  route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  kanban: '<path d="M6 5v11"/><path d="M12 5v6"/><path d="M18 5v14"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  'layout-dashboard': '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  'message-square': '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  'log-in': '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>',
  banknote: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  languages: '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  compass: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36z"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
};
const SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(ICONS).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${v}</symbol>`).join('')}</defs></svg>`;

// ---------- pictures -> inline webp ----------
const browser = await chromium.launch();
const bpage = await browser.newPage();
const IMG = new Map();
for (const d of D) for (const e of d.evidence || []) {
  if (IMG.has(e.image_path)) continue;
  if (!existsSync(e.image_path)) { console.warn('MISSING', e.image_path); continue; }
  const ext = extname(e.image_path).slice(1).toLowerCase();
  const raw = `data:${ext === 'jpg' ? 'image/jpeg' : 'image/' + ext};base64,` + readFileSync(e.image_path).toString('base64');
  IMG.set(e.image_path, await bpage.evaluate(async ({ raw }) => {
    const im = new Image(); im.src = raw; await im.decode();
    const s = Math.min(1, 1400 / im.naturalWidth), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return { url: c.toDataURL('image/webp', 0.8), w: c.width, h: c.height };
  }, { raw }));
}
await browser.close();

// ---------- sections (array order = page order; the number shown is the position, so the Jump-to list matches) ----------
const SINCE = R.sinceFrom ? [`Since ${R.sinceFrom}`, `ตั้งแต่ ${R.sinceFrom}`] : ['Since the last page', 'ตั้งแต่หน้าก่อน'];
const SECS = [
  ['p1', 'layout-dashboard', 'Where things stand', 'สถานะตอนนี้'],
  ['p5', 'history', ...SINCE],
  ['p2', 'route', 'The road to publish', 'เส้นทางสู่การเปิดตัว'],
  ['p3', 'kanban', 'Work tracks', 'งานแต่ละสาย'],
  ['p4', 'users', 'Who does what', 'ใครทำอะไร'],
  ['p6', 'message-square', 'Your decisions', 'คำถามที่รอคุณตัดสิน'],
  ['p8', 'toggle', 'Check the new looks, Old | New', 'ดูหน้าตาใหม่ เทียบเดิม | ใหม่'],
  ['p7', 'flag', 'After tonight', 'หลังคืนนี้'],
];
const secNo = id => SECS.findIndex(s => s[0] === id) + 1;
if (secNo('p6') !== 6) throw new Error('part 6 must stay "Your decisions": the journey and people cards say "Answer part 6"');
const secHead = id => { const [, icn, en, th] = SECS[secNo(id) - 1]; return `<div class="sh"><span class="n">${secNo(id)}</span>${ic(icn)}<h2>${bil(en, th)}</h2></div>`; };
const CHEV = ic('chevron-down', 'chev');
const CTA = `<a class="btn primary" href="#p6">${bil('Answer now', 'ตอบเลย')}${ic('arrow-right')}</a>`;
// part 7: every Old|New gate in one place (owner-roadmap-data/looks.json + looks/*.json); pictures stay file:// links, lazy
const LOOKS = looksSection(loadLooks(here('./owner-roadmap-data/looks.json')), { esc, bi, bil, ic, CHEV, chip, head: secHead });
for (const g of loadLooks(here('./owner-roadmap-data/looks.json'))) if (g.missing.length) console.warn('LOOKS MISSING', g.id, g.missing.length, g.missing[0]);
const tr = id => R.tracks.find(t => t.id === id) || { items: [] };
const ADMIN = tr('admin'), HK = tr('hkico');

// ---------- part 1 tiles ----------
const tileAdmin = a => `<ol class="segs" aria-label="${esc(ADMIN.items.map(it => `${it.code}: ${ST[it.state][0]}`).join(', '))}">${ADMIN.items.map(it =>
  `<li class="s-${it.state}"><span class="b">${ic(SICON[it.state])}</span><span class="cd">${esc(it.code)}</span></li>`).join('')}</ol>
  <p class="cap"><b>${a.meter.done} / ${a.meter.of}</b>${bil(`${a.meter.label}`, `เสร็จ ${a.meter.done} จาก ${a.meter.of}`)}</p>`;
// one square per lesson: only items that carry an explicit "lessons" count (C8/C9/C10 are fixes and plans, not lesson groups)
const tileHk = a => {
  const groups = HK.items.filter(it => +it.lessons > 0).map(it => ({ code: it.code, n: +it.lessons }));
  let k = 0; const mv = a.meter.second ? a.meter.second.done : 0;
  const sq = groups.map(g => `<div class="lg"><span class="sq">${Array.from({ length: g.n }, () => `<i${k++ < mv ? ' class="mv"' : ''}></i>`).join('')}</span><span class="cd">${esc(g.code)} · ${g.n}</span></div>`).join('');
  return `<div class="lgrid" role="img" aria-label="${esc(`${a.meter.done} of ${a.meter.of} ${a.meter.label}; ${mv} of ${a.meter.of} ${a.meter.second?.label || ''}`)}">${sq}</div>
  <ul class="legend"><li><i></i><b>${a.meter.done}/${a.meter.of}</b>${bil('story card', 'การ์ดเรื่อง')}</li><li><i class="mv"></i><b>${mv}/${a.meter.of}</b>${bil('moving stage', 'ฉากเคลื่อนไหว')}</li>
  <li><i class="no"></i>${a.meter.third ? bx(a.meter.third.label, a.meter.third.label_th) : `<b>0</b>${bil('games, no island map yet', 'เกม ยังไม่มีแผนที่เกาะ')}`}</li></ul>`;
};
const tilePub = a => {
  const h = (a.line.match(/\b([0-9a-f]{7,10})\b/) || [])[1], f = (a.line.match(/(\d+) files/) || [])[1], pr = (a.line.match(/(\d+) problems/) || [])[1];
  const mine = R.after.filter(x => x.who === 'You');
  return `${h ? `<div class="stats"><div><b>${esc(h)}</b>${bi('release build', 'บิลด์รีลีส')}</div><div><b>${esc(f ?? '–')}</b>${bi('files', 'ไฟล์')}</div><div><b>${esc(pr ?? '–')}</b>${bi('problems', 'ปัญหา')}</div></div>` : ''}
  <ul class="ylist">${mine.map(x => `<li>${ic('user-check')}${bx(x.step, x.step_th)}</li>`).join('')}</ul>`;
};
const TILEVIZ = [tileAdmin, tileHk, tilePub];
const TICON = { review: 'eye', owner: 'user-check', done: 'check-circle', build: 'hammer', plan: 'circle-dashed', blocked: 'octagon-x' };
const tiles = R.asks.map((a, i) => `<article class="card tile s-${a.tone}">
  <p class="q">${bx(a.q, a.q_th)}</p>
  <p class="verdict"><span class="vi">${ic(TICON[a.tone] || 'info')}</span>${bx(a.verdict, a.verdict_th)}</p>
  ${(TILEVIZ[i] || (() => ''))(a)}
  <details class="more"><summary>${bil('Details', 'รายละเอียด')}${CHEV}</summary><p>${bx(a.line, a.line_th)}</p></details>
</article>`).join('');
// newest 8 lines stay open; older ones fold into "Earlier" above them so the column does not tower over the tiles
const tlLi = s => `<li><time>${s.t === 'now' ? bil('now', 'ตอนนี้') : esc(s.t)}</time>${bx(s.what, s.what_th)}</li>`;
const SHOWN = 8, older = R.since.slice(0, Math.max(0, R.since.length - SHOWN)), newer = R.since.slice(older.length);
const since = `<div class="card since" id="p5"><h3><span class="n">${secNo('p5')}</span>${bil(...SINCE)}</h3>${older.length ? `<details class="tl-more"><summary>${bil(`Earlier (${older.length})`, `ก่อนหน้า (${older.length})`)}${ic('chevron-down', 'chev')}</summary><ol class="tl">${older.map(tlLi).join('')}</ol></details>` : ''}<ol class="tl">${newer.map(tlLi).join('')}</ol></div>`;

// ---------- next moves ----------
const youP = R.people.find(p => p.who === 'You') || { next: [] };
const MV_IC = ['package', 'git-merge'];
const moves = `<div class="card moves" role="region" aria-labelledby="mv-h"><h2 class="mv-h" id="mv-h">${ic('compass')}${bi('Your next moves', 'สิ่งที่คุณต้องทำต่อ')}</h2>
  <div class="mvi main"><span class="mi">${ic('message-square')}</span><span class="mt">${OWN ? bi(`Answer the ${OPEN} open decisions`, `ตอบคำถามที่เหลือ ${OPEN} ข้อ`) : bi(`Answer the ${N} decisions`, `ตอบคำถาม ${N} ข้อ`)}</span><span id="mv-c">0/${N}</span>${CTA}</div>
  ${LOOKS.n ? `<div class="mvi main"><span class="mi">${ic('toggle')}</span><span class="mt">${bi(`Check the new looks: ${LOOKS.n} checks, keep new or old`, `ดูหน้าตาใหม่ ${LOOKS.n} รอบ เลือกใช้แบบใหม่หรือแบบเดิม`)}</span><span id="mv-lk">0/${LOOKS.n}</span><a class="btn primary" href="#p8">${bil('Look now', 'ดูเลย')}${ic('arrow-right')}</a></div>` : ''}
  ${youP.next.slice(0, 2).map((x, i) => `<div class="mvi"><span class="mi">${ic(MV_IC[i] || 'flag')}</span>${bx(x, (youP.next_th || [])[i], 'mt')}</div>`).join('')}</div>`;

// ---------- journey, tracks, people, after ----------
const youN = Math.max(0, R.journey.findIndex(j => j.state === 'now'));
const JICON = ['package', 'hammer', 'shield-check', 'user-check', 'git-merge', 'globe', 'megaphone'];
const journey = `<ol class="journey">${R.journey.map((j, i) => {
  const tag = j.state === 'now' ? bil('We are here', 'เราอยู่ตรงนี้') : j.state === 'owner' ? bil('You', 'คุณ') : '';
  const sub = /part 6/i.test(j.sub) ? CTA : bx(j.sub, j.sub_th);
  return `<li class="j-${j.state}"${i === youN ? ' aria-current="step"' : ''}><span class="jn">${ic(j.state === 'done' ? 'check' : JICON[i] || 'circle-dashed')}</span>
  <span class="jtx"><span class="jl">${bx(j.label, j.label_th)}</span><span class="js">${sub}</span></span>${tag ? `<span class="jt">${tag}</span>` : ''}</li>`;
}).join('')}</ol>`;

const ORDER = ['owner', 'blocked', 'build', 'review', 'plan', 'done'];
const track = t => {
  const by = Object.fromEntries(ORDER.map(s => [s, t.items.filter(it => it.state === s)]));
  const stack = ORDER.filter(s => by[s].length).map(s => `<span class="s-${s}${s === 'blocked' ? ' hatch' : ''}" style="flex:${by[s].length}" title="${esc(ST[s][0])}: ${by[s].length}">${ic(SICON[s])}${by[s].length}</span>`).join('');
  const cols = ORDER.filter(s => by[s].length).map(s => `<div class="col"><div class="col-h">${chip(s)}<span class="cnt">${by[s].length}</span></div>
  ${by[s].map(it => `<details class="item${s === 'blocked' ? ' hatch' : ''}"><summary><span class="code">${esc(it.code)}</span><span class="nm">${bx(it.name, it.name_th)}</span>${CHEV}</summary>${bx(it.note, it.note_th, 'inote')}</details>`).join('')}</div>`).join('');
  return `<article class="card track" id="t-${esc(t.id)}"><div class="track-h"><h3>${bx(t.title, t.title_th)}</h3></div>
  <div class="stack" role="img" aria-label="${esc(ORDER.filter(s => by[s].length).map(s => `${by[s].length} ${ST[s][0]}`).join(', '))}">${stack}</div>
  <div class="board">${cols}</div></article>`;
};

const people = R.people.map(p => `<article class="card person${p.who === 'You' ? ' you' : ''}">
  <div class="ph"><span class="av" aria-hidden="true">${esc(p.who[0])}</span><div><b>${p.who === 'You' ? bil('You', 'คุณ') : esc(p.who)}</b><span class="role">${tbil(p.role)}</span></div></div>
  <div><span class="lbl">${bil('Now', 'ตอนนี้')}</span><div class="now">${p.now === 'Answer part 6' ? CTA : bx(p.now, p.now_th)}</div></div>
  <div><span class="lbl">${bil('Next', 'ถัดไป')}</span><ul class="nx">${p.next.map((x, i) => `<li>${bx(x, (p.next_th || [])[i])}</li>`).join('')}</ul></div>
</article>`).join('');

const WHO_IC = { You: 'user-check', Relief: 'shield-check', GPT: 'hammer', Claude: 'hammer', All: 'users', 'Claude + GPT': 'users' };
const WHO_TH = { You: 'คุณ', All: TH.All || 'ทุกคน' };
const after = `<ol class="after">${R.after.map((x, i) => `<li class="card"><span class="an">${i + 1}</span><div class="at">${bx(x.step, x.step_th, 'st')}<span class="tags">${chip(x.state)}<span class="who">${ic(WHO_IC[x.who] || 'users')}${WHO_TH[x.who] ? bil(x.who, WHO_TH[x.who]) : esc(x.who)}</span></span></div></li>`).join('')}</ol>`;

// ---------- part 6: decisions, one at a time ----------
const GROUPS = [
  [1, 4, 'banknote', 'Money rules (O47)', 'กฎเรื่องเงิน (O47)'],
  [5, 8, 'book-open', 'HKICO lessons', 'บทเรียน HKICO'],
  [9, 10, 'folder-lock', 'Study and exam access', 'งานศึกษาและสิทธิ์ข้อสอบ'],
  [11, 14, 'users', 'Teacher side (BeBetter study)', 'ฝั่งครู (จากการศึกษา BeBetter)'],
  [15, 15, 'banknote', 'Money rules follow-up (open)', 'กฎเรื่องเงิน ข้อต่อเนื่อง (รอคำตอบ)'],
  [16, 18, 'map-pin', 'HKICO island map (C10, open)', 'แผนที่เกาะ HKICO (C10 รอคำตอบ)'],
  [19, 19, 'route', 'Lesson trail on phones (G1b, open)', 'ทางเดินในบทเรียนบนมือถือ (G1b รอคำตอบ)'],
  [20, 21, 'map-pin', 'HKICO island map, more (C10 r2, open)', 'แผนที่เกาะ HKICO เพิ่มเติม (C10 r2 รอคำตอบ)'],
  [22, 24, 'clock', 'Lesson loading + saved label (Q9 plan, open)', 'หน้ารอโหลดและป้ายบันทึก (Q9 แผน รอคำตอบ)'],
  [25, 26, 'compass', 'Scratch 3D desert l2 to l4 (Q5 plan, open)', 'ด่าน Scratch ทะเลทราย 3D บท l2 ถึง l4 (Q5 แผน รอคำตอบ)'],
  [27, 31, 'users', 'Class view + role switch (Q14 plan, open)', 'มุมมองฉายและปุ่มสลับบทบาท (Q14 แผน รอคำตอบ)'],
  [32, 37, 'layout-dashboard', 'Admin checks + local demo data (G9, seed, open)', 'งานแอดมินและข้อมูลทดลอง (G9 ข้อมูลทดลอง รอคำตอบ)'],
];
const grpOf = n => GROUPS.find(([a, b]) => n >= a && n <= b);
const TOPIC = { 10: 'folder-lock', 11: 'megaphone', 12: 'list-checks', 13: 'users', 14: 'eye-off', 32: 'check-circle', 33: 'languages', 34: 'clock', 35: 'banknote', 36: 'rotate-ccw', 37: 'user-x' };
const LOGIN_RE = [/^Open http:\/\/127\.0\.0\.1:5178\/login \(local/, /^Choose 'Parent, teacher or admin' and sign in as /, /^Pick "Student", then "Sign in now"/, /^Note: the local site /, /^1\. Open http:\/\/127\.0\.0\.1:5178\/login, choose 'Student'/];
const roleOf = s => /admin\.a@/.test(s) ? 'Admin' : /teacher\.a@/.test(s) ? 'Teacher' : /parent/.test(s) ? 'Parent' : /demo\.qa\.all|'Student'|"Student"/.test(s) ? 'Student' : '';
const steps = d => {
  const out = []; let login = false;
  for (const s of d.where_to_look || []) {
    if (LOGIN_RE.some(re => re.test(s))) {
      const role = roleOf(s);
      if (!login) { login = true; out.push({ login: true, role }); } else if (role) out.find(o => o.login).role ||= role;
      continue;
    }
    out.push({ text: s.replace(/^\d+\.\s+/, '') });
  }
  return out.map(o => o.login
    ? `<li class="lgn">${o.role ? `<a href="#login">${bil(`Sign in as ${o.role}: see the Login card`, `เข้าสู่ระบบเป็น${ROLE_TH[o.role]} ดูบัญชีทดลองด้านบน`)}</a>` : `<a href="#login">${bil('Sign in: see the Login card', 'เข้าสู่ระบบ ดูบัญชีทดลองด้านบน')}</a>`}</li>`
    : `<li>${linkify(o.text)}</li>`).join('');
};

const evidence = d => {
  const ev = (d.evidence || []).filter(e => IMG.has(e.image_path));
  if (!ev.length) return `<div class="topic"><span class="tic">${ic(TOPIC[d.decision] || 'image')}</span>${bi('No screenshot yet for this question', 'ข้อนี้ยังไม่มีภาพ')}</div>`;
  const zl = (e, i) => `Enlarge picture ${i + 1} of ${ev.length}: ${e.caption_en} · ขยายภาพ ${i + 1} จาก ${ev.length}`;
  const e0 = ev[0], im0 = IMG.get(e0.image_path);
  const hero = `<figure class="hf"><button type="button" class="zoom" data-i="0" data-cap-en="${esc(e0.caption_en)}" data-cap-th="${esc(e0.caption_th)}" aria-label="${esc(zl(e0, 0))}"><img src="${im0.url}" width="${im0.w}" height="${im0.h}" alt="${esc(e0.caption_en)}" decoding="async"><span class="zi">${ic('zoom-in')}<span class="zc">1/${ev.length}</span></span></button>
  <figcaption>${bi(e0.caption_en, e0.caption_th)}<button type="button" class="capmore" aria-expanded="false"><span class="cl-more">${bil('Read caption', 'อ่านต่อ')}</span><span class="cl-less">${bil('Show less', 'ย่อ')}</span></button></figcaption></figure>`;
  const thumbs = ev.length < 2 ? '' : `<div class="thumbs" role="group" aria-label="Pictures · รูปภาพ">${ev.map((e, i) => { const im = IMG.get(e.image_path);
    return `<button type="button" class="thumb" data-i="${i}" data-cap-en="${esc(e.caption_en)}" data-cap-th="${esc(e.caption_th)}" data-zl="${esc(zl(e, i))}" aria-pressed="${i === 0}" aria-label="${esc(`Show picture ${i + 1}: ${e.caption_en} · แสดงภาพ ${i + 1}`)}">${i === 0 ? '<span class="tph" data-same></span>' : `<img src="${im.url}" width="${im.w}" height="${im.h}" alt="" decoding="async">`}</button>`; }).join('')}</div>`;
  return `<div class="ev">${hero}${thumbs}</div>`;
};

const option = (d, o, i) => {
  const [lead, rest] = splitLead(o.effect_en);
  const k = o.key.length > 3 ? String.fromCharCode(65 + i) : o.key, lt = LEAD[`${d.decision}:${o.key}`] || o.effect_th;
  return `<div class="ocard"><label class="opt"><input type="radio" class="vh" name="d${d.decision}" value="${esc(o.key)}" data-k="${esc(k)}" data-label="${esc(o.label_en)}" data-label-th="${esc(o.label_th)}">
  <span class="okey"><b>${esc(k)}</b>${ic('check')}</span>
  <span class="ob"><span class="ol">${bi(o.label_en, o.label_th)}</span>${o.recommended ? `<span class="tpick">${ic('star')}${bil('Team pick', 'ทีมแนะนำ')}</span>` : ''}${lead ? (lt ? bi(lead, lt, 'oe') : `<span class="oe">${esc(lead)} ${ENONLY}</span>`) : ''}</span></label>
  ${rest ? `<details class="more"><summary>${bil('More', 'เพิ่มเติม')}${CHEV}</summary><p class="mb">${o.more_th ? bi(rest, o.more_th) : `${esc(rest)} ${ENONLY}`}</p></details>` : ''}</div>`;
};

// a question the Owner already answered in TEAM_CHAT: show the answer, time and verbatim words instead of radios (nothing stored)
const okey = (d, o) => { const i = d.options.indexOf(o); return o.key.length > 3 ? String.fromCharCode(65 + i) : o.key; };
const owned = d => {
  const a = d.answered, o = a.key ? d.options.find(x => x.key === a.key) : null;
  return `<div class="owned" role="group" aria-label="${esc(`Your answer at ${a.when} · คำตอบของคุณ ${a.when}`)}">
    <p class="ow-h">${ic('check-circle')}${bil(`You answered at ${a.when}`, `คุณตอบแล้ว ${a.when}`)}</p>
    ${o ? `<p class="ow-pick"><span class="okey"><b>${esc(okey(d, o))}</b></span>${bi(o.label_en, o.label_th, 'ol')}</p>` : ''}
    <p class="ow-w"><span class="lbl">${bil('Your words', 'คำของคุณ')}</span><q>${esc(a.words)}</q></p>
    ${a.note_en ? `<p class="ow-note">${a.note_th ? bi(a.note_en, a.note_th) : `${esc(a.note_en)} ${ENONLY}`}</p>` : ''}
    <details class="more"><summary>${bil('Options we offered', 'ตัวเลือกที่เสนอ')}${CHEV}</summary><ul class="ow-opts">${d.options.map(x => `<li${x === o ? ' class="pick"' : ''}><b>${esc(okey(d, x))}</b>${bi(x.label_en, x.label_th)}</li>`).join('')}</ul></details>
  </div>`;
};

const decision = d => {
  const n = d.decision, g = grpOf(n), anyRec = d.options.some(o => o.recommended), hasEv = (d.evidence || []).some(e => IMG.has(e.image_path));
  const a = d.answered, ao = a?.key ? d.options.find(x => x.key === a.key) : null;
  const ownAttr = a ? ` data-owner="1" data-when="${esc(a.when)}" data-words="${esc(a.words)}"${ao ? ` data-k="${esc(okey(d, ao))}" data-label="${esc(ao.label_en)}" data-label-th="${esc(ao.label_th)}"` : ''}` : '';
  return `<article class="card dec${a ? ' ok owner' : ''}" id="d${n}" data-n="${n}"${ownAttr} aria-labelledby="dq${n}">
  <header class="dh"><span class="num" aria-hidden="true">${n}</span><div class="dhx">${g ? `<p class="eyebrow">${ic(g[2])}${bil(g[3], g[4])}</p>` : ''}<h3 class="dq" id="dq${n}"><span class="vh">Question ${n} · ข้อ ${n}: </span>${bi(d.question_en, d.question_th)}</h3></div>
  <span class="state"><span class="no">${ic('circle-dashed')}${bil('Not answered', 'ยังไม่ตอบ')}</span><span class="yes">${ic('check-circle')}${a ? bil(`Answered ${a.when}`, `ตอบแล้ว ${a.when}`) : bil('Answered', 'ตอบแล้ว')}</span></span></header>
  <div class="db${hasEv ? '' : ' noev'}">${evidence(d)}
  <div class="ans">
    ${a ? owned(d) : `<fieldset><legend class="vh">${esc(d.question_en)} · ${esc(d.question_th)}</legend>
    ${anyRec ? '' : `<p class="nopick">${ic('info')}${bil('No team pick on this one: your call', 'ข้อนี้ทีมไม่ได้เสนอ คุณเลือกเอง')}</p>`}
    <div class="opts">${d.options.map((o, i) => option(d, o, i)).join('')}</div></fieldset>
    <button type="button" class="btn ghost addnote" aria-controls="note${n}">${ic('plus')}${bil('Add a note', 'เพิ่มหมายเหตุ')}</button>
    <label class="note" id="note${n}" hidden><span>${bil('Note (optional)', 'หมายเหตุ (ไม่บังคับ)')}</span><textarea rows="2" data-note="${n}"></textarea></label>`}
    <div class="discs">
      ${d.why_en ? `<details><summary>${ic('info')}${bil('Why it matters', 'ทำไมสำคัญ')}${CHEV}</summary><div class="body">${WHY[n] || d.why_th ? bi(d.why_en, WHY[n] || d.why_th) : `<p>${esc(d.why_en)} ${ENONLY}</p>`}</div></details>` : ''}
      ${d.where_to_look?.length ? `<details><summary>${ic('map-pin')}${bil('See it yourself', 'เปิดดูเอง')} ${ENONLY}${CHEV}</summary><div class="body"><ol class="steps">${steps(d)}</ol></div></details>` : ''}
      ${d.source_refs?.length ? `<details><summary>${ic('file-text')}${bil('Sources', 'ที่มา')}${CHEV}</summary><div class="body"><ul class="src">${d.source_refs.map(s => `<li><code>${esc(s)}</code></li>`).join('')}</ul></div></details>` : ''}
    </div>
  </div></div>
</article>`;
};

const A = R.accounts;
const login = `<details class="card login" id="login"><summary>${ic('log-in')}${bil('Login for "See it yourself"', 'บัญชีสำหรับเปิดดูเอง')}${CHEV}</summary><div class="lbody">
  <div class="lrow"><span class="lbl">${bil('Site', 'เว็บ')}</span><code>${esc(A.url)}</code><button type="button" class="cpy" data-copy="${esc(A.url)}">${ic('copy')}${bil('Copy', 'คัดลอก')}</button></div>
  <div class="lrow"><span class="lbl">${bil('Password for every account', 'รหัสผ่านทุกบัญชี')}</span><code>${esc(A.password)}</code><button type="button" class="cpy" data-copy="${esc(A.password)}">${ic('copy')}${bil('Copy', 'คัดลอก')}</button></div>
  <div class="accts">${A.rows.map(([role, choice, user]) => `<div class="acct"><span class="rl">${bil(role, ROLE_TH[role])}</span><span class="small muted">${bil('Login choice', 'ปุ่มที่เลือก')}: "${esc(choice)}"</span><code>${esc(user)}</code><button type="button" class="cpy" data-copy="${esc(user)}">${ic('copy')}${bil('Copy username', 'คัดลอกชื่อผู้ใช้')}</button></div>`).join('')}</div>
  <p class="small muted" style="margin-top:12px">${bi('Local site, up only while Relief runs a check. Synthetic demo accounts only: no real people or money.', 'เว็บในเครื่อง เปิดเฉพาะตอน Relief ตรวจ ใช้บัญชีทดลองเท่านั้น ไม่มีคนจริงหรือเงินจริง')}</p>
  <p class="small muted" style="margin-top:8px">${bi('Option details after the first line and the "See it yourself" steps are in English only for now.', 'รายละเอียดตัวเลือกหลังบรรทัดแรก และขั้นตอน "เปิดดูเอง" ยังเป็นภาษาอังกฤษเท่านั้น')}</p>
</div></details>`;

const rrow = d => { const n = d.decision, s = SHORT[n] || d.short || [d.question_en, d.question_th];
  return `<a class="rrow" href="#d${n}" data-jump="${n}"><span class="rn">${n}</span>${bi(s[0], s[1], 'rt')}<span class="rk">${ic('check')}<b></b></span><span class="vh">, not answered · ยังไม่ตอบ</span></a>`; };
const railGroups = [...GROUPS.map(([a, b, icn, en, th]) => [D.filter(d => d.decision >= a && d.decision <= b), icn, en, th]), [D.filter(d => !grpOf(d.decision)), 'list-checks', 'Other questions', 'คำถามอื่น']];
const rail = `<nav class="rail card" aria-label="All questions · คำถามทั้งหมด">${railGroups.filter(([ds]) => ds.length).map(([ds, icn, en, th]) => `<h3>${ic(icn)}${bil(en, th)}</h3>${ds.map(rrow).join('')}`).join('')}</nav>`;
const pgText = `<span class="bil"><span class="en">Question <b class="pg-n">1</b> of ${N}</span><span class="sep" aria-hidden="true"> · </span><span class="th" lang="th">ข้อ <b class="pg-n">1</b> จาก ${N}</span></span>`;
const pager = cls => `<div class="pager pg-${cls}"><button type="button" class="btn" data-step="-1" aria-label="Previous question · ข้อก่อนหน้า">${ic('chevron-left')}<span class="pgt">${bil('Previous', 'ก่อนหน้า')}</span></button>
  <p class="pl"${cls === 'top' ? ' aria-live="polite"' : ''}>${pgText}</p>
  <button type="button" class="btn" data-step="1" aria-label="Next question · ข้อถัดไป"><span class="pgt">${bil('Next', 'ถัดไป')}</span>${ic('chevron-right')}</button></div>`;
const strip = `<div class="strip card" role="group" aria-label="Answer progress · ความคืบหน้า"><span id="done-count" role="status"><span class="dcl">0 of ${N} answered · ตอบแล้ว 0/${N}</span><span class="dcs" aria-hidden="true"><b>0/${N}</b> answered · ตอบแล้ว</span></span>
  <span class="cells">${D.map(d => `<a href="#d${d.decision}" data-jump="${d.decision}" aria-label="Question ${d.decision} · ข้อ ${d.decision}">${d.decision}</a>`).join('')}</span>
  <button type="button" class="btn" id="next-un"><span class="nu-l">${bil('Next unanswered', 'ข้อถัดไปที่ยังไม่ตอบ')}</span><span class="nu-s">${bil('Next', 'ข้อถัดไป')}</span>${ic('arrow-right')}</button></div>`;
const review = `<div class="card review" id="review"><h3>${ic('send')}${bi('Review and send', 'ตรวจแล้วส่ง')}</h3>
  <ol class="rv" id="rv"></ol>
  <div class="acts"><button type="button" id="copy" class="btn primary">${ic('copy')}${bil('Copy my answers', 'คัดลอกคำตอบ')}</button>
  <button type="button" id="clear" class="btn danger">${ic('rotate-ccw')}<span id="clear-t">${bil('Clear all', 'ล้างทั้งหมด')}</span></button>
  <span id="copy-msg" role="status" aria-atomic="true"></span><span id="saved"></span></div>
  <details class="astext"><summary>${bil('Show as text', 'ดูเป็นข้อความ')}${CHEV}</summary><textarea id="out" rows="10" readonly aria-label="Your answers as text · คำตอบแบบข้อความ"></textarea></details>
</div>`;
const p6 =`<section id="p6">${secHead('p6')}
  ${OWN ? `<p class="intro own-n">${ic('check-circle')}${bil(`You already answered ${OWN} of these in the team chat, so they are marked done with your words. ${OPEN} are still open.`, `คุณตอบไปแล้ว ${OWN} ข้อในแชตทีม จึงขึ้นว่าตอบแล้วพร้อมคำของคุณ เหลืออีก ${OPEN} ข้อ`)}</p>` : ''}
  <p class="intro">${bi(`Answer the ${N} questions one at a time: use Previous and Next, the question numbers, or the left and right arrow keys. Pictures come from tonight's checks. Your picks stay in this browser only. When you are done, press "Copy my answers" and paste them to Relief.`, `ตอบคำถามทั้ง ${N} ข้อทีละข้อ ใช้ปุ่มก่อนหน้าและถัดไป ตัวเลขข้อ หรือปุ่มลูกศรซ้ายขวา รูปมาจากการตรวจคืนนี้ คำตอบเก็บในเบราว์เซอร์นี้เท่านั้น เสร็จแล้วกด "คัดลอกคำตอบ" แล้ววางส่งให้ Relief`)}</p>
  ${login}
  <div class="decide">${rail}<div class="pane" id="pane">${strip}${pager('top')}${D.map(decision).join('')}${pager('bottom')}${review}</div></div>
</section>`;
const mbar = `<nav class="mbar" aria-label="Question controls · ปุ่มคำถาม"><button type="button" class="btn" data-step="-1" aria-label="Previous question · ข้อก่อนหน้า">${ic('chevron-left')}${bi('Prev', 'ก่อนหน้า')}</button>
  <span class="mb-n"><b class="pg-n">1</b>/${N}</span>
  <button type="button" class="btn" data-step="1" aria-label="Next question · ข้อถัดไป">${bi('Next', 'ถัดไป')}${ic('chevron-right')}</button>
  <button type="button" class="btn primary" id="mb-copy">${ic('copy')}${bi('Copy', 'คัดลอก')}</button></nav>`;

// ---------- page ----------
const Q = Object.fromEntries(D.map(d => [d.decision, [d.question_en, d.question_th]]));
const jumpOpts = [['', 'Jump to · ไปที่'], ...SECS.map(([id, , en, th]) => [id, `${secNo(id)} ${en} · ${th}`]), ['login', 'Login card · บัญชีทดลอง'], ['review', 'Review and send · ตรวจแล้วส่ง']];
const RC = (2 * Math.PI * 13).toFixed(2);
const html = `<!doctype html>
<html lang="en" data-lang="both">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Owner Roadmap</title>
<script>document.documentElement.classList.add('js')</script>
<style>${CSS}${LOOKS.css}</style>
</head>
<body>
<a class="skip" href="#p6">Skip to your decisions · ข้ามไปที่คำถาม</a>
${SPRITE}
<header class="top"><div class="top-in">
  <span class="brand">${ic('route')}${bil('Owner roadmap', 'แผนงาน')}</span>
  <select class="jump-sel" id="jump" aria-label="Jump to a part · ไปที่ส่วน">${jumpOpts.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select>
  <span class="seg" role="group" aria-label="Language · ภาษา"><button type="button" data-setlang="both" aria-pressed="true">EN + ไทย</button><button type="button" data-setlang="en" aria-pressed="false">EN</button><button type="button" data-setlang="th" aria-pressed="false">ไทย</button></span>
  <a class="ring" href="#p6" aria-label="Answered so far, go to your decisions · ตอบแล้ว ไปที่คำถาม"><svg class="r" viewBox="0 0 32 32" aria-hidden="true"><circle class="r-bg" cx="16" cy="16" r="13" fill="none" stroke-width="4"/><circle class="r-fg" cx="16" cy="16" r="13" fill="none" stroke-width="4" stroke-linecap="round" stroke-dasharray="${RC}" stroke-dashoffset="${RC}"/></svg><span id="ring-t">0/${N}</span></a>
</div></header>
<main>
  <div class="hero"><h1>${bil('Owner roadmap', 'แผนงานสำหรับเจ้าของ')}</h1>
    <div class="meta"><span class="pill">${ic('clock')}${bil('As of', 'ข้อมูล ณ')} <b>${esc(R.asOf)}</b></span><span class="pill">${ic('git-branch')}${bil('Branch', 'สาขา')} <code>${esc(R.branch)}</code></span><span class="pill lockp">${ic('lock')}${bxl(R.masterNote, R.masterNote_th)}</span></div></div>
  ${moves}
  <section id="p1">${secHead('p1')}<div class="p1g"><div class="tiles">${tiles}</div>${since}</div></section>
  <section id="p2">${secHead('p2')}${journey}
    <aside class="gap">${ic('info')}<div><h3>${bi('You asked vs what tonight gives', 'ที่คุณขอ กับที่ได้คืนนี้')}</h3><p>${bx(R.honestGap, R.honestGap_th)}</p></div></aside></section>
  <section id="p3">${secHead('p3')}${R.tracks.map(track).join('')}</section>
  <section id="p4">${secHead('p4')}<div class="people">${people}</div></section>
  ${p6}
  ${LOOKS.html}
  <section id="p7">${secHead('p7')}${after}</section>
</main>
<footer>${bi(`Built from roadmap-data.json and decisions.json, as of ${R.asOf}. Synthetic demo data only.`, `สร้างจากไฟล์ข้อมูล ณ ${R.asOf} ใช้ข้อมูลทดลองเท่านั้น`)}</footer>
${mbar}
<dialog id="big" aria-label="Enlarged picture · ภาพขยาย"><div class="bimg" id="big-wrap"></div>
  <div class="bbar"><button type="button" class="btn" id="big-prev" aria-label="Previous picture · ภาพก่อนหน้า">${ic('chevron-left')}</button>
  <p id="big-cap"><b id="big-n"></b> <span class="bi"><span class="en" id="cap-en"></span><span class="th" lang="th" id="cap-th"></span></span></p>
  <button type="button" class="btn" id="big-next" aria-label="Next picture · ภาพถัดไป">${ic('chevron-right')}</button>
  <button type="button" class="btn" id="big-close">${ic('x')}${bil('Close', 'ปิด')}</button></div></dialog>
<script>${LOOKS.js.replace(/<\/script/gi, '<\\/script')}</script>
<script>(${client.toString()})(${JSON.stringify(KEY)}, ${N}, ${JSON.stringify(Q).replace(/</g, '\\u003c')}, ${JSON.stringify(R.asOf)}, ${JSON.stringify(Object.fromEntries(D.map(d => [d.decision, SHORT[d.decision] || d.short || [d.question_en, d.question_th]]))).replace(/</g, '\\u003c')});</script>
</body>
</html>`;
writeFileSync(OUT, html);
console.log('wrote', OUT, (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MB', 'images', IMG.size, 'decisions', N);
