// Owner deck for 30 Oct evening (Relief): one self-contained page in the 28 Oct owner-status style.
// Every picture and clip is embedded (no links out), each step says where to look, and changes are
// shown against the older build (swipe sliders, orange rings, motion clips).
// Run from platform/: node tests/review/owner-deck.mjs [reviewRoot]
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, dirname, extname, basename } from 'node:path';

const REVIEW = process.argv[2] || 'C:/prototype1/review';
const DECK = '2026-10-30_owner-tonight';
const OUT = join(REVIEW, DECK);
const PLAN = join(REVIEW, '2026-10-30_1450_lesson-3d-plan');
const CLIPS = join(OUT, 'clips'), ART = join(OUT, 'art');
const OS = readFileSync(join(REVIEW, '2026-10-28_owner-status/index.html'), 'utf8');
const PLAN_HTML = readFileSync(join(PLAN, 'index.html'), 'utf8');
const FACTS = JSON.parse(readFileSync(join(CLIPS, 'before-facts.json'), 'utf8'));
// The Track A build (owner-clips.mjs ... after) and Relief's gate summary (written by hand from checks.jsonl).
const AFTER = JSON.parse(readFileSync(join(CLIPS, 'after-facts.json'), 'utf8'));
const GATE = existsSync(join(CLIPS, 'a-gate.json')) ? JSON.parse(readFileSync(join(CLIPS, 'a-gate.json'), 'utf8')) : null;
// The A+B fix round: the same screens on the first Track A build (pre) and the fix build (post), the Track B card per
// step (probe-b-l1), what Look here rings when pressed (probe-look) and Relief's re-gate summary.
const json = f => existsSync(join(CLIPS, f)) ? JSON.parse(readFileSync(join(CLIPS, f), 'utf8').replace(/^﻿/, '')) : null;
const PRE = json('pre-facts.json'), POST = json('post-facts.json'), BL1 = json('b-l1-facts.json') || [], BLOOK = json('b-look-facts.json') || [];
const AB = json('ab-gate.json');
const OLD_HEAD = '621730e9', NEW_HEAD = '552fed58';
const SNAP = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()) + ' (Bangkok)';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

// ---------- the plan page, cut into its sections ----------
const fragStart = PLAN_HTML.indexOf('<h2 id="cause">');
const fragEnd = PLAN_HTML.indexOf('</div>\n<script>');
let frag = PLAN_HTML.slice(fragStart, fragEnd);
{ // the 30-picture matrix is drawn by a script on the plan page; draw it statically here
  const sizes = [['pc1920', 'PC 1920x1080'], ['pc1440', 'PC 1440x900'], ['pc1366', 'PC 1366x768'], ['tab834', 'Tablet 834x1112'], ['ph390', 'Phone 390x844']];
  const states = [['guess', 'Guess step, before a pick'], ['tray', 'Guess step, tray open'], ['fix', 'Fix-bug step']];
  let n = 8, html = '';
  for (const [s, sl] of states) {
    html += `<h3>${sl}</h3>`;
    for (const group of [sizes.slice(0, 3), sizes.slice(3)]) {
      html += `<div class="gallery${group[0][0].startsWith('pc') ? '' : ' phone'}">`;
      for (const [k, kl] of group) for (const l of ['en', 'th']) html += `<figure class="after"><img loading="lazy" src="img/mock-${s}-${k}-${l}.png" alt=""><figcaption><span class="tagnum">M${n++}</span>${kl} · ${l.toUpperCase()}</figcaption></figure>`;
      html += '</div><div style="height:12px"></div>';
    }
  }
  frag = frag.replace('<div id="matrix"></div>', html);
}
frag = frag.replace(/ id="([^"]+)"/g, ' id="plan-$1"').replace(/href="#([^"]+)"/g, 'href="#plan-$1"');
const planSections = frag.split('<h2 id="plan-').slice(1).map(chunk => {
  const id = chunk.slice(0, chunk.indexOf('"'));
  const title = strip(chunk.slice(chunk.indexOf('>') + 1, chunk.indexOf('</h2>')));
  return { id, title, body: chunk.slice(chunk.indexOf('</h2>') + 5) };
});

// ---------- pictures: every file is listed first, then embedded once ----------
const IMGS = new Map(); // abs path -> { key, maxW }
function img(path, maxW = 1440) {
  const abs = resolve(path);
  if (!existsSync(abs)) throw new Error('missing picture ' + abs);
  if (!IMGS.has(abs)) IMGS.set(abs, { key: 'i' + IMGS.size, maxW });
  return IMGS.get(abs).key;
}
const P = f => join(PLAN, 'img', f), C = f => join(CLIPS, f), A = f => join(ART, f);
for (const m of frag.matchAll(/<img loading="lazy" src="([^"]+)" alt="">/g)) img(join(PLAN, m[1]), m[1].includes('/mock-') ? 1200 : 1440);
const VIDS = [];
function vid(file) { VIDS.push(file); return 'v' + (VIDS.length - 1); }

// Pre-register the deck's own pictures so their sizes are known before the markup is written.
const deckPics = [C('before-pc-en-start.png'), C('before-pc-en-end.png'), C('before-pc-th-start.png'), C('before-pc-th-end.png'), C('before-phone-en-start.png'), C('before-phone-en-end.png'),
  C('after-pc-en-start.png'), C('after-pc-en-end.png'), C('after-pc-th-start.png'), C('after-pc-th-end.png'), C('after-phone-en-start.png'), C('after-phone-en-end.png'),
  C('desert-walk-pc-end.png'), C('desert-found-pc-end.png'), C('desert-walk-phone-th-end.png'),
  ...['walk-pc', 'walk-bird-pc', 'walk-phone-th', 'found-pc', 'walk-anim-pc'].map(s => C(`oasis2-${s}-end.png`)), P('desert-walk-pc.png'), P('desert-bird-pc.png'), P('desert-walk-phone-th.png'),
  A('hero-before.png'), A('hero-after.png'), A('rocks-cliff.png'), A('rocks-shore.png'), A('cast-low.png'), A('hop-sequence.jpg'), A('hop-motion.gif'), A('walk-sequence.jpg'), A('walk-motion.gif')];
deckPics.forEach(p => img(p));
// Gate pictures: { file, cap, tag } in a-gate.json, ring boxes from gate-shots.json (same px as the picture).
const GSHOT = existsSync(join(CLIPS, 'gate-shots.json')) ? JSON.parse(readFileSync(join(CLIPS, 'gate-shots.json'), 'utf8')) : {};
(GATE?.pics || []).forEach(g => img(C(g.file)));
(AB?.pics || []).forEach(g => img(C(g.file)));
const PAIRS = [
  ['scratch-l1-1366-en', 'PC 1366 · English · HKICO Scratch L1, fix-bug step'],
  ['scratch-l1-1366-th', 'PC 1366 · Thai · HKICO Scratch L1, fix-bug step'],
  ['blockly-l1-1366-en', 'PC 1366 · English · Blockly L1'],
  ['py4-l2-1366-th', 'PC 1366 · Thai · Python 4 L2'],
  ['scratch-l1-1920-en', 'PC 1920 · English · HKICO Scratch L1'],
  ['scratch-l1-390-en', 'Phone 390 · English · HKICO Scratch L1'],
].filter(([k]) => PRE?.[k] && POST?.[k]);
PAIRS.forEach(([k]) => { img(C(`pre-${k}.png`), 1366); img(C(`post-${k}.png`), 1366); });
const BSHOTS = [...['1920', '1366', '834', '390'].map(w => `${w}-current`), ...[0, 1, 2, 3, 4].flatMap(i => [`1366-dot${i}`, `390-dot${i}`])];
for (const lc of ['en', 'th']) for (const s of BSHOTS) if (existsSync(C(`b-l1-${lc}-${s}.png`))) img(C(`b-l1-${lc}-${s}.png`), 1100);
BLOOK.forEach(f => { if (f.held && existsSync(C(`b-l1-${f.lc}-${f.W}-look${f.dot}.png`))) img(C(`b-l1-${f.lc}-${f.W}-look${f.dot}.png`), 1100); });
// 31 Oct morning: the four lesson-page layouts (var-shots.mjs: viewport shots + region boxes in the same px), their
// movement clips (lay-clips.mjs) and C0 in the app (the C0 gate pictures).
const opt = (p, maxW) => existsSync(p) ? (img(p, maxW), true) : false;
const C0G = f => join(OUT, 'c0-gate', f), C0D = f => join(OUT, 'c0-gate', 'desktop', f);
const pickVar = (...ps) => ps.find(p => existsSync(C(`var-${p}-facts.json`)));
const VAR = [
  { p: 'old', label: 'Old bf0a8ec1', tag: 'k-old' },
  { p: 'cur', label: 'Current 552fed58', tag: '' },
  { p: pickVar('rev4', 'rev3'), label: 'REVISE', tag: 'k-cur' },
  { p: pickVar('rew4', 'rew3'), label: 'REWORK', tag: 'k-cur' },
].map(v => ({ ...v, f: json(`var-${v.p}-facts.json`) || {} }));
const LESSONS = [['scratch-l1', 'HKICO Scratch L1'], ['blockly-l1', 'Blockly L1'], ['py4-l2', 'Python 4 L2']];
const VSIZES = [1920, 1366, 1024, 834, 390];
const vpic = (v, l, w, lc) => C(`var-${v.p}-${l}-${w}-${lc}.png`);
for (const v of VAR) for (const [l] of LESSONS) for (const w of VSIZES) for (const lc of ['en', 'th']) opt(vpic(v, l, w, lc), w === 1920 && lc === 'en' ? 1440 : 800);
const LAY = { ...(json('lay-lrev-facts.json') || {}), ...(json('lay-lrew-facts.json') || {}) };
const LAYS = [['1920-en', 'PC 1920 · EN', false], ['1366-th', 'PC 1366 · TH', false], ['390-en', 'Phone 390 · EN', true]];
for (const lab of ['lrev', 'lrew']) for (const [s] of LAYS) { opt(C(`lay-${lab}-${s}-start.png`), 1100); opt(C(`lay-${lab}-${s}-end.png`), 1100); }
opt(C('lay-sf6pre-1366-th-start.png'), 1100);
const XTRA = ['traylesson-py-revise-1366-en', 'traylesson-py-revise-390-en', 'traylesson-py-rework-1920-en', ...['base', 'revise', 'rework'].flatMap(k => [`traynext-${k}-1366`, `traynext-${k}-1920`]),
  'lock-rework-1366-en-rest', 'lock-rework-1366-en-right', 'lock-rework-1920-th-rest', 'lock-rework-1920-th-right', 'jump-rework-1366',
  'cutpre-revise-1920-th', 'cutpre-revise-1366-th', 'cut-revise-1920-th', 'cut-revise-1366-th', 'pyfinish-fix-run', 'pyfinish-write-run'];
XTRA.forEach(f => opt(C(f + '.png'), 1000));
const C0SHOTS = [...['01-guess', '02-code', '03-top', '04-wrong', '06-2d'].flatMap(s => ['en', 'th'].flatMap(lc => [1920, 1366, 834, 390].map(w => `${lc}-${s}-${w}`))),
  'en-05-found-1920', 'en-07-reduced-1366', 'en-07-reduced-390', 'th-07-reduced-1366', 'th-07-reduced-390', 'en-08-frames-1366', 'en-08-frames-390', 'en-09-memory-1366'];
C0SHOTS.forEach(f => opt(C0D(f + '.png'), f.endsWith('1920') ? 1440 : 900));
const C0FIX = ['fix2-check-1920-th', 'fix2-reload-check-1366-en', 'fix2-run-then-check-1366-en', 'fix2-wrong-check-1366-en', 'fix2-c05-run', 'regate-found-1366-en', 'regate-found-1366-th', 'regate-found-1920-en', 'regate-run-1920-en', 'regate-wrong-1366-en'];
C0FIX.forEach(f => opt(C0G(f + '.png'), 1000));
const C0CLIPS = [['c0-wrong-1920-en', 'PC 1920 · EN · wrong answer (change x by −30)'], ['c0-found-1920-en', 'PC 1920 · EN · Run with the right answer (change x by −50)']].filter(([n]) => existsSync(C(n + '.webm')) && opt(C(n + '-start.png'), 1100) && opt(C(n + '-end.png'), 1440));

const browser = await chromium.launch();
const page = await browser.newPage();
const DATA = {}, DIM = {};
for (const [abs, { key, maxW }] of IMGS) {
  const buf = readFileSync(abs), ext = extname(abs).slice(1).toLowerCase();
  const mime = ext === 'jpg' ? 'image/jpeg' : 'image/' + ext;
  const raw = 'data:' + mime + ';base64,' + buf.toString('base64');
  const r = await page.evaluate(async ({ raw, maxW, keep }) => {
    const im = new Image(); im.src = raw; await im.decode();
    if (keep) return { url: raw, w: im.naturalWidth, h: im.naturalHeight };
    const s = Math.min(1, maxW / im.naturalWidth), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return { url: c.toDataURL('image/webp', 0.8), w: im.naturalWidth, h: im.naturalHeight };
  }, { raw, maxW, keep: ext === 'gif' }); // a GIF stays as it is so it keeps moving
  DATA[key] = r.url; DIM[key] = [r.w, r.h];
}
await browser.close();
const K = p => IMGS.get(resolve(p)).key;

// ---------- markup helpers ----------
const SVG = {
  open: '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>',
  copy: '<svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/></svg>',
  check: '<svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  zoom: '<svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5M11 8v6M8 11h6"/></svg>',
  chev: '<svg aria-hidden="true" class="chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
};
function zoomBtn(key, cap) {
  const [w, h] = DIM[key];
  return `<button type="button" class="zoom" data-zoom="${key}" data-cap="${esc(cap)}" aria-label="Enlarge picture: ${esc(cap)}"><img data-img="${key}" alt="${esc(cap)}" width="${w}" height="${h}" decoding="async"><span class="zoom-hint">${SVG.zoom}Enlarge</span></button>`;
}
function shot(path, cap, tags = []) {
  const key = K(path), [w, h] = DIM[key];
  return `<figure class="shot"><div class="tags">${tags.map(([cls, t]) => `<span class="tag ${cls}">${esc(t)}</span>`).join('')}</div>${zoomBtn(key, cap)}<figcaption>${cap} <span class="dim">· ${w}×${h}px</span></figcaption></figure>`;
}
// Orange rings: boxes in px of the picture's own size, turned into % so they scale with it.
function marked(key, rings = []) {
  const [w, h] = DIM[key];
  const rs = rings.map(r => {
    const top = Math.max(0, r.y), bottom = Math.min(h, r.y + r.h);
    const below = top / h < 0.08;
    const right = r.x / w > 0.45; // a label on a ring at the right hangs leftwards so it stays inside the picture
    return `<span class="ring${below ? ' below' : ''}${right ? ' right' : ''}" style="left:${(r.x / w * 100).toFixed(2)}%;top:${(top / h * 100).toFixed(2)}%;width:${(r.w / w * 100).toFixed(2)}%;height:${((bottom - top) / h * 100).toFixed(2)}%"><b>${esc(r.label)}</b></span>`;
  }).join('');
  return `<span class="mk"><img data-img="${key}" alt="" width="${w}" height="${h}" decoding="async">${rs}</span>`;
}
// Before/after swipe. Left = before, right = after. Falls back to side by side if the sizes differ.
function swipe({ before, after, bl, al, bRings = [], aRings = [], cap, label }) {
  const kb = K(before), ka = K(after);
  const same = DIM[kb][0] * DIM[ka][1] === DIM[ka][0] * DIM[kb][1];
  const zooms = `<p class="sw-zoom"><button type="button" class="btn-copy" data-zoom="${kb}" data-cap="${esc(bl + ': ' + cap)}">${SVG.zoom}<span>Enlarge: ${esc(bl)}</span></button><button type="button" class="btn-copy" data-zoom="${ka}" data-cap="${esc(al + ': ' + cap)}">${SVG.zoom}<span>Enlarge: ${esc(al)}</span></button></p>`;
  if (!same) return `<div class="pair-grid"><figure class="shot"><div class="tags"><span class="tag k-old">${esc(bl)}</span></div>${marked(kb, bRings)}</figure><figure class="shot"><div class="tags"><span class="tag k-cur">${esc(al)}</span></div>${marked(ka, aRings)}</figure></div><p class="small">${cap}</p>${zooms}`;
  return `<figure class="swipe-fig"><div class="swipe" data-swipe>
<div class="sw-a">${marked(ka, aRings)}</div>
<div class="sw-b">${marked(kb, bRings)}</div>
<span class="sw-line" aria-hidden="true"><span class="sw-knob">⇆</span></span>
<span class="sw-lab l">${esc(bl)}</span><span class="sw-lab r">${esc(al)}</span>
<input type="range" min="0" max="100" value="50" aria-label="${esc(label || 'Slide between ' + bl + ' and ' + al)}">
</div>
<div class="sw-btns" role="group" aria-label="Quick positions"><button type="button" class="btn-copy" data-sw="100">Show ${esc(bl)}</button><button type="button" class="btn-copy" data-sw="50">Half and half</button><button type="button" class="btn-copy" data-sw="0">Show ${esc(al)}</button><button type="button" class="btn-copy" data-sw="play">Play the wipe</button></div>
<figcaption>${cap}</figcaption>${zooms}</figure>`;
}
function clip(file, posterPath, cap, where, phone = false) {
  const k = vid(file), pk = K(posterPath);
  return `<figure class="clip${phone ? ' phone' : ''}"><div class="tags"><span class="tag k-mo">MOTION</span></div><video data-vid="${k}" data-poster="${pk}" muted loop playsinline controls preload="none" aria-label="${esc(strip(cap))}"></video><figcaption><b>${cap}</b><span class="where-mini"><b>Where to look:</b> ${where}</span></figcaption></figure>`;
}
const where = items => `<div class="where"><p class="where-h">Where to look</p><ol>${items.map(i => `<li>${i}</li>`).join('')}</ol></div>`;
function acct(role, choice, user) {
  const copyBtn = (v, what) => `<button type="button" class="btn-copy" data-copy="${esc(v)}" aria-label="Copy ${role} ${what}">${SVG.copy}<span>Copy</span></button>`;
  return `<div class="acct"><p class="acct-role">${role}</p><dl><dt>Login choice</dt><dd><span class="val-plain">“${esc(choice)}”</span></dd><dt>${user.includes('@') ? 'Email' : 'Username'}</dt><dd><code class="val">${esc(user)}</code>${copyBtn(user, 'username')}</dd><dt>Password</dt><dd><code class="val">LocalDemo!2026</code>${copyBtn('LocalDemo!2026', 'password')}</dd></dl></div>`;
}
const ACCTS = acct('Student', 'Student', 'demo.qa.all') + acct('Parent', 'Parent or teacher?', 'demo.parent.a@example.test') + acct('Teacher', 'Parent or teacher?', 'demo.teacher.a@example.test') + acct('Admin', 'Parent or teacher?', 'demo.admin.a@example.test');
function checklist(id, look) {
  return `<ol class="checklist">${look.map((l, i) => `<li><label class="tick"><input type="checkbox" data-tick="${id}:${i}"><span class="tick-body"><span class="look">${l.look}</span><span class="expect"><b>Expect:</b> ${l.expect}</span></span></label></li>`).join('')}</ol>`;
}
function verdict(s) {
  return `<div class="verdict-wrap" id="verdict-${s.id}"><h3 class="sub-h">${s.ready ? 4 : 3}. Your verdict <span class="sub-note">(a draft, not an approval)</span></h3>
<div class="verdict" role="group" aria-label="Your verdict for step ${s.n}" data-verdict-for="${s.id}"><button type="button" class="v v-good" data-v="good" aria-pressed="false">${SVG.check}<span>Looks good</span></button><button type="button" class="v v-changes" data-v="changes" aria-pressed="false"><span>Needs changes</span></button><button type="button" class="v v-question" data-v="question" aria-pressed="false"><span>Question</span></button></div>
<label class="fb" for="fb-${s.id}">Your feedback on step ${s.n}</label><textarea id="fb-${s.id}" data-k="${s.id}" rows="4" placeholder="What did you see? What should change? (Thai or English is fine)"></textarea></div>`;
}
function decisionBox(d, n, extra = '') {
  return `<div class="decision-box" id="decision-${d.id}"><h3 class="sub-h"><span class="dn">${n}</span>Decision ${n}: ${esc(d.q)} <span class="sub-note">(a draft, not an approval)</span></h3>${d.why}${extra}
<div class="verdict" role="group" aria-label="Your choice for decision ${n}" data-decision="${d.id}">${d.options.map(o => `<button type="button" class="v v-choice" data-v="${esc(o)}" aria-pressed="false"><span>${esc(o)}</span></button>`).join('')}</div>
<label class="fb" for="dec-${d.id}">Comment on decision ${n} (optional)</label><textarea id="dec-${d.id}" data-k="decision:${d.id}" rows="2" placeholder="Optional"></textarea></div>`;
}
const facts = (known, notyet, kh = 'What Relief measured') => `<div class="facts"><div class="known"><h3 class="sub-h">${kh}</h3><ul>${known.map(x => `<li>${x}</li>`).join('')}</ul></div><div class="notyet"><h3 class="sub-h">Not checked yet</h3><ul>${notyet.map(x => `<li>${x}</li>`).join('')}</ul></div></div>`;
const pics = (title, inner, open = true) => `<details class="pics"${open ? ' open' : ''}><summary>${SVG.chev}<span>${title}</span></summary>${inner}</details>`;

// ---------- measured numbers for Track A "before" ----------
const fpc = FACTS['before-pc-en'], fth = FACTS['before-pc-th'], fph = FACTS['before-phone-en'];
const ringOf = (r, label) => ({ ...r, label });
const shrinkPct = Math.round((1 - fpc.after.choice.w / fpc.before.choice.w) * 100);

// ---------- steps and decisions ----------
// Layout numbers over all 30 views per layout (3 lessons x 5 sizes x EN/TH).
const vStat = v => { const rs = Object.values(v.f), n = rs.length || 1, c = fn => rs.filter(fn).length;
  return { n: rs.length, fit: c(r => r.fitsOneView), task: c(r => r.inView?.task), work: c(r => r.inView?.work), action: c(r => r.inView?.action), next: c(r => r.inView?.next),
    screens: Math.max(0, ...rs.map(r => r.pageScreens || 0)), side: Math.max(0, ...rs.map(r => r.sideways || 0)), font: Math.min(99, ...rs.map(r => r.minFont ?? 99)),
    under: rs.reduce((a, r) => a + (r.under13 || 0), 0), travel: Math.round(rs.reduce((a, r) => a + (r.travelPx || 0), 0) / n), card: Math.max(0, ...rs.map(r => r.cardH || 0)),
    solid: c(r => (r.solid || []).length === 1), page: c(r => r.fitsPage) }; };
const VS = VAR.map(vStat), [, , REV, REW] = VS;
const LAYOPTS = ['REWORK (Relief recommends)', 'REVISE (today’s default)','Current 552fed58', 'Old bf0a8ec1', 'Mix (say which parts)'];
const keepOpts = ['Keep as is (default)', 'Change it'];
const DECISIONS = [
  { id: 'layout', q: 'Which lesson-page layout should every lesson use?', options: LAYOPTS,
    why: `<p>Your 20:42 ask: the task card on every step, everything in one view, little movement, no hunting for buttons. Below are the old build, the current build and the two new layouts, on the same 3 lessons, 5 sizes and both languages (30 views each), measured by Relief.</p>
<p class="rec">Relief recommends REWORK, on your three goals. Task, work and Check fit one view on ${REW.fit} of ${REW.n} views (REVISE ${REV.fit}): every PC and 1024 view fits, and it misses only on the phone and on the tablet Python page. The task card is in view on ${REW.task} of ${REW.n} (REVISE ${REV.task}). Next is in the same place on every lesson, so there is no hunting. On the phone the cards move 39 px when the tray opens (REVISE 130 px). REVISE puts the Python work below the view even on a PC at 1366 and 1024.</p>
<p>What REWORK still needs before every lesson uses it: ${REW.under} texts under 13 px (REVISE ${REV.under}), all small labels on the Scratch and Blockly pages (1-12 per view), which is a small fix like should-fix 2. Pages up to ${REW.screens} screens tall (should-fix 5, open). Phone Next is 89-91 px wide (110 asked). REVISE is easier to read today and stays the default until you choose.</p>
<p class="small">Relief’s earlier TEAM_CHAT notes leaned to REVISE. These are the final numbers, on <code>6d947390</code> after all merged fixes, and they change the call.</p>` },
  { id: 'c0a', q: 'C0: on a wrong stop the oasis is only 4×3 px at 1366 (3×2 px on a phone). Keep it this small?', options: keepOpts,
    why: '<p>Your 20:59 note (“you step on to it a little”) made the oasis small: the rule is “smaller than half the smallest gap between a right and a wrong answer”. Seen from the 3D camera at 1366 that is 4×3 px; the stake, the flag and the gap line with its number carry the message.</p><p class="rec">Relief recommends keep: the stake and the gap line read clearly at every size (pictures in this step).</p>' },
  { id: 'c0b', q: 'C0: the bird’s-eye bubble shows “70” at the start of the code step, before Pong moves. Keep?', options: keepOpts,
    why: '<p>The bubble shows the x the starting code gives. It is the same number the 2D stage shows today.</p><p class="rec">Relief recommends keep: it is a correct reading of the code as it stands.</p>' },
  { id: 'c0c', q: 'C0: the “3D” / “Bird’s-eye” switch buttons are 32 px tall on tablet and phone. Keep?', options: keepOpts,
    why: '<p>Fingers like 44 px. The buttons sit on the stage corner, away from the other buttons, so a miss does not press anything else.</p><p class="rec">Relief’s note: keep for now; making them 44 px is a small change if you want it.</p>' },
  { id: 'c0d', q: 'C0: the small preview stage (when the stage is folded) stays flat 2D. Keep?', options: keepOpts,
    why: '<p>The small preview is a thumbnail; the 3D desert opens when the student taps it. Keeping it 2D saves phone memory.</p><p class="rec">Relief recommends keep.</p>' },
];
const STEPS = [
  { n: 1, id: 'layouts', title: 'Lesson page layouts: old vs current vs REVISE vs REWORK (your pick)', track: 'HKICO', owner: 'Claude (build), Relief (gate + measures)', head: '6d947390', url: 'http://127.0.0.1:5175/', ready: true,
    look: [
      { look: 'The 1920 English rows (one per lesson, four layouts each).', expect: 'Orange rings show the task card, the work and Next. On REVISE and REWORK all three are in the one 1920×1080 view; on the old build Next is in view but the page runs long; on the current build Next is out of view on most screens.' },
      { look: 'The two sliders: old against REVISE, old against REWORK.', expect: 'Both new layouts start the work higher and keep Next at the top. REVISE puts Next above the work on the left; REWORK puts it in one fixed band across the top.' },
      { look: 'The movement clips (Answer again, pick, Check).', expect: 'On PC (1920 English, 1366 Thai) the answer cards stay put on both layouts; on REWORK that is new with should-fix 6 (before it, the cards jumped 160 px at 1366). On the phone the cards move 130 px on REVISE and 39 px on REWORK.' },
      { look: 'The fold-outs for 1366, 1024, 834 and 390, English and Thai.', expect: 'Nothing cut off, no sideways scroll. On phones the work sits under the task; on REWORK phone Next is narrow (89-91 px).' },
      { look: 'The numbers table.', expect: 'Compare: views that fit, Next in view, page height, small text, mouse travel.' },
      { look: 'Decision 1: pick the layout.', expect: 'Your pick goes to every lesson. Relief recommends REWORK (more fits one view), with its small text and phone page height fixed next. With no pick, lessons stay on REVISE.' },
    ] },
  { n: 2, id: 'c0', title: 'C0 desert walk in the app (HKICO Scratch L1)', track: 'HKICO', owner: 'Claude (C0 build), GPT (art 7fbaf5a0), Relief (gate)', head: 'fabd28fb in preview1029', url: 'http://127.0.0.1:5175/', ready: true,
    look: [
      { look: 'The three sliders: your approved mock (left) against the app (right).', expect: 'The app matches the mock: the sand grid, camp, the small oasis with its stake and red flag, Pong. On a wrong stop the gap line with its number and the red cross show.' },
      { look: 'The 2D against 3D slider.', expect: 'The flat stage (Lite, reduced motion, failed 3D) shows the same answer at the same place.' },
      { look: 'The clips (wrong answer, right answer).', expect: 'Pong walks with his new walk clip; wrong: “Too far, Pong!”; right: the water fills and Nana says “Water! Well done!”.' },
      { look: 'Thai, tablet and phone pictures.', expect: 'Thai labels read right; nothing is cut; on the phone the stage opens from its small preview.' },
      { look: 'Decisions 2-5.', expect: 'Four small design points Relief found. The default is “keep as is”.' },
    ] },
  { n: 3, id: 'desert', title: 'Desert walk to the oasis (Track C re-plan)', track: 'HKICO', owner: 'Relief (mock), Claude (answer-check note), GPT (art plan)', head: 'plan, 30 Oct', url: '', ready: true,
    look: [
      { look: 'Play clip 1 (PC, Pong goes too far).', expect: 'Pong leaves camp at x 0, passes the oasis at x 50 and stops at x 70 saying 70. Footprints show his walk. Nana says “Too far, Pong!”. The oasis stays in view, so the gap of 20 reads on the grid.' },
      { look: 'Play clip 2 (PC, right answer).', expect: 'Pong stops on x 50. Water fills, sparkles, Nana says “Water! Well done!”.' },
      { look: 'Play clip 3 (phone, Thai).', expect: 'Thai labels แคมป์ and โอเอซิส x: 50, and “เลยไปแล้ว ป๋อง!”. Nothing is cut off at 390 px.' },
      { look: 'Drag the slider: old savanna plan against the new desert plan.', expect: 'The desert reads as a map on sand: camp, grid, oasis. Is this the world you meant?' },
      { look: 'Read “How it plugs into the answer check” (Claude).', expect: 'Scenery never changes a Check; marking stays as today. The 2D stage stays as the fallback.' },
      { look: 'Read “GPT’s art plan”.', expect: 'About 40.5k of the 60k triangle budget on Low, CC0 only, about 14.5 h of Blender. The walk clip is decision 2.' },
    ] },
  { n: 4, id: 'art', title: 'CC0 rocks + Pong hop clip (early art)', track: 'HKICO', owner: 'GPT', head: '329e37d1', url: '', ready: true,
    look: [
      { look: 'Drag the hero slider (left = old rocks, right = new CC0 rocks).', expect: 'Only the rocks change. They keep the soft cel look and sit on the ground with no floating or shiny patches.' },
      { look: 'Look at the two close-ups (cliff, shore).', expect: 'The new boulders read as one family with the rest of the waterhole.' },
      { look: 'Watch the hop (it moves by itself).', expect: 'A 1-second hop in place: crouch, jump, land, settle. It loops cleanly.' },
      { look: 'Look at the Low quality picture.', expect: 'The scene still reads at Low quality (45,983 triangles, under 60k).' },
    ] },
  { n: 5, id: 'tracka', title: 'Lesson page fixes (Track A)', track: 'HKICO', owner: 'Claude', head: `${NEW_HEAD} (A1-A6 + the gate fixes)`, url: 'http://127.0.0.1:5175/', ready: true,
    look: [
      { look: 'Fix round, first slider (PC 1366 English, fix-bug step: first round left, fix round right).', expect: 'The top is slimmer: the work starts at 119 px instead of 317 px. Check: the bar under the work is one row and the 4 blocks show in full.' },
      { look: 'Fix round, Blockly and Python sliders.', expect: 'The work now shows at 1366 (it was hidden below the bar before).' },
      { look: 'Fix round, phone pair.', expect: 'Nothing should stick out at the right. Relief found the page scrolls sideways here (to fix).' },
      { look: 'Drag the first slider (PC, after Check: older build left, new build right).', expect: `On the right the answer cards keep their full width (${AFTER['after-pc-en'].after.choice.w} px) and do not move down; on the left they shrink to ${fpc.after.choice.w} px.` },
      { look: 'Play the PC clips side by side (older, new).', expect: 'In the new clip the tray slides in over the stage side only; nothing on the left moves.' },
      { look: 'Phone pair (older, new).', expect: `Older: the page grows and the cards drop ${fph.after.choice.y - fph.before.choice.y} px. New: the cards stay put; the verdict is a sheet standing on the one bar at the bottom.` },
      { look: 'The task sheet and the bar (A4, A5).', expect: 'The task opens closed (one line, tap to open); Run / Check / Next sit in one bar under the work.' },
      { look: 'Buttons (A1).', expect: 'One solid main button; the rest outlined; tabs read as a clear switch.' },
      { look: 'Thai pair.', expect: 'The same as English: cards keep their width; Thai reads right, nothing cut.' },
      { look: 'Read “What Relief’s gate found”.', expect: 'Every lesson, both languages, five sizes. Items to fix are listed with numbers.' },
    ] },
  { n: 6, id: 'trackb', title: 'Task card + L1 pilot text (Track B)', track: 'HKICO', owner: 'Claude', head: NEW_HEAD, url: 'http://127.0.0.1:5175/', ready: true,
    look: [
      { look: 'Drag the slider (Thai PC 1366, fix-bug step: first round left, card right).', expect: 'The long task text is gone; a short card sits above the work: topic chip, “ดูตรงนี้” (Look here), one-line goal, Done when. The 4 blocks show in full.' },
      { look: 'The five step pictures, English beside Thai.', expect: 'Every step has its own card: Guess, Practise 1-3, Fix. The goal is one short line; button names are small chips; no student name inside the task.' },
      { look: 'The “Look here” pictures (button pressed).', expect: 'Pressing “Look here” rings the part of the page the task means (orange ring) and scrolls it into view; the ring goes away after 2 s.' },
      { look: 'Thai wording in the table.', expect: 'Plain, local Thai. Block names stay in English (“change x by”) because the blocks themselves are in English.' },
      { look: 'Tablet and phone pictures.', expect: 'The card should sit at the top of the step, and the fix-bug step should have one too. Relief found it low on the guess steps and missing on the fix step (to fix).' },
    ] },
];
const READY = STEPS.filter(s => s.ready).length;

// ---------- step bodies ----------
const SL = STEPS[0], SC0 = STEPS[1], S1 = STEPS[2], S2 = STEPS[3], S3 = STEPS[4], S4 = STEPS[5];
const head = (s, chips) => `<header class="step-head"><p class="kicker">Step ${s.n} · ${s.track} · ${esc(s.owner)}</p><h2 id="h-${s.id}">${esc(s.title)}</h2><div class="chips">${chips.map(([c, t]) => `<span class="chip ${c}">${esc(t)}</span>`).join('')}</div></header>`;
const gptPlan = (() => { // GPT's 16:55 + 16:59 art plan, in short
  return `<div class="plan-frag"><div class="tablewrap"><table>
<tr><th>Asset</th><th>What</th><th>Low triangles</th></tr>
<tr><td>Ground (<code>desert.glb</code>)</td><td>Flat map area (9.6 m x 7.2 m, 1 m = 50 Scratch units, 0,0 in the middle) + dunes and a far dune ring outside it</td><td>~7,000</td></tr>
<tr><td>Camp</td><td>1 ranger tent + 2-3 props reused from the waterhole</td><td>~1,500</td></tr>
<tr><td>CC0 rocks</td><td>The 3 Poly Haven boulders from step 2, 8-10 placements, outside the map</td><td>~900</td></tr>
<tr><td>Oasis (<code>oasis.glb</code>)</td><td>Separate and movable: the game puts it on the lesson’s goal. Flat pool (under 2 cm), wet bank, grass, 3 palms that grow in when found</td><td>~5,200</td></tr>
<tr><td>Trail (<code>trail.glb</code>)</td><td>1 footprint pair + 1 dust puff that the game repeats along Pong’s path</td><td>~50</td></tr>
<tr><td><b>Set total</b></td><td>Stage on Low ≈ 40.5k of 60k triangles, ≈ 12 of 60 draws (lighter than today’s 45,983)</td><td><b>~14,700</b></td></tr>
</table></div>
<ul><li>CC0 only: Poly Haven boulders and textures already recorded in <code>provenance.json</code>; palms, tent, oasis and footprints modelled in Blender. No CC BY, no Sketchfab, no Meshy.</li>
<li>Grid lines, numbers, the mirage shimmer and the dashed outline are drawn by the game, not baked into the art. Sand stays plain so the grid reads; positions are never rounded.</li>
<li>Blender time ≈ 14.5 h (about 2 working days). A real walk clip for Pong is +3 h (decision 2).</li>
<li>Waits for your go. Nothing is built.</li></ul></div>`;
})();
const claudeNote = `<div class="plan-frag"><div class="box"><b>How it plugs into today’s answer check (Claude, TEAM_CHAT 16:34 and 16:58; no code yet)</b><ul>
<li>The stage already knows the goal point and whether Pong stands exactly on it. The oasis is drawn at that goal, like today’s lantern and dock worlds.</li>
<li>Guess steps: a faint “oasis?” (mirage). Before Check on a code step: a faint dashed spot. Right: water and palms grow in. Wrong: Pong’s end spot shimmers and the dashed outline shows where the oasis should be.</li>
<li><b>No marking risk:</b> scenery never changes a Check; marking stays the program’s output.</li>
<li>Map size from today’s lessons: stage 480 x 360 Scratch units, grid every 50. Suggested: 1 grid cell = 1 m, so the play area is 9.6 m x 7.2 m and the grid 8 m x 6 m, kept flat and free of props.</li>
<li>The 3D desert loads lazily beside the 2D stage; the 2D stage stays for Lite, reduced motion and failed 3D.</li></ul></div></div>`;

const step1 = `<section class="step" id="step-desert" data-step="desert" aria-labelledby="h-desert">
${head(S1, [['c-ok', 'Ready to look at (plan + motion mock)'], ['c-warn', 'Not built: needs your go']])}
<p class="changed"><b>New since 16:17:</b> your Q1 answer turned the savanna “Ranger Grid” into a <b>desert walk to the oasis</b>. Pong walks Nana’s coordinate map on the sand, starting at camp; the oasis sits on the coordinate the task asks for. Reaching the right (x, y) = finding the water.</p>
<p class="result-text"><b>What this is:</b> a motion mock (a browser render of the approved Nana and Pong models with simple shapes for dunes, palms, tent and water), Claude’s note on the answer check and GPT’s art plan. Nothing is in the app yet.</p>
<div class="do-box"><h3 class="sub-h">1. Open it</h3><p class="small" style="margin-top:0">Nothing to open: the clips below are the mock, playing right on this page.</p></div>
${where(['<b>The grid on the sand:</b> numbers along the edges; camp at 0, the oasis label shows its x.', '<b>Pong’s stop point</b> against the oasis: too far (x 70) or right on it (x 50).', '<b>Nana’s line</b> at the end of each clip and the footprints behind Pong.'])}
<h3 class="sub-h">Watch: the three motion clips</h3>
<div class="clips">
${clip(C('desert-walk-pc.webm'), C('desert-walk-pc-end.png'), 'Clip 1 · PC · Pong goes too far', 'Pong walks past the oasis (x 50) and stops at x 70. Look at the footprints and Nana’s “Too far, Pong!”.')}
${clip(C('desert-found-pc.webm'), C('desert-found-pc-end.png'), 'Clip 2 · PC · right answer', 'Pong stops on x 50: the water fills and sparkles; Nana: “Water! Well done!”.')}
${clip(C('desert-walk-phone-th.webm'), C('desert-walk-phone-th-end.png'), 'Clip 3 · phone 390 · Thai', 'Thai labels แคมป์ and โอเอซิส x: 50; Nana’s “เลยไปแล้ว ป๋อง!”.', true)}
</div>
<h3 class="sub-h">Your note (part 1): “you step on to it a little” · oasis made clearer (20:59)</h3>
<p class="changed"><b>Fixed in the mock:</b> the oasis is now small. Its water is 5 units across and its grass 9 units, where the grass was 38 before. The palms stand behind the pond, on the side away from Pong. A <b>stake with a red flag</b> marks the exact goal x. When Pong stops in the wrong place, a <b>dashed gap line with its size (“20”)</b> runs from the stake to Pong, and a <b>red cross</b> marks his spot on dry sand. <b>The rule for C0:</b> the oasis is drawn smaller than half the smallest gap between a right and a wrong answer.</p>
${where(['<b>Under Pong’s feet at x 70:</b> before, the grass reached him. Now he stands on bare sand with the red cross.', '<b>The stake and the “20” label</b> between the oasis and Pong.', '<b>Bird’s-eye and phone:</b> the gap still reads at a glance.'])}
${swipe({ before: P('desert-walk-pc.png'), after: C('oasis2-walk-pc-end.png'), bl: 'Before: big oasis', al: 'After: small oasis + stake + gap', cap: 'The same wrong stop (Pong at x 70, oasis at x 50). Drag the line, or use the buttons.' })}
<div class="clips">${clip(C('oasis2-walk-anim-pc.webm'), C('oasis2-walk-anim-pc-end.png'), 'Clip 4 · PC · new oasis, too far', 'Pong walks past the stake and stops at x 70. The gap line, the “20” label and the red cross appear with Nana’s line.')}</div>
<div class="pair-grid" style="margin-top:12px">${shot(P('desert-bird-pc.png'), 'Before · bird’s-eye', [['k-old', 'BEFORE'], ['', 'PC']])}${shot(C('oasis2-walk-bird-pc-end.png'), 'After · bird’s-eye: the gap line runs from the stake to the red cross', [['k-plan', 'PLAN / MOCK'], ['', 'PC']])}${shot(P('desert-walk-phone-th.png'), 'Before · phone, Thai', [['k-old', 'BEFORE'], ['', 'Phone'], ['', 'TH']])}${shot(C('oasis2-walk-phone-th-end.png'), 'After · phone, Thai', [['k-plan', 'PLAN / MOCK'], ['', 'Phone'], ['', 'TH']])}${shot(C('oasis2-found-pc-end.png'), 'After · right answer (x 50): Pong stands on the small pond and the sparkles show “found”', [['k-plan', 'PLAN / MOCK'], ['', 'PC']])}</div>
<h3 class="sub-h">Compare: older plan and today’s app against the new desert</h3>
${swipe({ before: P('stage-ranger.png'), after: P('desert-walk-pc.png'), bl: 'Old plan: savanna', al: 'New plan: desert', cap: 'Same moment (Pong gave an answer). Left: the savanna “Ranger Grid” still from the 14:50 plan (M5). Right: the desert (D1). Drag the line, or use the buttons.' })}
<div class="pair-grid" style="margin-top:12px">${shot(join(REVIEW, '2026-10-28_owner-status/stage-pc-1440-fix.png'), 'Today’s app (older build): the flat 2D stage with Kiki', [['k-old', 'OLDER BUILD · today'], ['', 'PC'], ['', 'EN']])}${shot(P('desert-mirage-pc.png'), 'New plan, guess step: the oasis is a faded “oasis?” until a card is picked', [['k-plan', 'PLAN / MOCK'], ['', 'PC'], ['', 'EN']])}</div>
<h3 class="sub-h">2. Read: how it works</h3>
${claudeNote}
<h3 class="sub-h">GPT’s art plan (16:55, 16:59)</h3>
${gptPlan}
<h3 class="sub-h">3. Look for <span class="sub-note" data-tickcount="desert"></span></h3>
${checklist('desert', S1.look)}
${facts(['Clips recorded from the mock page at 1280x720 (PC) and 390x844 (phone, Thai).', 'Mock scene ≈ 77k triangles / 118 draws including outlines: above the Low budget; GPT’s real art merges the scenery (≈ 40.5k / 12 draws).', 'Scenery stays outside the answer area (|x| ≤ 150, |y| ≤ 120) except the oasis itself, which sits on the goal.'],
  ['Real art: none made yet.', 'Phone frame rate (measured at C0 on a real phone).', 'Pong walking: today the mock slides Pong with his hop (decision 2).'], 'What Relief made and measured')}
<div class="decision-box"><h3 class="sub-h">Last night’s decisions: answered</h3><p class="small" style="margin:0">You answered both at 20:31 (OWNER APPROVAL, commit <code>259cce50</code>): go for the desert on L1, and add Pong’s walk clip (you also passed the rocks and the hop). C0 is now in the app (step 2) and the walk clip is in step 4.</p></div>
${verdict(S1)}
${pics('All six desert stills (D1-D6) and the older savanna stills (M5-M7)', `<p class="small">Click any picture to see it big. <b>PLAN</b> = mock pictures; <b>OLDER</b> = the earlier plan, only for comparison.</p>
<div class="pair"><h4 class="pair-label">Desert (new)</h4><div class="pair-grid">${shot(P('desert-walk-pc.png'), 'D1 · fix step, too far (x 70)', [['k-plan', 'PLAN / MOCK'], ['', 'PC']])}${shot(P('desert-found-pc.png'), 'D2 · right answer (x 50)', [['k-plan', 'PLAN / MOCK'], ['', 'PC']])}${shot(P('desert-mirage-pc.png'), 'D3 · guess step, “oasis?”', [['k-plan', 'PLAN / MOCK'], ['', 'PC']])}${shot(P('desert-bird-pc.png'), 'D4 · bird’s-eye of D1', [['k-plan', 'PLAN / MOCK'], ['', 'PC']])}${shot(P('desert-walk-phone-th.png'), 'D5 · phone, Thai', [['k-plan', 'PLAN / MOCK'], ['', 'Phone'], ['', 'TH']])}${shot(P('desert-found-phone-en.png'), 'D6 · phone, English', [['k-plan', 'PLAN / MOCK'], ['', 'Phone'], ['', 'EN']])}</div></div>
<div class="pair"><h4 class="pair-label">Savanna (older plan)</h4><div class="pair-grid">${shot(P('stage-ranger.png'), 'M5 · savanna ranger view', [['k-old', 'OLDER PLAN']])}${shot(P('stage-bird.png'), 'M6 · savanna bird’s-eye', [['k-old', 'OLDER PLAN']])}${shot(P('stage-ranger-phone.png'), 'M7 · savanna phone, Thai', [['k-old', 'OLDER PLAN'], ['', 'Phone']])}</div></div>`)}
</section>`;

const step2 = `<section class="step" id="step-art" data-step="art" aria-labelledby="h-art">
${head(S2, [['c-ok', 'Ready to look at (pictures + motion)'], ['c-ok', 'Relief art check: PASS (licence, files, budget)'], ['c-muted', 'Not in the app yet']])}
<p class="changed"><b>New since 16:17:</b> GPT swapped the 6 Sketchfab rocks (CC BY, needed a credit) for 3 free <b>CC0</b> Poly Haven boulders (your Q4), and made Pong’s first real motion clip: a 1-second <b>hop</b>.</p>
<p class="result-text"><b>What Relief checked:</b> branch <code>gpt/safari-art</code> at <code>329e37d1</code>. Licence of each boulder is CC0 in <code>provenance.json</code>; file checksums match; triangle counts match the budget; Nana’s files are byte-identical to before. A design score comes with the in-app check (C0), because the art is not wired into a lesson yet.</p>
<div class="do-box"><h3 class="sub-h">1. Open it</h3><p class="small" style="margin-top:0">Nothing to open: these are GPT’s Blender renders, embedded below.</p></div>
${where(['<b>The rocks</b> on the cliff and the shore: shape, colour and how they sit on the ground.', '<b>Pong’s hop:</b> the crouch before the jump and the landing.'])}
<h3 class="sub-h">Compare: old rocks against the new CC0 rocks</h3>
${swipe({ before: A('hero-before.png'), after: A('hero-after.png'), bl: 'Before: CC BY rocks', al: 'After: CC0 rocks', cap: 'The same waterhole render. Only the rocks are different.' })}
<div class="pair-grid" style="margin-top:12px">${shot(A('rocks-cliff.png'), 'Close-up: cliff rocks (new CC0)', [['k-cur', 'NEW · 329e37d1']])}${shot(A('rocks-shore.png'), 'Close-up: shore rocks (new CC0)', [['k-cur', 'NEW · 329e37d1']])}</div>
<h3 class="sub-h">Motion: Pong’s hop</h3>
<div class="pair-grid"><figure class="shot"><div class="tags"><span class="tag k-mo">MOTION</span><span class="tag">1 s loop</span></div><span class="mk gif"><img data-img="${K(A('hop-motion.gif'))}" alt="Pong hop clip, playing" width="${DIM[K(A('hop-motion.gif'))][0]}" height="${DIM[K(A('hop-motion.gif'))][1]}"></span><figcaption>Pong’s hop, playing on a loop (25 frames, 24 fps, in place).</figcaption></figure>${shot(A('hop-sequence.jpg'), 'The hop frame by frame', [['k-cur', 'NEW']])}</div>
<h3 class="sub-h">Motion: Pong’s walk (your decision 2, new 20:56, merged 2c54e64a)</h3>
<p class="changed"><b>New tonight:</b> GPT made the real walk loop. It is 1 s long with two steps, shown here in place. In the app, C0 moves Pong forward at 17 Scratch units a second, so his standing foot stays planted and does not slide. Relief’s check: the file checksums match GPT’s post; Low Pong is still 5,053 triangles; Nana and the waterhole are unchanged; the foot check found 0 slip and the feet never dip below the ground. It is not in the app until Claude wires C0.</p>
<div class="pair-grid"><figure class="shot"><div class="tags"><span class="tag k-mo">MOTION</span><span class="tag">1 s loop</span></div><span class="mk gif"><img data-img="${K(A('walk-motion.gif'))}" alt="Pong walk clip, playing" width="${DIM[K(A('walk-motion.gif'))][0]}" height="${DIM[K(A('walk-motion.gif'))][1]}"></span><figcaption>Pong’s walk, playing on a loop (25 frames, 24 fps, in place). Look at the arm swing, the body bob and the tail.</figcaption></figure>${shot(A('walk-sequence.jpg'), 'The walk frame by frame: foot plants at frames 1 and 13, passing at 7 and 19', [['k-cur', 'NEW · 31701721']])}</div>
<div class="pair-grid" style="margin-top:12px">${shot(A('cast-low.png'), 'Low quality tier: the whole cast on the new set', [['k-cur', 'NEW'], ['', 'Low tier']])}</div>
<h3 class="sub-h">2. Facts</h3>
<div class="plan-frag"><div class="tablewrap"><table><tr><th>Item</th><th>Before</th><th>After</th></tr>
<tr><td>Rocks</td><td>6 Sketchfab rocks, CC BY (credit needed)</td><td>3 Poly Haven boulders (Namaqualand 03, 04, 05), CC0, 78-88 triangles each</td></tr>
<tr><td>Waterhole set, Full / Low</td><td>36,574 / about the same</td><td>36,676 (+102) / 20,171</td></tr>
<tr><td>Whole stage on Low</td><td>-</td><td>45,983 triangles (limit 60,000)</td></tr>
<tr><td>Pong</td><td>3 clips, no travel move</td><td>4 clips (+ hop, 1 s); 9,188 Full / 5,053 Low triangles</td></tr>
<tr><td>Nana</td><td colspan="2">Unchanged (same files, byte for byte)</td></tr></table></div></div>
<h3 class="sub-h">3. Look for <span class="sub-note" data-tickcount="art"></span></h3>
${checklist('art', S2.look)}
${facts(['Licence, checksums and triangle counts (see the table).', 'The art lives only on GPT’s branch; nothing is merged into the app.'], ['How it looks inside a lesson (C0, after your desert go).', 'Design score vs the approved 19 Oct look (given at C0).'], 'What Relief checked')}
${verdict(S2)}
</section>`;

const bRing = ringOf(fpc.before.choice, `Cards ${fpc.before.choice.w} px wide`), aRing = ringOf(fpc.after.choice, `Cards ${fpc.after.choice.w} px wide (−${shrinkPct}%)`);
const apc = AFTER['after-pc-en'], ath = AFTER['after-pc-th'], aph = AFTER['after-phone-en'];
const dropOld = fph.after.choice.y - fph.before.choice.y, dropNew = aph.after.choice.y - aph.before.choice.y;
const gateChip = GATE ? [GATE.verdict === 'PASS' ? 'c-ok' : 'c-warn', `Relief gate: ${GATE.verdict}`] : ['c-warn', 'Relief gate: sweep running (every lesson, EN/TH, 5 sizes)'];
const gateBoxOf = (G, build) => G ? `<div class="plan-frag">${G.ran ? `<p class="small" style="margin-top:0">${G.ran}</p>` : ''}<div class="tablewrap"><table><tr><th>Check</th><th>Result</th></tr>${G.rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table></div>
${G.items.length ? `<ul>${G.items.map(i => `<li>${i}</li>`).join('')}</ul>` : ''}
${(G.pics || []).map(g => `<figure class="shot"><div class="tags"><span class="tag k-cur">BUILD · ${build}</span><span class="tag">${esc(g.tag)}</span></div>${marked(K(C(g.file)), g.rings || GSHOT[g.file.replace(/\.png$/, '')] || [])}<figcaption>${g.cap}</figcaption></figure>`).join('\n')}</div>` : '<p class="small">The sweep over every lesson is still running. This box fills in when it ends; the pictures and numbers above are already measured on the build.</p>';
const gateBox = gateBoxOf(GATE, OLD_HEAD);
const abChip = AB ? [AB.verdict === 'PASS' ? 'c-ok' : 'c-warn', `Re-gate on ${NEW_HEAD}: ${AB.verdict}`] : ['c-warn', `Re-gate on ${NEW_HEAD}: sweep running`];

// ---------- the fix round: first Track A build (pre) against the fix build (post) ----------
const box = (o, label) => o && o.w ? { x: o.x, y: o.y, w: o.w, h: o.h ?? (o.b - o.y), label } : null;
const postRings = f => [
  f.work?.w && f.showsPx != null ? { x: f.work.x, y: f.work.y, w: f.work.w, h: Math.max(8, Math.min(f.work.b, f.bar ? f.bar.y : 1e9) - f.work.y), label: `${f.showsPx} px of the work shows` } : null,
  box(f.bar, `Bar ${f.bar?.h} px`),
].filter(Boolean);
const yesNo = v => v ? 'yes' : 'no';
const fixRows = PAIRS.map(([k, t]) => { const a = PRE[k], b = POST[k]; const d = (x, y, unit = ' px') => `${x}${unit} → <b>${y}${unit}</b>`;
  return `<tr><td>${t}</td><td>${d(a.topPx, b.topPx)}</td><td>${d(a.showsPx, b.showsPx)}</td><td>${d(a.bar?.h, b.bar?.h)}</td><td>${yesNo(a.taskCard)} → <b>${yesNo(b.taskCard)}</b></td><td>${d(a.sideways, b.sideways)}</td></tr>`; }).join('');
const fixPair = ([k, t]) => { const a = PRE[k], b = POST[k];
  return swipe({ before: C(`pre-${k}.png`), after: C(`post-${k}.png`), bl: `First round ${OLD_HEAD}`, al: `Fix round ${NEW_HEAD}`, aRings: postRings(b),
    cap: `${t}. Work starts at ${a.topPx} → ${b.topPx} px; ${a.showsPx} → ${b.showsPx} px of the work shows above the bar; bar ${a.bar?.h} → ${b.bar?.h} px tall${b.sideways ? `; <b>the page now scrolls ${b.sideways} px sideways</b>` : ''}.` }); };
const fixRound = !PAIRS.length ? '' : `<div class="fixround">
<h3 class="sub-h">Tonight’s fix round: ${OLD_HEAD} → ${NEW_HEAD}</h3>
<p class="changed"><b>New since the 19:00 gate:</b> Claude fixed the gate’s items and added the Track B task card; Relief merged both into preview1029 (<code>${NEW_HEAD}</code>). The pictures below are the same screens on the first Track A build (left) and the fix build (right), same student, same sizes.</p>
${where([`<b>The top of the page</b>: one slim row now; the work starts much higher (Scratch L1 1366: ${PRE['scratch-l1-1366-en'].topPx} → ${POST['scratch-l1-1366-en'].topPx} px).`, `<b>The orange ring on the work</b> (right side): how much of the blocks or cards shows above the bar.`, `<b>The bar under the work</b>: English 1366 is ${POST['scratch-l1-1366-en'].bar.h} px (two rows, to fix); Thai is ${POST['scratch-l1-1366-th'].bar.h} px (one row).`, `<b>The phone</b>: the right edge. The page scrolls ${POST['scratch-l1-390-en'].sideways} px sideways (to fix).`])}
${PAIRS.map(fixPair).join('\n<div style="height:14px"></div>\n')}
<h3 class="sub-h">Numbers, first round against fix round</h3>
<div class="plan-frag"><div class="tablewrap"><table><tr><th>Screen</th><th>Work starts at</th><th>Work showing above the bar</th><th>Bar height</th><th>Task card</th><th>Sideways scroll</th></tr>${fixRows}</table></div></div>
<h3 class="sub-h">What Relief’s re-gate found (${NEW_HEAD})</h3>
${gateBoxOf(AB, NEW_HEAD)}
<h3 class="sub-h">The first round (${OLD_HEAD}) against the older build</h3>
<p class="small">Below is the 19:00 deck part: the first Track A build against the older build <code>bf0a8ec1</code>. It still holds; the fix round above starts from it.</p></div>`;
const step3 = `<section class="step" id="step-tracka" data-step="tracka" aria-labelledby="h-tracka">
${head(S3, [['c-ok', `Built: A1-A6 + gate fixes (${NEW_HEAD})`], abChip, ['c-muted', `First gate ${OLD_HEAD}: ${GATE ? GATE.verdict : 'running'}`], ['c-muted', 'Live on 127.0.0.1:5175']])}
<p class="changed"><b>Track A at 17:56:</b> Claude finished all six parts and Relief merged them into preview1029 (<code>621730e9</code>). A1 buttons read as buttons; A2 the tray floats and the page never shrinks; A3 both sides fit the screen; A4 one action bar; A5 the task sheet starts closed; A6 tablet and phone.</p>
<div class="do-box"><h3 class="sub-h">1. Open it (optional)</h3><p class="small" style="margin-top:0">Everything below plays on this page. To try it yourself: open the build (it runs ${NEW_HEAD}), sign in as the Student, HKICO Scratch L1 “x and y on the stage”, step 1, “Answer again”, pick a card, Check.</p>
<a class="btn-open" href="http://127.0.0.1:5175/" target="_blank" rel="noopener">${SVG.open}<span>Open 127.0.0.1:5175 (${NEW_HEAD})</span></a>
<div class="accts">${ACCTS}</div></div>
${fixRound}
<p class="result-text"><b>What is here:</b> the same moment recorded on the <b>older build</b> (<code>bf0a8ec1</code>) and on the <b>first Track A build</b> (<code>621730e9</code>, “new build” below): HKICO Scratch L1 step 1, pick a card, press Check. Same student, same sizes, measured both times.</p>
${where([`<b>The answer cards on the left</b> after Check: older build ${fpc.before.choice.w} → ${fpc.after.choice.w} px; new build ${apc.before.choice.w} → ${apc.after.choice.w} px (no change).`, `<b>The tray</b>: new build, it floats over the stage side only (right column).`, `<b>The phone</b>: older build the cards drop ${dropOld} px; new build ${dropNew} px.`, '<b>The top of the work side</b>: the task now starts as one closed line, so the cards sit higher.'])}
<h3 class="sub-h">Compare: PC 1440, right after Check</h3>
${swipe({ before: C('before-pc-en-end.png'), after: C('after-pc-en-end.png'), bl: 'Older build', al: 'New build', bRings: [aRing], aRings: [ringOf(apc.after.choice, `Cards ${apc.after.choice.w} px, unchanged`)], cap: `PC 1440x900, English, after Check. Orange ring = the answer cards. Older build: ${fpc.after.choice.w} px (squeezed by the tray). New build: ${apc.after.choice.w} px, the same as before Check.` })}
<h3 class="sub-h">Watch: the same flow, older and new</h3>
<div class="clips">
${clip(C('before-pc-en.webm'), C('before-pc-en-start.png'), 'Older build · PC · English', 'At Check (orange pointer) the cards on the left get narrow and drop as the tray opens.')}
${clip(C('after-pc-en.webm'), C('after-pc-en-start.png'), 'New build · PC · English', 'At Check the tray slides in on the stage side; the cards on the left do not move.')}
${clip(C('before-pc-th.webm'), C('before-pc-th-start.png'), 'Older build · PC · Thai', `Thai: ${fth.before.choice.w} → ${fth.after.choice.w} px.`)}
${clip(C('after-pc-th.webm'), C('after-pc-th-start.png'), 'New build · PC · Thai', `Thai: ${ath.before.choice.w} → ${ath.after.choice.w} px, no change.`)}
${clip(C('before-phone-en.webm'), C('before-phone-en-start.png'), 'Older build · phone 390', `The page grows and the cards drop ${dropOld} px.`, true)}
${clip(C('after-phone-en.webm'), C('after-phone-en-start.png'), 'New build · phone 390', 'The verdict is a sheet standing on the bottom bar; the cards stay where they were.', true)}
</div>
<h3 class="sub-h">Compare: Thai PC, and the phone</h3>
${swipe({ before: C('before-pc-th-end.png'), after: C('after-pc-th-end.png'), bl: 'Older build', al: 'New build', bRings: [ringOf(fth.after.choice, `Cards ${fth.after.choice.w} px`)], aRings: [ringOf(ath.after.choice, `Cards ${ath.after.choice.w} px`)], cap: 'PC 1440x900, Thai, after Check.' })}
<div class="pair-grid" style="margin-top:12px"><figure class="shot"><div class="tags"><span class="tag k-old">OLDER BUILD · bf0a8ec1</span><span class="tag">Phone</span></div>${marked(K(C('before-phone-en-end.png')), [ringOf(fph.after.choice, `${dropOld} px lower`)])}<figcaption>Older build, phone, after Check.</figcaption></figure><figure class="shot"><div class="tags"><span class="tag k-cur">NEW BUILD · 621730e9</span><span class="tag">Phone</span></div>${marked(K(C('after-phone-en-end.png')), [ringOf(aph.after.choice, dropNew ? `${dropNew} px lower` : 'Did not move')])}<figcaption>New build, phone, after Check: the sheet stands on the bar.</figcaption></figure></div>
<h3 class="sub-h">2. Numbers, older against new</h3>
<div class="plan-frag"><div class="tablewrap"><table><tr><th>Measured (HKICO Scratch L1 step 1)</th><th>Older build bf0a8ec1</th><th>New build 621730e9</th></tr>
<tr><td>PC 1440, English: card width before → after Check</td><td>${fpc.before.choice.w} → ${fpc.after.choice.w} px (−${shrinkPct}%)</td><td><b>${apc.before.choice.w} → ${apc.after.choice.w} px</b></td></tr>
<tr><td>PC 1440, Thai: card width</td><td>${fth.before.choice.w} → ${fth.after.choice.w} px</td><td><b>${ath.before.choice.w} → ${ath.after.choice.w} px</b></td></tr>
<tr><td>PC 1440: cards move down at Check</td><td>${fpc.after.choice.y - fpc.before.choice.y} px</td><td><b>${apc.after.choice.y - apc.before.choice.y} px</b></td></tr>
<tr><td>PC 1440: top of the cards before Check</td><td>${fpc.before.choice.y} px</td><td><b>${apc.before.choice.y} px</b> (task sheet starts closed)</td></tr>
<tr><td>Phone 390: cards move down at Check</td><td>${dropOld} px</td><td><b>${dropNew} px</b></td></tr>
<tr><td>Page width (no sideways scroll)</td><td>${fpc.after.scrollW} / ${fph.after.scrollW} px</td><td>${apc.after.scrollW} / ${aph.after.scrollW} px</td></tr></table></div></div>
<h3 class="sub-h">What Relief’s first gate found (${OLD_HEAD}, 18:33-19:00)</h3>
${gateBox}
${pics('Plan beside the new build (M1-M3 from the 14:50 plan)', `<p class="small"><b>PLAN</b> = the approved mock. <b>NEW</b> = the new build, same moment.</p>
<div class="pair"><h4 class="pair-label">PC 1440, guess step with the tray open</h4><div class="pair-grid">${shot(C('after-pc-en-end.png'), 'New build: the tray floats over the stage side', [['k-cur', 'NEW · 621730e9'], ['', 'PC']])}${shot(P('mock-tray-pc1440-en.png'), 'M1 · plan: the tray floats over the stage only', [['k-plan', 'PLAN / MOCK'], ['', 'PC']])}</div></div>
<div class="pair"><h4 class="pair-label">Phone 390</h4><div class="pair-grid">${shot(C('after-phone-en-end.png'), 'New build, phone', [['k-cur', 'NEW · 621730e9'], ['', 'Phone']])}${shot(P('mock-tray-ph390-en.png'), 'M3 · plan: the tray is a sheet above the fixed action bar', [['k-plan', 'PLAN / MOCK'], ['', 'Phone'], ['', 'EN']])}</div></div>
<div class="pair"><h4 class="pair-label">Older build (for the record)</h4><div class="pair-grid">${shot(join(REVIEW, '2026-10-30_1229_preview1029-hkico-verdict/desktop/51-step1-wrong-en.png'), 'T1 · older: the tray pushes the page narrower', [['k-old', 'OLDER BUILD'], ['', 'PC']])}${shot(join(REVIEW, '2026-10-28_owner-status/stage-pc-1440-fix.png'), 'T2 · older: the task tab covers the blocks', [['k-old', 'OLDER BUILD'], ['', 'PC']])}</div></div>`, false)}
<h3 class="sub-h">3. Look for <span class="sub-note" data-tickcount="tracka"></span></h3>
${checklist('tracka', S3.look)}
${facts([`Fix round: ${PAIRS.length} screens on ${OLD_HEAD} and ${NEW_HEAD}, same student (fix-shots.mjs); the full re-gate sweep over every lesson, EN/TH, 5 sizes.`, `Older build bf0a8ec1 and first build 621730e9, same student, same lesson step, PC 1440x900 EN + TH and phone 390x844 EN (owner-clips.mjs).`, `First build: cards ${apc.before.choice.w} → ${apc.after.choice.w} px (EN), ${ath.before.choice.w} → ${ath.after.choice.w} px (TH); phone ${dropNew} px drop.`],
  AB ? AB.notyet : GATE ? GATE.notyet : ['The full sweep (every lesson, EN/TH, 5 sizes) is still running.'])}
${verdict(S3)}
</section>`;

const cardSec = planSections.find(s => s.id === 'card');
// Track B: the card per step from probe-b-l1 (boxes in the picture's own px), Look here from probe-look.
const bf = (lc, size, at) => BL1.find(f => f.lc === lc && f.size === size && f.at === at);
const sizeOf = w => ({ 1920: '1920x1080', 1366: '1366x768', 834: '834x1112', 390: '390x844' })[w];
const cardRing = (f, label) => f?.card ? [{ x: f.card.x, y: f.card.y, w: f.card.w, h: f.card.b - f.card.y, label }] : [];
const bShot = (lc, w, at, cap, tag, label = 'Task card') => {
  const p = C(`b-l1-${lc}-${w}-${at}.png`); if (!IMGS.has(resolve(p))) return '';
  const f = bf(lc, sizeOf(w), at);
  return `<figure class="shot"><div class="tags"><span class="tag k-cur">NEW · ${NEW_HEAD}</span><span class="tag">${esc(tag)}</span><span class="tag">${lc.toUpperCase()}</span></div>${marked(K(p), cardRing(f, f?.card ? `${label} at y ${f.card.y}` : ''))}<figcaption>${cap}${f && !f.card ? ' <b>No task card on this screen.</b>' : ''}${f?.sideways ? ` <b>Page scrolls ${f.sideways} px sideways.</b>` : ''}</figcaption></figure>`;
};
const STEPNAMES = ['Guess (predict)', 'Practise 1', 'Practise 2', 'Practise 3', 'Fix the bug'];
const goalOf = f => f?.card ? esc(f.card.parts[0] || '') : '<i>no card</i>';
const cardRows = STEPNAMES.map((n, i) => { const e = bf('en', '1366x768', 'dot' + i), t = bf('th', '1366x768', 'dot' + i);
  const chip = f => esc(f?.card ? f.card.text.split(' Look here')[0].split(' ดูตรงนี้')[0] : '-');
  return `<tr><td>${i + 1}. ${n}</td><td>${chip(e)}<br><span lang="th">${chip(t)}</span></td><td>${goalOf(e)}<br><span lang="th">${goalOf(t)}</span></td><td>${bf('en', '834x1112', 'dot' + i)?.card ? 'y ' + bf('en', '834x1112', 'dot' + i).card.y + ' of 1112' : '<b>no card</b>'}</td><td>${bf('en', '390x844', 'dot' + i)?.card ? 'y ' + bf('en', '390x844', 'dot' + i).card.y + ' of 844' : '<b>no card</b>'}</td></tr>`; }).join('');
const lookShots = BLOOK.filter(f => f.held && IMGS.has(resolve(C(`b-l1-${f.lc}-${f.W}-look${f.dot}.png`)))).map(f => {
  const p = C(`b-l1-${f.lc}-${f.W}-look${f.dot}.png`), h = f.held;
  return `<figure class="shot"><div class="tags"><span class="tag k-cur">NEW · ${NEW_HEAD}</span><span class="tag">${f.W === 390 ? 'Phone' : f.W === 834 ? 'Tablet' : 'PC'} ${f.W}</span><span class="tag">${f.lc.toUpperCase()}</span><span class="tag k-mo">BUTTON PRESSED</span></div>${marked(K(p), h.inView ? [{ x: h.x, y: h.y, w: h.w, h: h.h, label: 'Ringed by Look here' }] : [])}<figcaption>Step ${f.dot + 1} (${STEPNAMES[f.dot] || 'last open step'}): pressed “${esc(f.label)}”. Ring on <code>${esc(h.el)}</code>${h.inView ? '' : ' <b>(off screen)</b>'}; ${f.after2s ? '<b>still on after 2 s</b>' : 'gone after 2 s'}.</figcaption></figure>`; });
const lookNone = BLOOK.filter(f => !f.held).map(f => `${f.lc.toUpperCase()} ${f.W} step ${f.dot + 1}: ${esc(f.look || 'pressed, nothing ringed')}`);
const preTh = POST?.['scratch-l1-1366-th'] && PRE?.['scratch-l1-1366-th'];
const step4 = `<section class="step" id="step-trackb" data-step="trackb" aria-labelledby="h-trackb">
${head(S4, [['c-ok', `Built: the card on HKICO Scratch L1 (${NEW_HEAD})`], abChip, ['c-muted', 'Plan approved (your Q6)'], ['c-muted', 'Live on 127.0.0.1:5175']])}
<p class="changed"><b>New tonight:</b> the long task text on HKICO Scratch L1 is now a short <b>task card</b> on every step that is open for the student: topic chip, “Look here” button, one-line goal, 1-3 steps with button names as chips, Done when, Why folded. English and Thai. No student name inside the task text (your Q6). After the first Run or Check the card folds to the goal and Done when.</p>
<div class="do-box"><h3 class="sub-h">1. Open it (optional)</h3><p class="small" style="margin-top:0">Everything below is on this page. To try it: sign in as the Student, open HKICO Scratch L1 “x and y on the stage”, click the step dots at the top (1 to 5), and press “Look here” on each card.</p>
<a class="btn-open" href="http://127.0.0.1:5175/" target="_blank" rel="noopener">${SVG.open}<span>Open 127.0.0.1:5175 (${NEW_HEAD})</span></a>
<div class="accts">${ACCTS}</div></div>
${where(['<b>The card above the work</b> (orange ring): the chip at its top left, then “Look here”, then the goal in bold.', '<b>The goal line</b>: one short sentence, English and Thai.', '<b>Button names</b> inside the steps show as small chips (Run, Check).', '<b>The “Look here” pictures</b>: the orange ring shows what the button points at.', '<b>Tablet and phone</b>: where the card sits, and the fix-bug step (no card there yet).'])}
<h3 class="sub-h">Compare: before the card and with the card (Thai, PC 1366, fix-bug step)</h3>
${preTh ? swipe({ before: C('pre-scratch-l1-1366-th.png'), after: C('post-scratch-l1-1366-th.png'), bl: `First round ${OLD_HEAD}`, al: `With the card ${NEW_HEAD}`, aRings: cardRing(bf('th', '1366x768', 'current'), 'Task card'),
  cap: `Thai, PC 1366x768, HKICO Scratch L1 fix-bug step. Left: the long task text, ${PRE['scratch-l1-1366-th'].showsPx} px of the blocks show. Right: the card (orange ring); ${POST['scratch-l1-1366-th'].showsPx} px of the blocks show, all of them.` }) : ''}
<div class="pair-grid" style="margin-top:12px">${shot(join(REVIEW, '2026-10-28_owner-status/stage-pc-1440-fix.png'), 'Older build (28 Oct): about 110 words in the Task tab, over the blocks', [['k-old', 'OLDER BUILD'], ['', 'PC']])}${shot(P('mock-fix-pc1440-en.png'), 'Plan (M2): about 30 words on the card; Look here rings the bubble', [['k-plan', 'PLAN / MOCK'], ['', 'PC']])}${bShot('en', 1366, 'current', 'New: the card on the fix-bug step, English', 'PC 1366')}</div>
<h3 class="sub-h">2. Every open step, English beside Thai (PC 1366)</h3>
${STEPNAMES.map((n, i) => `<div class="pair"><h4 class="pair-label">Step ${i + 1} · ${n}</h4><div class="pair-grid">${bShot('en', 1366, 'dot' + i, `Step ${i + 1}, English`, 'PC 1366')}${bShot('th', 1366, 'dot' + i, `Step ${i + 1}, Thai`, 'PC 1366')}</div></div>`).join('\n')}
<h3 class="sub-h">The card on each step (measured)</h3>
<div class="plan-frag"><div class="tablewrap"><table><tr><th>Step</th><th>Chip (EN / TH)</th><th>Goal (EN / TH)</th><th>Tablet 834: card top</th><th>Phone 390: card top</th></tr>${cardRows}</table></div>
<p class="small">Phone bar starts at y 699 of 844, so a card at y 724 begins under the bar; the student has to scroll to read it.</p></div>
<h3 class="sub-h">“Look here”, pressed</h3>
${lookShots.length ? `<div class="pair-grid">${lookShots.join('')}</div>` : '<p class="small">Relief’s press check is still running; this fills in when it ends.</p>'}
${lookNone.length ? `<p class="small"><b>Nothing to press:</b> ${lookNone.join('; ')}.</p>` : ''}
<h3 class="sub-h">Tablet and phone</h3>
<div class="pair-grid">${bShot('en', 834, 'current', 'Tablet 834, fix-bug step: no card; the older goal text shows', 'Tablet 834')}${bShot('en', 390, 'dot0', 'Phone 390, guess step: the card starts under the bar', 'Phone 390')}${bShot('en', 390, 'current', 'Phone 390, fix-bug step: no card', 'Phone 390')}${bShot('th', 390, 'dot1', 'Phone 390, Thai, practise step', 'Phone 390')}</div>
<div class="pair-grid" style="margin-top:12px">${shot(P('mock-fix-ph390-en.png'), 'Plan: phone fix-bug step with its card', [['k-plan', 'PLAN / MOCK'], ['', 'Phone']])}${shot(P('mock-guess-tab834-en.png'), 'Plan: tablet guess step, card at the top', [['k-plan', 'PLAN / MOCK'], ['', 'Tablet']])}</div>
${pics('The card rules and the EN/TH examples (plan section 6)', `<div class="plan-frag">${cardSec.body.replace(/ id="plan-[^"]+"/g, '')}</div>`, false)}
<h3 class="sub-h">3. Look for <span class="sub-note" data-tickcount="trackb"></span></h3>
${checklist('trackb', S4.look)}
${facts([`HKICO Scratch L1, Student demo.qa.all, EN and TH at 1920, 1366, 834 and 390 (probe-b-l1: ${BL1.length} screens).`, 'The card is on all 5 open steps on PC, English and Thai; chip, Look here, goal and Done when are there on each.', 'At rest nothing is ringed, and no ring sits on the blocks (the 18:46 blocker is fixed).', 'Block names stay in English in the Thai card, the same as the blocks.'],
  ['Steps after the fix-bug step: this student has 5 open steps, so Relief could not reach the rest yet.', 'The other lessons: the card is on L1 only (the pilot), as planned.', ...(AB?.notyetB || [])], 'What Relief measured')}
${verdict(S4)}
</section>`;

// ---------- step 1: the four lesson-page layouts ----------
const VH = { 1920: 1080, 1366: 768, 1024: 768, 834: 1112, 390: 844 };
const lname = l => LESSONS.find(x => x[0] === l)[1];
const vRings = (r, W, H) => [['task', 'Task card'], ['work', 'Work'], ['next', 'Next']]
  .map(([k, lab]) => r?.[k] ? { x: r[k].x, y: r[k].y, w: r[k].w, h: r[k].h, label: k === 'task' ? `${lab} ${r[k].h} px` : lab } : null)
  .filter(b => b && b.w > 0 && b.h > 0 && b.y < H && b.y + b.h > 0 && b.x < W && b.x + b.w > 0);
const PARTS = { task: 'task card', work: 'work', action: 'Check / Run', next: 'Next' };
const vOut = f => Object.keys(PARTS).map(k => !f.regions?.[k] ? (k === 'next' || k === 'task' ? `no ${PARTS[k]} found` : '') : f.inView?.[k] ? '' : `${PARTS[k]} out of view (y ${f.regions[k].y})`).filter(Boolean);
const vCap = f => !f.regions ? 'Not measured.' : [f.fitsOneView ? '<b>Task, work and Check in one view</b>' : 'Not all in one view', ...vOut(f).map(x => `<b>${x}</b>`),
  `page ${f.pageScreens} screens tall`, f.sideways ? `<b>scrolls ${f.sideways} px sideways</b>` : '', f.under13 ? `${f.under13} texts under 13 px` : 'no text under 13 px'].filter(Boolean).join(' · ');
const vFig = (v, l, w, lc) => {
  const p = vpic(v, l, w, lc); if (!IMGS.has(resolve(p))) return '';
  const k = K(p), [W, H] = DIM[k], f = v.f[`${l}-${w}-${lc}`] || {};
  return `<figure class="shot"><div class="tags"><span class="tag ${v.tag}">${esc(v.label)}</span><span class="tag">${w}×${VH[w]}</span><span class="tag">${lc.toUpperCase()}</span></div>${marked(k, vRings(f.regions, W, H))}<figcaption>${vCap(f)} <button type="button" class="btn-copy" data-zoom="${k}" data-cap="${esc(`${v.label} · ${lname(l)} · ${w}×${VH[w]} · ${lc.toUpperCase()}`)}">${SVG.zoom}<span>Enlarge</span></button></figcaption></figure>`;
};
const vRow = (l, w, lc) => `<div class="pair"><h4 class="pair-label">${lname(l)} · ${w}×${VH[w]} · ${lc === 'en' ? 'English' : 'Thai'}</h4><div class="pair-grid">${VAR.map(v => vFig(v, l, w, lc)).join('')}</div></div>`;
const vSwipe = (bi, ai, l = 'scratch-l1', w = 1920, lc = 'en') => { const b = VAR[bi], a = VAR[ai], fb = b.f[`${l}-${w}-${lc}`] || {}, fa = a.f[`${l}-${w}-${lc}`] || {};
  if (!IMGS.has(resolve(vpic(b, l, w, lc))) || !IMGS.has(resolve(vpic(a, l, w, lc)))) return '';
  return swipe({ before: vpic(b, l, w, lc), after: vpic(a, l, w, lc), bl: b.label, al: a.label, bRings: vRings(fb.regions, w, VH[w]), aRings: vRings(fa.regions, w, VH[w]),
    cap: `${lname(l)}, ${w}×${VH[w]}, ${lc === 'en' ? 'English' : 'Thai'}, the first open step. Left: ${vCap(fb)}. Right: ${vCap(fa)}.` }); };
const statRows = [['Task, work and Check fit one view', s => `${s.fit} of ${s.n}`], ['Next in view', s => `${s.next} of ${s.n}`], ['Task card in view', s => `${s.task} of ${s.n}`], ['Work in view', s => `${s.work} of ${s.n}`],
  ['Check / Run in view', s => `${s.action} of ${s.n}`], ['Page fits one screen', s => `${s.page} of ${s.n}`], ['Tallest page', s => `${s.screens} screens`], ['Most sideways scroll', s => s.side ? `${s.side} px` : 'none'],
  ['Smallest text', s => `${Math.round(s.font * 10) / 10} px`], ['Texts under 13 px (all views)', s => s.under], ['Mouse travel between the main parts (average)', s => `${s.travel} px`], ['Tallest task card', s => s.card ? `${s.card} px` : '-'], ['Exactly one solid button', s => `${s.solid} of ${s.n}`]];
const statTable = `<div class="plan-frag"><div class="tablewrap"><table><tr><th>Measured over ${VS[0].n} views each</th>${VAR.map(v => `<th>${esc(v.label)}</th>`).join('')}</tr>${statRows.map(([t, fn]) => `<tr><td>${t}</td>${VS.map(s => `<td>${fn(s)}</td>`).join('')}</tr>`).join('')}</table></div>
<p class="small">The views: HKICO Scratch L1, Blockly L1 and Python 4 L2, each at 1920×1080, 1366×768, 1024×768, 834×1112 and 390×844, English and Thai. The first open step of each lesson, student demo.qa.c06. REVISE and REWORK are measured on <code>${VAR[2].p === 'rev4' ? '6d947390' : '9c6cf462'}</code>.</p></div>`;
const ck = b => b ? '✓' : '✗';
const matrix = `<div class="plan-frag"><div class="tablewrap"><table><tr><th>View</th>${VAR.map(v => `<th>${esc(v.label)}</th>`).join('')}</tr>${LESSONS.flatMap(([l]) => VSIZES.flatMap(w => ['en', 'th'].map(lc =>
  `<tr><td>${lname(l)} · ${w} · ${lc.toUpperCase()}</td>${VAR.map(v => { const f = v.f[`${l}-${w}-${lc}`]; return `<td>${f ? `${ck(f.fitsOneView)} one view · Next ${ck(f.inView?.next)} · ${f.pageScreens} screens${f.sideways ? ` · <b>${f.sideways} px sideways</b>` : ''}` : '-'}</td>`; }).join('')}</tr>`))).join('')}</table></div></div>`;
const layCap = k => { const f = LAY[k]; if (!f?.before?.choice || !f?.after?.choice) return '';
  const b = f.before, a = f.after, dy = a.choice.y - b.choice.y, ny = o => !o ? 'not on screen' : o.y < 0 ? `<b>off the top (y ${o.y})</b>` : `y ${o.y}`;
  return `Before → after Check: answer cards y ${b.choice.y} → ${a.choice.y} (${dy ? `<b>moved ${dy > 0 ? '+' : ''}${dy} px</b>` : 'no move'}); Next ${ny(b.next)} → ${ny(a.next)}; page scroll ${b.scrollY} → ${a.scrollY}${a.tray ? `; the tray opens ${a.tray.w}×${a.tray.h} px at x ${a.tray.x}` : ''}.`; };
const layClips = (lab, name) => LAYS.filter(([s]) => existsSync(C(`lay-${lab}-${s}.webm`)) && IMGS.has(resolve(C(`lay-${lab}-${s}-start.png`))))
  .map(([s, t, ph]) => clip(C(`lay-${lab}-${s}.webm`), C(`lay-${lab}-${s}-start.png`), `${name} · ${t}`, layCap(`lay-${lab}-${s}`) || 'Answer again, pick a card, Check.', ph)).join('\n');
const xShot = (f, cap, tags) => IMGS.has(resolve(C(f + '.png'))) ? shot(C(f + '.png'), cap, tags) : '';
const REV3 = json('var-rev3-facts.json') || {};
const cardTh = (F, w) => F[`scratch-l1-${w}-th`]?.cardH;
const stepL = `<section class="step" id="step-layouts" data-step="layouts" aria-labelledby="h-layouts">
${head(SL, [['c-ok', 'Built: REVISE + REWORK on preview1029'], ['c-ok', 'Relief gate: PASS (should-fix 1-4, 6 merged)'], ['c-warn', 'Needs your pick (decision 1)'], ['c-muted', 'Live on 127.0.0.1:5175']])}
<p class="changed"><b>New since 20:42:</b> you asked for two layouts, the task card on every step, everything in one view, little movement and no hunting for buttons. Claude built <b>REVISE</b> (the default) and <b>REWORK</b>; Relief gated both and merged six rounds of fixes. You pick one; the old and the current builds are here to compare.</p>
<div class="do-box"><h3 class="sub-h">1. Open it (optional)</h3><p class="small" style="margin-top:0">Everything below is on this page. To try it yourself: sign in as the Student and open any lesson. It opens in REVISE; add <code>?layout=rework</code> to the lesson address for REWORK (<code>?layout=revise</code> goes back).</p>
<a class="btn-open" href="http://127.0.0.1:5175/login" target="_blank" rel="noopener">${SVG.open}<span>Open 127.0.0.1:5175 (6d947390)</span></a>
<div class="accts">${ACCTS}</div></div>
${where(['<b>The orange rings</b>: the task card, the work and Next. A part that is off screen gets no ring; the caption says where it is.', '<b>Next</b>: is it in view without scrolling, and is it in the same place on every lesson?', '<b>The task card</b>: on every step, and how tall it is.', '<b>The clips</b>: does anything on the left move when the tray opens?'])}
<h3 class="sub-h">Compare: PC 1920 English, the four layouts side by side</h3>
${LESSONS.map(([l]) => vRow(l, 1920, 'en')).join('\n')}
<h3 class="sub-h">Slide: old build against each new layout (HKICO Scratch L1, 1920)</h3>
${vSwipe(0, 2)}
<div style="height:14px"></div>
${vSwipe(0, 3)}
<h3 class="sub-h">Watch: Answer again, pick, Check</h3>
${where(['<b>The answer cards</b> on the left: on PC they should not move when the tray opens; on the phone they do (REVISE 130 px, REWORK 39 px).', '<b>Next</b> at the top: it should stay where it is.', '<b>REWORK 1366 Thai</b>: before should-fix 6 the band left the view and the cards jumped 160 px (the last clip).'])}
<div class="clips">
${layClips('lrev', 'REVISE')}
${layClips('lrew', 'REWORK')}
${existsSync(C('lay-sf6pre-1366-th.webm')) && IMGS.has(resolve(C('lay-sf6pre-1366-th-start.png'))) ? clip(C('lay-sf6pre-1366-th.webm'), C('lay-sf6pre-1366-th-start.png'), 'REWORK before should-fix 6 · PC 1366 · TH', 'After Answer again the band and Next are off the top (y −92) and the cards sit 160 px higher; after a right Check they jump back. Fixed in <code>d9258861</code>.') : ''}
</div>
<h3 class="sub-h">2. Numbers, the four layouts</h3>
${statTable}
${pics('Every view, layout by layout (30 per layout)', matrix, false)}
${pics('PC 1920 Thai', LESSONS.map(([l]) => vRow(l, 1920, 'th')).join('\n'), false)}
${[1366, 1024, 834, 390].map(w => pics(`${w === 834 ? 'Tablet' : w === 390 ? 'Phone' : 'PC'} ${w}×${VH[w]}, English and Thai`, LESSONS.flatMap(([l]) => ['en', 'th'].map(lc => vRow(l, w, lc))).join('\n'), false)).join('\n')}
<h3 class="sub-h">What Relief’s gate found</h3>
<div class="plan-frag"><div class="tablewrap"><table><tr><th>Layout</th><th>Plan match (design score vs your 20:42 brief)</th><th>Gaps still open</th></tr>
<tr><td>Old bf0a8ec1</td><td>4 of 4 for what it was built for</td><td>Nothing fits one view; the page runs about 2 screens; the tray squeezes the cards.</td></tr>
<tr><td>Current 552fed58</td><td>3 of 4</td><td>Next is out of view on most screens; the phone scrolls sideways (up to ${VS[1].side} px).</td></tr>
<tr><td><b>REVISE</b></td><td>5 of 6</td><td>The Scratch task card is tall at 1920 (Thai ${cardTh(REV3, 1920) ?? '-'} px before should-fix 4${cardTh(VAR[2].f, 1920) && VAR[2].p !== 'rev3' ? `, ${cardTh(VAR[2].f, 1920)} px now` : ''}; the brief asks 160-200). The Scratch Check sits at the foot of the work. Next moves left or right with the lesson kind. On tablet and phone the card is over budget and Next’s top is at 179-316 px. Blocks are 359 px tall at 1920 (480 asked). The work is not all in view on ${REV.n - REV.fit} of ${REV.n} views, including Python 4 L2 at 1366 and 1024. A few texts under 13 px.</td></tr>
<tr><td><b>REWORK</b></td><td>4 of 4</td><td>Phone Next is 89-91 px wide (110 asked). At 1024 Next’s top is at 150 px (140 asked). Blockly 1920 leaves a 402 px empty column. At 1920 the work and the stage end 553 px apart. Pages up to ${REW.screens} screens tall (should-fix 5).</td></tr></table></div>
<h3>Should-fix rounds tonight</h3><ul>
<li><b>1, 2</b> (REVISE): the tray foot and the 13 px floor for the step index. Fixed <code>2b8ae908</code>.</li>
<li><b>3</b> (REWORK): one hint place; the band stays 140 px. Fixed <code>e0d483da</code>. Nit: the step row blips to 150 px once on a “look” verdict.</li>
<li><b>4</b> (REVISE, Thai): “Done when” squeezed into a 36-41 px column, which made the Scratch card 453-468 px tall. Fixed <code>a94e526c</code>: Done when gets its own row; no cut text at TH/EN 1920 and 1366.</li>
<li><b>5</b> (REWORK): page height. Python 4 L2 is 1.3 screens at 1366 and 1.8-1.9 on a phone; the Run output pushes the controls down 93 px. <b>Open</b>, for your pick.</li>
<li><b>6</b> (REWORK): “Answer again” scrolled the player 160 px and hid the band. Fixed <code>d9258861</code>: band 56-128 and cards 519 at every point (EN and TH 1366).</li></ul>
<p class="small">Nit: in REVISE at 1366, the open tray card on Python 4 L2 is only 110 px tall (no row leaves more room).</p></div>
${pics('Details Relief checked live (tray Next lesson, the locked Next, should-fix 4 before and after)', `<div class="pair-grid">
${xShot('cutpre-revise-1920-th', 'REVISE TH 1920, Scratch Fix step, before should-fix 4: “Done when” squeezed into a narrow column', [['k-old', 'BEFORE · 9c6cf462'], ['', 'TH']])}${xShot('cut-revise-1920-th', 'REVISE TH 1920, after should-fix 4: Done when on its own row', [['k-cur', 'AFTER · 6d947390'], ['', 'TH']])}
${xShot('cutpre-revise-1366-th', 'REVISE TH 1366, before should-fix 4', [['k-old', 'BEFORE · 9c6cf462'], ['', 'TH']])}${xShot('cut-revise-1366-th', 'REVISE TH 1366, after should-fix 4', [['k-cur', 'AFTER · 6d947390'], ['', 'TH']])}
${xShot('traylesson-py-revise-1366-en', 'REVISE 1366, Python 4 L2 after the last step: the tray’s Next lesson opens L3', [['k-cur', 'REVISE'], ['', 'PC 1366']])}${xShot('traylesson-py-revise-390-en', 'REVISE phone: the tray’s Next lesson', [['k-cur', 'REVISE'], ['', 'Phone']])}${xShot('traylesson-py-rework-1920-en', 'REWORK 1920: the tray’s Next lesson', [['k-cur', 'REWORK'], ['', 'PC 1920']])}
${['base', 'revise', 'rework'].flatMap(k => [1920, 1366].map(w => xShot(`traynext-${k}-${w}`, `${k === 'base' ? 'Current build' : k.toUpperCase()} ${w}: Next in the tray`, [[k === 'base' ? '' : 'k-cur', k === 'base' ? 'CURRENT' : k.toUpperCase()], ['', 'PC ' + w]]))).join('')}
${xShot('lock-rework-1366-en-rest', 'REWORK 1366, Python bar: Next is in view and locked at rest', [['k-cur', 'REWORK'], ['', 'EN']])}${xShot('lock-rework-1366-en-right', 'REWORK 1366: Next turns solid after a right Check', [['k-cur', 'REWORK'], ['', 'EN']])}${xShot('lock-rework-1920-th-rest', 'REWORK 1920 Thai: locked at rest', [['k-cur', 'REWORK'], ['', 'TH']])}${xShot('lock-rework-1920-th-right', 'REWORK 1920 Thai: solid after a right Check', [['k-cur', 'REWORK'], ['', 'TH']])}
${xShot('jump-rework-1366', 'REWORK 1366, Python 4 L2 after a right Check: the band stays 140 px (should-fix 3)', [['k-cur', 'REWORK'], ['', 'PC 1366']])}${xShot('pyfinish-fix-run', 'Python Fix-the-bug step after Run (default layout)', [['k-cur', 'REVISE'], ['', 'PC']])}${xShot('pyfinish-write-run', 'Python write step after Run (default layout)', [['k-cur', 'REVISE'], ['', 'PC']])}
</div>`, false)}
<h3 class="sub-h">3. Look for <span class="sub-note" data-tickcount="layouts"></span></h3>
${checklist('layouts', SL.look)}
${facts([`var-shots.mjs: ${VS.map((s, i) => `${VAR[i].label} ${s.n} views`).join(', ')}; boxes measured in the same px as each picture.`, 'lay-clips.mjs: Answer again, pick, Check at 1920 EN, 1366 TH and 390 EN, card and Next boxes before and after.', 'Full checks on the merge head: typecheck, build, lesson chunks, 444 test files.', 'Tray Next lesson works live on REVISE 1366 and 390, and REWORK 1920.'],
  ['Blockly L1 tray Next lesson: unit tests only.', 'The L4 challenge layout: read in the source only.', 'Real phones and tablets (desktop browser at phone size).'], 'What Relief measured')}
${decisionBox(DECISIONS[0], 1)}
${verdict(SL)}
</section>`;

// ---------- step 2: C0 in the app ----------
const c0Shot = (f, cap, tags) => IMGS.has(resolve(C0D(f + '.png'))) ? shot(C0D(f + '.png'), cap, tags) : '';
const c0Fix = (f, cap) => IMGS.has(resolve(C0G(f + '.png'))) ? shot(C0G(f + '.png'), cap, [['k-cur', 'C0 GATE']]) : '';
const C0NAMES = { '01-guess': 'Guess step', '02-code': 'Code step, before Check', '03-top': 'Bird’s-eye', '04-wrong': 'Wrong stop', '06-2d': '2D stage (fallback)' };
const c0Size = w => w === 390 ? 'Phone 390' : w === 834 ? 'Tablet 834' : 'PC ' + w;
const c0Row = (lc, w) => `<div class="pair"><h4 class="pair-label">${c0Size(w)} · ${lc === 'en' ? 'English' : 'Thai'}</h4><div class="pair-grid">${Object.entries(C0NAMES).map(([s, n]) => c0Shot(`${lc}-${s}-${w}`, n, [['k-cur', 'APP · C0'], ['', c0Size(w)], ['', lc.toUpperCase()]])).join('')}</div></div>`;
const c0Swipe = (before, after, bl, al, cap) => IMGS.has(resolve(before)) && IMGS.has(resolve(after)) ? swipe({ before, after, bl, al, cap }) : '';
const stepC0 = `<section class="step" id="step-c0" data-step="c0" aria-labelledby="h-c0">
${head(SC0, [['c-ok', 'Built: C0 on HKICO Scratch L1 (fabd28fb)'], ['c-ok', 'Relief C0 gate: PASS'], ['c-ok', 'GPT art 7fbaf5a0: PASS'], ['c-muted', '4 small design points (decisions 2-5)']])}
<p class="changed"><b>New since 20:31:</b> your “go” on the desert is in the app. On HKICO Scratch L1 Pong walks the sand grid from camp (with GPT’s walk clip) and stops where the student’s code sends him. Right x = the oasis fills; wrong x = a red cross on dry sand, the gap line with its number, and Nana’s “Too far, Pong!”. The flat 2D stage stays for Lite, reduced motion and when 3D cannot start. Marking is unchanged.</p>
<div class="do-box"><h3 class="sub-h">1. Open it (optional)</h3><p class="small" style="margin-top:0">Sign in as the Student, open HKICO Scratch L1 “x and y on the stage” and go to the code step. Change the number in “change x by”, then press Check.</p>
<a class="btn-open" href="http://127.0.0.1:5175/login" target="_blank" rel="noopener">${SVG.open}<span>Open 127.0.0.1:5175</span></a></div>
${where(['<b>The oasis and its stake</b> with the red flag: the exact goal x.', '<b>Pong’s stop</b>: on the pond (right) or on dry sand with a red cross (wrong).', '<b>The gap line</b> and its number between the stake and Pong.', '<b>Thai and the phone</b>: labels and the stage opening from its small preview.'])}
<h3 class="sub-h">Compare: your approved mock against the app (PC)</h3>
${c0Swipe(C('oasis2-walk-pc-end.png'), C0D('en-04-wrong-1920.png'), 'Mock (approved 20:59)', 'App · C0', 'A wrong stop. Left: the mock. Right: the app at 1920×1080, English.')}
<div style="height:14px"></div>
${c0Swipe(C('oasis2-found-pc-end.png'), C0D('en-05-found-1920.png'), 'Mock (approved 20:59)', 'App · C0', 'The right answer: Pong on the pond, the water found.')}
<div style="height:14px"></div>
${c0Swipe(C('oasis2-walk-bird-pc-end.png'), C0D('en-03-top-1920.png'), 'Mock bird’s-eye', 'App bird’s-eye', 'Bird’s-eye view.')}
<h3 class="sub-h">Compare: the flat 2D stage against 3D</h3>
${c0Swipe(C0D('en-06-2d-1920.png'), C0D('en-02-code-1920.png'), '2D stage (fallback)', '3D desert', 'The same code step at 1920 English. The 2D stage is what Lite, reduced motion and a failed 3D start show.')}
${C0CLIPS.length ? `<h3 class="sub-h">Watch: Pong walks</h3><div class="clips">${C0CLIPS.map(([n, t]) => clip(C(n + '.webm'), C(n + '-start.png'), t, n.includes('wrong') ? 'Pong walks past the stake; the red cross, the gap line and Nana’s “Too far, Pong!” appear.' : 'Pong walks from x 100 to x 50 and stops on the pond; the oasis shows as a mirage while he walks and fills when he arrives. The wrong stop is in the pictures below (no clip: every QA student has passed this step, and a passed step has no Check).')).join('\n')}</div>` : ''}
<h3 class="sub-h">The app at each size</h3>
${c0Row('en', 1920)}
${pics('Thai at 1920 (headless Chromium fell back to the 2D stage here; see “Not checked yet”)', c0Row('th', 1920), false)}
${[1366, 834, 390].map(w => pics(`${c0Size(w)}, English and Thai`, c0Row('en', w) + c0Row('th', w), false)).join('\n')}
${pics('Reduced motion, frame time, memory, and the gate re-checks', `<div class="pair-grid">${['en-07-reduced-1366', 'en-07-reduced-390', 'th-07-reduced-1366', 'th-07-reduced-390'].map(f => c0Shot(f, 'Reduced motion: Pong does not walk; he is placed at his end spot', [['k-cur', 'APP · C0'], ['', f.split('-').pop()], ['', f.slice(0, 2).toUpperCase()]])).join('')}${c0Shot('en-08-frames-1366', 'Frame time while walking (1366)', [['k-cur', 'APP · C0']])}${c0Shot('en-08-frames-390', 'Frame time while walking (390)', [['k-cur', 'APP · C0']])}${c0Shot('en-09-memory-1366', 'Memory after the walk (1366)', [['k-cur', 'APP · C0']])}</div>
<div class="pair-grid" style="margin-top:12px">${c0Fix('fix2-reload-check-1366-en', 'Reload, then a right Check: found')}${c0Fix('fix2-wrong-check-1366-en', 'A wrong Check (change x by −30): “Too far, Pong!”')}${c0Fix('fix2-run-then-check-1366-en', 'Run, then Check: OK')}${c0Fix('fix2-check-1920-th', 'Thai 1920 Check (2D fallback in headless)')}${c0Fix('fix2-c05-run', 'Another student (demo.qa.c05): Run')}${c0Fix('regate-found-1920-en', 'Re-gate: found, 1920 English')}${c0Fix('regate-found-1366-en', 'Re-gate: found, 1366 English')}${c0Fix('regate-found-1366-th', 'Re-gate: found, 1366 Thai')}${c0Fix('regate-run-1920-en', 'Re-gate: Run, 1920')}${c0Fix('regate-wrong-1366-en', 'Re-gate: wrong, 1366')}</div>`, false)}
<h3 class="sub-h">2. Facts</h3>
<div class="plan-frag"><div class="tablewrap"><table><tr><th>Item</th><th>Measured</th></tr>
<tr><td>Answer check</td><td>Unchanged: a reload then a right Check finds the water; a wrong Check (−30) says “Too far, Pong!”; Run then Check works.</td></tr>
<tr><td>Frame time while walking</td><td>95% of frames under 5.7 ms (headless, software WebGL)</td></tr>
<tr><td>Memory</td><td>+4.65 MB after the walk</td></tr>
<tr><td>GPT art <code>7fbaf5a0</code></td><td>Whole stage on Low 40,770 triangles (limit 60,000). Oasis 4,302 triangles / 2 draws; Low oasis 3,130 / 2. Palms 0.27 m clear of the wrong-stop spots.</td></tr></table></div></div>
<h3 class="sub-h">3. Look for <span class="sub-note" data-tickcount="c0"></span></h3>
${checklist('c0', SC0.look)}
${facts(['The C0 gate: EN and TH at 1920, 1366, 834 and 390; reduced motion; frame time; memory; a wrong and a right Check after a reload.', 'GPT’s art check: licence, triangles and draws, palms clear of the wrong stops.'],
  ['Real graphics cards and real phones: Relief’s browser draws 3D in software. At 1920 Thai it fell back to the 2D stage, which is the planned fallback; on a normal browser it should show 3D.', 'The other lessons: C0 is on L1 only, as planned.'], 'What Relief measured')}
${DECISIONS.slice(1).map((d, i) => decisionBox(d, i + 2)).join('\n')}
${verdict(SC0)}
</section>`;

// ---------- the plan, section by section (fold-outs) ----------
let planHtml = planSections.map(s => `<details class="more plan-sec" id="plan-${s.id}"><summary>${esc(s.title)}</summary><div class="plan-frag">${s.body}</div></details>`).join('\n');
planHtml = planHtml.replace(/<figure([^>]*)><img loading="lazy" src="([^"]+)" alt=""><figcaption>([\s\S]*?)<\/figcaption><\/figure>/g, (m, attrs, src, cap) => {
  const key = K(join(PLAN, src));
  return `<figure${attrs}>${zoomBtn(key, strip(cap))}<figcaption>${cap}</figcaption></figure>`;
});
const step4Fixed = step4.replace(/<figure([^>]*)><img loading="lazy" src="([^"]+)" alt=""><figcaption>([\s\S]*?)<\/figcaption><\/figure>/g, (m, attrs, src, cap) => `<figure${attrs}>${zoomBtn(K(join(PLAN, src)), strip(cap))}<figcaption>${cap}</figcaption></figure>`);

// ---------- page ----------
const CFG = { checkedAt: new Date().toISOString(), deck: 'review/' + DECK, page: 'index.html (single self-contained page; pictures and clips embedded; no local file links)', snapshot: SNAP,
  status: 'owner-one-page-inspection', approvals: 'None recorded on this page. Owner verdicts here are local drafts; approval counts only when the Owner says it in chat.',
  ownerOrder: ['HKICO', 'fastx POSN', 'POSN', 'Luau', 'robotics'], accounts: { password: 'LocalDemo!2026', synthetic: true },
  steps: STEPS, decisions: DECISIONS.map(({ why, ...d }) => d) };

const CSS0 = OS.match(/<style>([\s\S]*?)<\/style>/)[1];
const CSS1 = `
.k-old{background:var(--warn-bg);color:var(--warn)}.k-mo{background:#f08c00;color:#111}
.new-list{margin:0;padding-left:22px}.new-list li{margin:6px 0}
.where{border-left:5px solid #f08c00;background:var(--warn-bg);color:var(--ink);padding:10px 16px;border-radius:10px;margin:14px 0}
.where-h{margin:0 0 4px;font-weight:800;color:var(--warn);text-transform:uppercase;letter-spacing:.05em;font-size:14px}
.where ol{margin:0;padding-left:22px}.where li{margin:4px 0}
.clips{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:16px;margin:8px 0}
.clip{margin:0;min-width:0}.clip video{display:block;width:100%;height:auto;border-radius:10px;border:1px solid var(--line);background:#111}
.clip.phone video{max-height:520px;width:auto;max-width:100%;margin:0 auto}
.clip figcaption{font-size:15px;margin-top:6px}.clip figcaption b{display:block}
.where-mini{display:block;color:var(--mute);margin-top:2px}.where-mini b{display:inline;color:#b35f00}
.mk{position:relative;display:block;line-height:0}.mk img{display:block;width:100%;height:auto;background:#fff}
.mk.gif img{max-height:360px;width:auto;max-width:100%;margin:0 auto;border-radius:10px}
.ring{position:absolute;border:3px solid #f08c00;border-radius:10px;box-shadow:0 0 0 3px rgba(240,140,0,.3);pointer-events:none}
.ring b{position:absolute;left:-3px;bottom:100%;margin-bottom:4px;background:#f08c00;color:#111;font:700 13px/1.25 system-ui,"Noto Sans Thai",sans-serif;padding:3px 8px;border-radius:6px;white-space:nowrap}
.ring.below b{bottom:auto;top:100%;margin:4px 0 0}.ring.right b{left:auto;right:-3px}
@media (prefers-reduced-motion:no-preference){.ring{animation:ringpulse 1.8s ease-in-out infinite}}
@keyframes ringpulse{50%{box-shadow:0 0 0 9px rgba(240,140,0,.12)}}
.swipe-fig{margin:8px 0 0}
.swipe{position:relative;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--thumb);--p:50%;touch-action:pan-y;user-select:none}
.swipe:focus-within{outline:3px solid var(--accent);outline-offset:2px}
.sw-b{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--p)) 0 0)}
.sw-line{position:absolute;top:0;bottom:0;left:var(--p);width:3px;margin-left:-1.5px;background:#f08c00;pointer-events:none}
.sw-knob{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:40px;height:40px;border-radius:50%;background:#f08c00;color:#111;display:grid;place-items:center;font-weight:800;font-size:18px;box-shadow:0 2px 8px rgba(0,0,0,.35)}
.sw-lab{position:absolute;top:8px;padding:4px 10px;border-radius:6px;font:700 14px/1.2 system-ui,"Noto Sans Thai",sans-serif;background:rgba(17,17,17,.78);color:#fff;pointer-events:none}
.sw-lab.l{left:8px}.sw-lab.r{right:8px}
.swipe input[type=range]{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize}
.sw-btns,.sw-zoom{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}
.swipe-fig figcaption{font-size:15px;color:var(--mute)}
.accts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:10px}
.plain-look li{margin:6px 0}
.plan-frag{--card:var(--panel);--muted:var(--mute);--soft:var(--panel2);--brand:var(--accent);--oksoft:var(--ok-bg);--warnsoft:var(--warn-bg)}
.plan-frag h3{font-size:17px;margin:20px 0 8px}
.plan-frag .tablewrap{overflow-x:auto;background:var(--panel);border:1px solid var(--line);border-radius:12px;margin:10px 0}
.plan-frag th{background:var(--panel2);font-size:14px}.plan-frag th,.plan-frag td{text-align:left;vertical-align:top;padding:8px 12px;border-bottom:1px solid var(--line)}
.plan-frag tr:last-child td{border-bottom:0}
.plan-frag .pair{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:12px 0 18px;border:0;padding:0}
.plan-frag figure{margin:0;background:var(--panel);border:1px solid var(--line);border-radius:12px;overflow:hidden;min-width:0}
.plan-frag figure .zoom{border:0;border-radius:0}
.plan-frag figcaption{padding:8px 12px 10px;font-size:15px;color:var(--mute)}.plan-frag figcaption b{color:var(--ink)}
.plan-frag .tagnum{display:inline-block;min-width:34px;padding:1px 7px;margin-right:6px;border-radius:7px;background:var(--ink);color:var(--bg);font-weight:800;font-size:13px;text-align:center}
.plan-frag .today .tagnum{background:var(--warn);color:var(--bg)}.plan-frag .after .tagnum{background:var(--ok);color:var(--bg)}
.plan-frag .gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:12px}
.plan-frag .gallery.phone{grid-template-columns:repeat(auto-fill,minmax(min(100%,170px),1fr))}
.plan-frag .box{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px 18px;margin:12px 0}
.plan-frag .box.ok{border-color:var(--ok);background:var(--ok-bg)}.plan-frag .box.warn{border-color:var(--warn);background:var(--warn-bg)}
.plan-frag .cardex{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.plan-frag .q{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--accent);border-radius:12px;padding:12px 16px;margin:10px 0}
.plan-frag .q b.n{color:var(--accent)}.plan-frag .rec{color:var(--ok);font-weight:800}.plan-frag .muted{color:var(--mute)}
.plan-frag .pill{display:inline-block;padding:1px 9px;border-radius:99px;font-size:13px;font-weight:800;background:var(--panel2);color:var(--accent)}
.plan-frag code{font-size:14px}
details.plan-sec{margin:10px 0}
@media (max-width:760px){.plan-frag .pair,.plan-frag .cardex{grid-template-columns:1fr}.plan-frag th,.plan-frag td{padding:8px;font-size:14px}}
`;

let CLIENT = OS.slice(OS.indexOf('<script>(function client()'), OS.lastIndexOf('</script>') + 9);
const swaps = [["const K = 'relief-owner-status-2026-10-28';", "const K = 'relief-owner-review-2026-10-31';"],
  ["'Page: review/2026-10-28_owner-status/index.html'", "'Page: review/" + DECK + "/index.html'"],
  ["m.textContent = v ? 'Your step 1 verdict: ' + v + ' (draft).' : 'No verdict yet.';", "m.textContent = v ? 'Your step ' + ((CFG.steps.find(s => s.id === m.dataset.decisionMirror) || {}).n) + ' verdict: ' + v + ' (draft).' : 'No verdict yet.';"]];
for (const [a, b] of swaps) { if (!CLIENT.includes(a)) throw new Error('client script changed, missing: ' + a); CLIENT = CLIENT.replace(a, b); }

const EXTRA = `<script>(function motion() {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  let IMG = {}, VID = {};
  try { IMG = JSON.parse(document.getElementById('img-data').textContent); } catch (e) { IMG = {}; }
  try { VID = JSON.parse(document.getElementById('vid-data').textContent); } catch (e) { VID = {}; }
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Clips: decoded from this page the first time they come into view; they play while on screen.
  function load(v) {
    if (v.src || !VID[v.dataset.vid]) return;
    const bin = atob(VID[v.dataset.vid]), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    v.src = URL.createObjectURL(new Blob([u], { type: 'video/webm' }));
  }
  $$('video[data-vid]').forEach(v => { if (IMG[v.dataset.poster]) v.poster = IMG[v.dataset.poster]; v.addEventListener('play', () => load(v), { once: true }); });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target;
      if (e.isIntersecting) { load(v); if (!still) v.play().catch(() => {}); } else if (!v.paused) v.pause();
    }), { threshold: 0.5 });
    $$('video[data-vid]').forEach(v => io.observe(v));
  } else $$('video[data-vid]').forEach(load);
  // Before/after swipe: drag, arrow keys (the slider), quick buttons, and one wipe the first time it is seen.
  $$('[data-swipe]').forEach(sw => {
    const r = sw.querySelector('input'), fig = sw.closest('figure');
    const set = p => { sw.style.setProperty('--p', p + '%'); r.value = p; };
    r.addEventListener('input', () => set(+r.value));
    let anim = 0;
    function play() {
      cancelAnimationFrame(anim);
      if (still) { set(0); return; }
      const t0 = performance.now(), D = 2400;
      // 50 -> all before -> 50 -> all after -> 50
      const step = t => { const k = Math.min(1, (t - t0) / D); set(Math.round(50 + 50 * Math.sin(k * 2 * Math.PI))); if (k < 1) anim = requestAnimationFrame(step); else set(50); };
      anim = requestAnimationFrame(step);
    }
    $$('[data-sw]', fig).forEach(b => b.addEventListener('click', () => { if (b.dataset.sw === 'play') play(); else { cancelAnimationFrame(anim); set(+b.dataset.sw); } }));
    if ('IntersectionObserver' in window && !still) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); play(); } }), { threshold: 0.6 });
      io.observe(sw);
    }
  });
  // Links into the plan fold-outs open them first.
  function openTo(id) { const t = document.getElementById(id); if (!t) return; if (t.tagName === 'DETAILS') t.open = true; let d = t.parentElement && t.parentElement.closest('details'); while (d) { d.open = true; d = d.parentElement && d.parentElement.closest('details'); } }
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) openTo(a.getAttribute('href').slice(1)); });
  if (location.hash) openTo(location.hash.slice(1));
})();</script>`;

const railItem = s => `<li><a href="#step-${s.id}" data-nav="${s.id}"${s.ready ? '' : ' class="nr"'}><span class="rn">${s.n}</span><span class="rt">${esc(s.title.replace(/ \(.*\)$/, ''))}<small data-navstate="${s.id}">${s.ready ? 'Not checked yet' : 'Not ready yet'}</small></span><span class="rs" aria-hidden="true">${SVG.check}</span></a></li>`;
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Owner Review 31 Oct</title>
<meta name="description" content="One-page guided review for the 31 Oct morning: the four lesson-page layouts to pick from, C0 desert walk in the app, and last night's steps.">
<script>try{var t=localStorage.getItem('relief-owner-status-theme');if(t==='dark'||t==='light')document.documentElement.setAttribute('data-theme',t);}catch(e){}</script>
<style>${CSS0}${CSS1}</style></head><body>
<a class="skip" href="#main">Skip to the review</a>
<header class="topbar"><div class="topbar-in"><p class="brand"><span class="b-long">Algorithmics Thailand · </span><span class="b-short">Owner review, 31 Oct morning</span></p>
<button type="button" class="btn-theme" id="theme" aria-label="Dark theme" aria-pressed="false"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg><span class="theme-text">Dark theme: <span class="theme-state">Off</span></span></button></div></header>
<div class="shell">
<nav class="rail" id="rail" aria-label="Review steps"><div class="rail-top"><p class="rail-progress" id="rail-progress">0 of ${READY} ready steps checked</p>
<button type="button" class="rail-toggle" id="rail-toggle" aria-expanded="false" aria-controls="rail-list"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>Steps</span></button></div>
<div class="rail-list" id="rail-list"><ol><li><a href="#how"><span class="rn">·</span><span class="rt">How to review</span></a></li><li><a href="#new"><span class="rn">·</span><span class="rt">New since last night</span></a></li><li><a href="#decisions"><span class="rn">·</span><span class="rt">Your decisions</span></a></li></ol>
<p class="rail-group" id="rg-ready">Ready now</p><ol aria-labelledby="rg-ready">${STEPS.filter(s => s.ready).map(railItem).join('')}</ol>
${READY < STEPS.length ? `<p class="rail-group" id="rg-nr">Not ready yet</p><ol aria-labelledby="rg-nr">${STEPS.filter(s => !s.ready).map(railItem).join('')}</ol>` : ''}
<ol><li><a href="#send"><span class="rn">·</span><span class="rt">Send your feedback</span></a></li><li><a href="#plan-all"><span class="rn">·</span><span class="rt">The whole plan</span></a></li><li><a href="#evidence"><span class="rn">·</span><span class="rt">Evidence</span></a></li></ol></div></nav>
<main id="main"><noscript><p class="noscript">Pictures, clips and saving need JavaScript. Please open this page in a normal browser window.</p></noscript>
<h1>What to look at this morning</h1>
<p class="lede">Two new things since last night: the four lesson-page layouts side by side for your pick (step 1), and the C0 desert walk now in the app (step 2). Everything is on this one page: clips, before/after sliders, orange rings, numbers and a place for your notes. Steps 3-6 are last night’s, kept for the record.</p>
<p class="meta">Relief snapshot: ${esc(SNAP)}. Everything here is merged and gated on preview1029 <code>6d947390</code>. Every view starts at PC 1920×1080, then 1366, 1024, tablet 834 and phone 390, in English and Thai. All steps are HKICO, your first priority.</p>
<section class="card how" id="how" aria-labelledby="how-h"><h2 id="how-h">How to review</h2>
<div class="start-row"><a class="btn-ghost" href="#step-layouts">Start: step 1, the four layouts</a></div>
<p class="start-acct">Nothing needs a sign-in: the clips and pictures play on this page. Accounts for the live app are in step 1.</p>
<ol class="how-steps"><li><span class="hn">1</span><span><b>Watch and drag</b>Clips play by themselves when they are on screen (press to pause). Drag the orange line on a slider to compare before and after.</span></li>
<li><span class="hn">2</span><span><b>Follow “Where to look”</b>Each step has an orange box that says exactly where the change is; rings mark it on the pictures.</span></li>
<li><span class="hn">3</span><span><b>Tick and tell</b>Tick what you saw, pick a verdict, answer the decisions. At the end press “Copy my feedback”.</span></li></ol>
<div class="progress"><div class="progress-row"><span id="progress-text">0 of ${READY} ready steps checked</span><span class="sub-note">${READY < STEPS.length ? `${STEPS.length - READY} more steps are not ready yet` : 'All steps are ready to look at'}</span></div>
<div class="meter" id="progress-meter" role="progressbar" aria-label="Ready steps checked" aria-valuemin="0" aria-valuemax="${READY}" aria-valuenow="0"><div id="progress-bar"></div></div></div>
<div class="draft-note"><p><b>Your notes are not sent anywhere</b> until you copy them and paste them to Relief. Ticks and verdicts are drafts, not approvals.</p><p id="storage-status" role="status">Checking whether this browser can keep your notes...</p></div></section>
<section class="card" id="new" aria-labelledby="new-h"><h2 id="new-h">New since last night</h2><ul class="new-list">
<li><b>Four lesson-page layouts</b> (your 20:42 ask): old <code>bf0a8ec1</code>, current <code>552fed58</code>, <b>REVISE</b> and <b>REWORK</b>, on 3 lessons × 5 sizes × 2 languages, with rings, numbers and clips. Your pick is decision 1. <a href="#step-layouts">Step 1</a></li>
<li><b>Six fix rounds</b> on the two layouts, all gated and merged: the tray foot and the 13 px floor (1, 2), one hint place in REWORK (3), Thai “Done when” on its own row (4), REWORK “Answer again” no longer hides the band (6). Should-fix 5 (REWORK page height) is open. <a href="#step-layouts">Step 1</a></li>
<li><b>C0 desert walk in the app</b> (your 20:31 go): HKICO Scratch L1, Pong walks to where the code sends him; right = the oasis, wrong = the red cross and the gap line. Gate PASS; GPT’s art PASS. Four small design points to keep or change. <a href="#step-c0">Step 2</a></li>
<li><b>Last night’s steps</b> (the desert plan, the early art, Track A, Track B) are below as steps 3-6, unchanged.</li></ul></section>
<details class="more"><summary>Last night’s “new since 16:17” list</summary><div><ul class="new-list">
<li><b>Desert re-plan</b> (your Q1): motion clips, the walk and the oasis, Claude’s answer-check note, GPT’s art plan. <a href="#step-desert">Step 3</a></li>
<li><b>GPT’s early art</b> (your Q4 + Q8): CC0 rocks and Pong’s hop clip. Relief’s file and licence check passed. <a href="#step-art">Step 4</a></li>
<li><b>Track A is done</b> (all six parts, merged as <code>621730e9</code>): the same moment on the older and the new build, in clips, sliders and numbers. ${GATE ? `First gate: ${GATE.verdict}.` : ''} <a href="#step-tracka">Step 5</a></li>
<li><b>The fix round <code>${NEW_HEAD}</code></b> (Track A gate fixes + the Track B task card): first round against fix round, side by side, with numbers. ${AB ? `Relief re-gate: ${AB.verdict}${AB.short ? ` (${AB.short})` : ''}.` : ''} <a href="#step-tracka">Step 5</a>, <a href="#step-trackb">Step 6</a></li></ul></div></details></section>
<section class="card decisions" id="decisions" aria-labelledby="dec-h"><h2 id="dec-h">Your decisions (${DECISIONS.length})</h2><p class="small">Answer each one inside its step, after you look. Each says what Relief recommends. If you say nothing, nothing changes: lessons stay on REVISE (today’s default) and the four C0 points stay as they are.</p>
<ol class="dec-list">
${DECISIONS.map((d, i) => { const st = d.id === 'layout' ? 1 : 2; return `<li class="dec-row"><span class="dn">${i + 1}</span><div class="dec-text"><b>${esc(d.q)}</b><span class="dec-state" data-choice-mirror="${d.id}">Not chosen yet.</span></div><a class="btn-ghost" href="#decision-${d.id}">Go to decision ${i + 1} (in step ${st})</a></li>`; }).join('\n')}</ol></section>
<div class="group-h-wrap" id="g-ready"><h2 class="group-h">Ready to look at now <span>(${READY} steps)</span></h2></div>
${[stepL, stepC0, step1, step2, step3, step4Fixed].filter((h, i) => STEPS[i].ready).join('\n')}
${READY < STEPS.length ? `<div class="group-h-wrap" id="g-notready"><h2 class="group-h">Not ready yet <span>(${STEPS.length - READY} steps, still being built)</span></h2><p class="small">Their “before” is already recorded here, so you see the change as soon as each one is gated.</p></div>
${[stepL, stepC0, step1, step2, step3, step4Fixed].filter((h, i) => !STEPS[i].ready).join('\n')}` : ''}
<section class="card send" id="send" aria-labelledby="send-h"><h2 id="send-h">Send your feedback</h2><p>Press the button. It puts all your verdicts, ticks, choices and comments into plain text and copies it. Then paste it to Relief in chat.</p>
<label class="fb" for="fb-general">Anything else? (optional)</label><textarea id="fb-general" data-k="general" rows="3" placeholder="General comments"></textarea>
<p><button type="button" class="btn-primary" id="copy-all">${SVG.copy}<span>Copy my feedback</span></button></p><p id="copy-msg" role="status"></p>
<div id="export-wrap" hidden><label class="fb" for="export">Your feedback as text (you can also select it and copy by hand)</label><textarea id="export" rows="14" readonly></textarea><button type="button" class="btn-secondary" id="select-export">Select all of it</button></div></section>
<div class="group-h-wrap" id="plan-all"><h2 class="group-h">The whole plan (14:50), section by section <span>(open any one)</span></h2><p class="small">The same plan you answered at 16:17, with every picture inside. Section 7 now starts with the desert re-plan.</p></div>
${planHtml}
<details class="more" id="evidence"><summary>Evidence and checks (for the record)</summary><div><div class="table-wrap"><table><thead><tr><th scope="col">What</th><th scope="col">Version</th><th scope="col">What Relief ran</th><th scope="col">Result</th></tr></thead><tbody>
<tr><td>Four layouts, every view</td><td>old <code>bf0a8ec1</code>, current <code>552fed58</code>, REVISE + REWORK on <code>6d947390</code></td><td><code>var-shots.mjs</code>: Scratch L1, Blockly L1, Python 4 L2 × 1920/1366/1024/834/390 × EN/TH, first open step, demo.qa.c06; boxes of the task card, work, Check, Next</td><td>${VAR.map((v, i) => `${esc(v.label)}: ${VS[i].fit}/${VS[i].n} one view, Next ${VS[i].next}/${VS[i].n}`).join('; ')}</td></tr>
<tr><td>Layout clips</td><td><code>6d947390</code></td><td><code>lay-clips.mjs</code>: Answer again, pick, Check at 1920 EN, 1366 TH, 390 EN; card and Next boxes before and after</td><td>See the clip captions in step 1</td></tr>
<tr><td>Should-fix 6 (REWORK band)</td><td><code>d9258861</code> → <code>6d947390</code></td><td><code>band-probe.mjs</code> REWORK 1366 EN + TH, Scratch L1 step 1: rest, Answer again, pick, wrong Check</td><td>PASS: band 56-128, Next 68-116, cards 519-821 at every point; no scrolled box</td></tr>
<tr><td>Should-fix 4 (Thai Done when)</td><td><code>a94e526c</code> → <code>203ae884</code></td><td><code>cut-probe.mjs</code> REVISE TH/EN 1920 and 1366, Scratch L1 Fix step</td><td>PASS: no cut text</td></tr>
<tr><td>Full checks</td><td><code>203ae884</code>, <code>6d947390</code></td><td>typecheck, build, lesson chunks, <code>pnpm -s test</code></td><td>All green: 444 files; 9138 and 9139 passed, 1 skipped, 0 failed</td></tr>
<tr><td>C0 gate</td><td><code>fabd28fb</code> in preview1029</td><td>C0 sweep EN/TH × 1920/1366/834/390, reduced motion, frame time, memory, reload + right/wrong Check, Run then Check</td><td>PASS: frame p95 5.7 ms, +4.65 MB; marking unchanged</td></tr>
<tr><td>GPT C0 art</td><td><code>7fbaf5a0</code></td><td>Licence, triangles and draws, palm clearance</td><td>PASS: Low stage 40,770 &lt; 60,000; oasis 4,302 / 2 draws</td></tr>
<tr><td>Track A, older build</td><td>preview1029 <code>bf0a8ec1</code>, port 5175</td><td><code>tests/review/owner-clips.mjs</code>: student signs in, HKICO Scratch L1 step 1, Answer again, pick, Check; PC 1440x900 EN + TH, phone 390x844 EN; card box measured before and after</td><td>PC cards ${fpc.before.choice.w} → ${fpc.after.choice.w} px (−${shrinkPct}%); page width ${fpc.after.scrollW} px both times; phone ${fph.before.choice.w} px both times, ${fph.after.choice.y - fph.before.choice.y} px lower</td></tr>
<tr><td>Track A, new build</td><td>preview1029 <code>621730e9</code>, port 5175</td><td>The same <code>owner-clips.mjs</code> run (label “after”)</td><td>PC cards ${AFTER['after-pc-en'].before.choice.w} → ${AFTER['after-pc-en'].after.choice.w} px (EN), ${AFTER['after-pc-th'].before.choice.w} → ${AFTER['after-pc-th'].after.choice.w} px (TH); phone drop ${AFTER['after-phone-en'].after.choice.y - AFTER['after-phone-en'].before.choice.y} px; page width ${AFTER['after-pc-en'].after.scrollW} / ${AFTER['after-phone-en'].after.scrollW} px</td></tr>
${GATE ? `<tr><td>Track A gate</td><td>preview1029 <code>621730e9</code></td><td><code>tests/review/track-a-gate.review.ts</code>: ${GATE.ran}</td><td>${GATE.verdict}: ${GATE.short}</td></tr>` : ''}
<tr><td>Desert motion mock</td><td>plan mock <code>desert3d.html</code> (anim mode)</td><td><code>tests/review/owner-mock-clips.mjs</code>, 1280x720 and 390x844 Thai, software WebGL</td><td>3 clips recorded; no page errors</td></tr>
<tr><td>GPT early art</td><td><code>gpt/safari-art</code> <code>329e37d1</code></td><td>Read <code>provenance.json</code>, compared checksums and triangle counts, compared Nana’s files with the parent commit</td><td>PASS: 3 boulders CC0; checksums match; Low stage 45,983 &lt; 60,000; Nana byte-identical. Not wired into the app, so no in-app design score</td></tr>
<tr><td>Fix round, first against fix build</td><td><code>${OLD_HEAD}</code> and <code>${NEW_HEAD}</code></td><td><code>fix-shots.mjs</code> pre and post: ${PAIRS.length} screens (Scratch L1 1366 EN/TH, 1920, 390; Blockly L1; Python 4 L2)</td><td>See the numbers table in step 3</td></tr>
<tr><td>Track B card</td><td><code>${NEW_HEAD}</code></td><td><code>probe-b-l1.mjs</code> (${BL1.length} screens: L1 every open step, EN/TH, 1920/1366/834/390) and <code>probe-look.mjs</code> (${BLOOK.length} Look here presses)</td><td>See the table in step 4</td></tr>
${AB ? `<tr><td>A+B re-gate</td><td>preview1029 <code>${NEW_HEAD}</code></td><td><code>tests/review/track-a-gate.review.ts</code>: ${AB.ran}</td><td>${AB.verdict}: ${AB.short}</td></tr>` : ''}
</tbody></table></div>
<h3 class="sub-h">All accounts (local synthetic only)</h3><p class="small">Live app <code>http://127.0.0.1:5175/login</code>. Password for all: <code>LocalDemo!2026</code>. Student can also be <code>demo.student.ready</code>.</p><div class="accts">${ACCTS}</div>
<h3 class="sub-h">Not verified</h3><ul><li>Blockly L1 tray “Next lesson”: unit tests only, not clicked live.</li><li>The L4 challenge layout: read in the source only.</li><li>3D on a real graphics card: Relief’s browser draws 3D in software; at 1920 Thai it fell back to the 2D stage (the planned fallback).</li><li>Real phones and tablets (all pictures use a desktop browser at phone and tablet size).</li><li>REWORK should-fix 5 (page height) is open, not fixed.</li></ul></div></details>
</main></div>
<dialog id="lightbox" aria-labelledby="lb-cap" data-mode="fit"><div class="lb-bar"><p id="lb-cap"></p><button type="button" class="lb-btn" id="lb-fit">Show full width</button><button type="button" class="lb-btn" id="lb-close"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg><span>Close</span></button></div><div id="lb-body"><img id="lb-img" alt=""></div></dialog>
<script type="application/json" id="page-data">${JSON.stringify(CFG).replace(/</g, '\\u003c')}</script>
<script type="application/json" id="img-data">${JSON.stringify(DATA)}</script>
<script type="application/json" id="vid-data">${JSON.stringify(Object.fromEntries(VIDS.map((f, i) => ['v' + i, readFileSync(f).toString('base64')])))}</script>
${CLIENT}
${EXTRA}
</body></html>
`;
writeFileSync(join(OUT, 'index.html'), html);
console.log('wrote', join(OUT, 'index.html'), (statSync(join(OUT, 'index.html')).size / 1048576).toFixed(2), 'MB,', IMGS.size, 'pictures,', VIDS.length, 'clips');
