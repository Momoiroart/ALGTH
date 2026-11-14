// "Check the new looks" part of the Owner roadmap: every Old|New gate of the night in one place, newest first.
// Data: owner-roadmap-data/looks.json (one entry per gate) + owner-roadmap-data/looks/<gate>.json (the Old|New deck spec rows,
// same row shape as tests/review/old-new-deck.mjs). Pictures stay in the dated review packs and load lazily as file:// links,
// so the page stays small; rows whose Old and New pictures are byte-identical go under "No change" and need no answer.
// Answers: a pick per gate (keep new / keep old / change some) and, optionally, per row. Stored in this browser under LKEY,
// and added to "Copy my answers" through window.__looksText (the main client calls it).
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const LKEY = 'owner-roadmap-looks-2026-11-10';
const md5 = p => createHash('md5').update(readFileSync(p)).digest('hex');
const fileUrl = p => pathToFileURL(p).href;

export function loadLooks(indexPath) {
  if (!existsSync(indexPath)) return [];
  const base = dirname(indexPath);
  return JSON.parse(readFileSync(indexPath, 'utf8')).map(g => {
    const spec = JSON.parse(readFileSync(join(base, g.file), 'utf8'));
    const changed = [], same = [], missing = [];
    spec.rows.forEach((r, i) => {
      const row = { ...r, n: i + 1 };
      for (const k of ['old', 'new']) if (row[k] && !existsSync(row[k])) { missing.push(row[k]); row[k + 'Missing'] = true; }
      const ident = row.kind !== 'new' && row.kind !== 'text' && row.old && row.new && !row.oldMissing && !row.newMissing && md5(row.old) === md5(row.new);
      const sameText = row.kind === 'text' && row.oldText === row.newText;
      (ident || sameText ? same : changed).push(row);
    });
    return { ...g, spec, changed, same, missing, key: keyRows(g.key, changed), packs: packsOf(spec.rows) };
  });
}

// Evidence shown open on each check (Owner 10 Nov 07:00: "Gave me the Evidense too"): a few named Old | New pairs side by side,
// picked in looks.json "key" (row id, or a list of words the row's part/size/lang must all contain), else picked here for
// variety (a flagged row first, then EN wide, TH wide, EN phone, TH phone). Plus links to the full numbered review decks.
const rowText = r => `${r.part} ${r.size || ''} ${r.lang || ''}`;
function keyRows(sel, changed) {
  const pics = changed.filter(r => r.kind !== 'text');
  const find = s => typeof s === 'string' ? pics.find(r => r.id === s) : pics.find(r => s.every(w => rowText(r).includes(w)));
  const out = (sel || []).map(find).filter(Boolean);
  if (out.length) return [...new Set(out)];
  const th = r => /\bTH\b|ไทย/.test(rowText(r)), ph = r => /\b3[69]0\b|phone/.test(rowText(r));
  const picks = [pics.find(r => r.flag), ...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([t, p]) => pics.find(r => !r.flag && th(r) === !!t && ph(r) === !!p))];
  return [...new Set(picks.filter(Boolean))].slice(0, 4);
}
function packsOf(rows) {
  const dirOf = p => (p && p.match(/^(.*?[\\/]review[\\/][^\\/]+)/) || [])[1];
  const pack = dir => {
    const html = existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.html')) : [];
    const deck = ['index.html', 'deck.html', 'old-new.html'].find(f => html.includes(f)) || html[0];
    return { dir, name: dir.split(/[\\/]/).pop(), deck: deck ? join(dir, deck) : null };
  };
  const uniq = k => [...new Set(rows.map(r => dirOf(r[k])).filter(Boolean))].map(pack);
  return { new: uniq('new'), old: uniq('old') };
}

export function looksSection(G, h) {
  const { esc, bi, bil, ic, CHEV, chip, head } = h;
  const img = (p, miss, alt) => miss || !p ? `<div class="lk-miss">${bil('Picture missing', 'ไม่พบภาพ')}</div>`
    : `<img src="${esc(fileUrl(p))}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
  const PICK = [['new', 'Keep new', 'ใช้แบบใหม่'], ['old', 'Keep old', 'ใช้แบบเดิม'], ['change', 'Change', 'ให้แก้']];
  const row = (g, r) => {
    const key = `${g.id}:${r.id}`, alt = r.part;
    const headH = `<div class="lr-h"><span class="lr-n">${r.n}</span><div class="lr-t"><h4>${bi(r.part, r.partTh)}</h4>${r.where ? `<p class="lr-w">${bi(r.where, r.whereTh)}</p>` : ''}${r.size ? `<p class="lr-s">${esc(r.size)}${r.lang ? ` · ${esc(r.lang)}` : ''}</p>` : ''}</div></div>`;
    let body;
    if (r.kind === 'text') body = `<div class="lk-text"><div><span class="tag k-old">${bil('Old', 'เดิม')}</span><p>${esc(r.oldText)}</p></div><div><span class="tag k-new">${bil('New', 'ใหม่')}</span><p>${esc(r.newText)}</p></div></div>`;
    else if (r.kind === 'new' || !r.old) body = `<div class="lk-newonly"><span class="tag k-new">${bil('New only, no Old picture', 'มีแต่ภาพใหม่ ไม่มีภาพเดิม')}</span>${img(r.new, r.newMissing, alt + ' (new)')}</div>`;
    else body = `<div class="sw" data-mode="new" style="--p:100%"><div class="lseg" role="group" aria-label="Show old or new · ดูแบบเดิมหรือแบบใหม่">
<button type="button" data-v="old" aria-pressed="false">${bil('Old', 'เดิม')}</button><button type="button" data-v="new" aria-pressed="true">${bil('New', 'ใหม่')}</button><button type="button" data-v="cmp" aria-pressed="false">${bil('Compare', 'เทียบ')}</button></div>
<div class="stage"><div class="layer old">${img(r.old, r.oldMissing, alt + ' (old)')}<span class="tag k-old">${bil('Old', 'เดิม')}</span></div><div class="layer new">${img(r.new, r.newMissing, alt + ' (new)')}<span class="tag k-new">${bil('New', 'ใหม่')}</span></div>
<input type="range" min="0" max="100" value="50" aria-label="Slide between old and new · เลื่อนเทียบเดิมกับใหม่" hidden></div></div>`;
    const flag = r.flag ? `<p class="lk-flag" role="note">${ic('flag')}<span>${bi('Defect found: ' + r.flag, r.flagTh ? 'พบข้อบกพร่อง: ' + r.flagTh : '')}</span></p>` : '';
    const more = r.more?.length ? `<details class="more"><summary>${bil(`All sizes and languages (${r.more.length})`, `ทุกขนาดและทุกภาษา (${r.more.length})`)}${CHEV}</summary><div class="lk-grid">${r.more.map(m => `<figure>${img(m.path, !existsSync(m.path), m.label)}<figcaption>${bil(m.label, m.labelTh)}</figcaption></figure>`).join('')}</div></details>` : '';
    const pick = `<fieldset class="lpick"><legend class="vh">Your choice for part ${r.n} · คุณเลือกส่วนที่ ${r.n}</legend>${PICK.filter(([v]) => !((r.kind === 'new' || !r.old) && v === 'old')).map(([v, en, th]) => `<label><input type="radio" name="lr-${esc(key)}" value="${v}" data-r="${esc(key)}"> ${bil(en, th)}</label>`).join('')}
<textarea data-rnote="${esc(key)}" rows="2" placeholder="What to change (optional) · อยากให้แก้อะไร (ไม่บังคับ)" aria-label="Note for part ${r.n} · หมายเหตุส่วนที่ ${r.n}"></textarea></fieldset>`;
    return `<section class="lr" data-key="${esc(key)}" data-part="${esc(r.part)}">${headH}${flag}${body}${r.note ? `<p class="lr-note">${esc(r.note)}</p>` : ''}${more}${pick}</section>`;
  };
  const evPic = (p, miss, tag, alt) => `<a class="ev-im" href="${miss || !p ? '#' : esc(fileUrl(p))}" target="_blank" rel="noopener" aria-label="${esc(`${alt}: open full size · เปิดภาพเต็ม`)}">${tag}${img(p, miss, alt)}</a>`;
  const evRow = r => {
    const one = r.kind === 'new' || !r.old;
    return `<figure class="ev"><figcaption><span class="lr-n">${r.n}</span><span class="ev-t">${bi(r.part, r.partTh)}${r.where ? `<span class="lr-w">${bi(r.where, r.whereTh)}</span>` : ''}</span></figcaption>
${r.flag ? `<p class="lk-flag" role="note">${ic('flag')}<span>${bi('Defect found: ' + r.flag, r.flagTh ? 'พบข้อบกพร่อง: ' + r.flagTh : '')}</span></p>` : ''}
<div class="ev-pair${one ? ' one' : ''}">${one ? '' : evPic(r.old, r.oldMissing, `<span class="tag k-old">${bil('Old', 'เดิม')}</span>`, r.part + ' (old)')}${evPic(r.new, r.newMissing, `<span class="tag k-new">${bil(one ? 'New, no Old picture' : 'New', one ? 'ใหม่ ไม่มีภาพเดิม' : 'ใหม่')}</span>`, r.part + ' (new)')}</div></figure>`;
  };
  const packLi = (p, en, th) => `<li>${ic('folder')}<span>${bil(en, th)} <code>${esc(p.name)}</code>${p.deck ? ` · <a href="${esc(fileUrl(p.deck))}" target="_blank" rel="noopener">${bil('open the full numbered deck', 'เปิดสไลด์ตรวจฉบับเต็ม')}</a>` : ''}</span></li>`;
  const evidenceBlock = g => !g.key.length ? '' : `<section class="lk-ev" aria-label="Evidence · หลักฐาน"><h4>${ic('camera')}${bil(`Evidence: ${g.key.length} key parts, Old beside New`, `หลักฐาน: ${g.key.length} ส่วนสำคัญ เดิมข้างใหม่`)}</h4>
<p class="ev-how">${bil('Tap a picture to open it full size. Every other part is under "See the changed parts" below.', 'แตะภาพเพื่อเปิดขนาดเต็ม ส่วนอื่นทั้งหมดอยู่ใน "ดูส่วนที่เปลี่ยน" ด้านล่าง')}</p>
<div class="ev-list">${g.key.map(evRow).join('')}</div>
<ul class="ev-src">${(g.proof || []).map(([en, th]) => `<li>${ic('check-circle')}<span>${bi(en, th)}</span></li>`).join('')}<li>${ic('list-checks')}<span>${bil(`${g.spec.rows.length} pictures compared: ${g.changed.length} changed, ${g.same.length} the same${g.missing.length ? `, ${g.missing.length} missing` : ''}`, `เทียบภาพ ${g.spec.rows.length} ภาพ: เปลี่ยน ${g.changed.length} เหมือนเดิม ${g.same.length}${g.missing.length ? ` หาย ${g.missing.length}` : ''}`)}</span></li>
${g.packs.new.map(p => packLi(p, 'New pictures from', 'ภาพใหม่จาก')).join('')}${g.packs.old.filter(p => !g.packs.new.some(q => q.dir === p.dir)).map(p => packLi(p, 'Old pictures from', 'ภาพเดิมจาก')).join('')}</ul></section>`;
  const gate = g => {
    const s = g.spec, nch = g.changed.length, nsame = g.same.length, nflag = g.changed.filter(r => r.flag).length;
    const pickG = `<fieldset class="gpick"><legend>${bil('Your answer for this whole check', 'คำตอบของคุณสำหรับรอบนี้ทั้งหมด')}</legend>
<div class="gopts">${[['new', 'Keep all new', 'ใช้แบบใหม่ทั้งหมด', 'check-circle'], ['old', 'Go back to old', 'กลับไปใช้แบบเดิม', 'rotate-ccw'], ['change', 'Change some parts (pick below)', 'ให้แก้บางส่วน (เลือกด้านล่าง)', 'hammer']].map(([v, en, th, icn]) => `<label class="gopt"><input type="radio" name="lg-${esc(g.id)}" value="${v}" data-g="${esc(g.id)}">${ic(icn)}${bi(en, th)}</label>`).join('')}</div>
<label class="gnote"><span>${bil('Note (optional)', 'หมายเหตุ (ไม่บังคับ)')}</span><textarea data-gnote="${esc(g.id)}" rows="2"></textarea></label></fieldset>`;
    const tpl = rows => `<template>${rows.map(r => row(g, r)).join('')}</template>`;
    // Owner 10 Nov 07:25: "i dont know which is present now and which is not there any more so i dont know will my answer conflict"
    const sup = g.superseded_by && G.find(x => x.id === g.superseded_by);
    const sameArea = G.filter(x => x.area && x.area === g.area && x.id !== g.id);
    const lnk = x => `<a href="#lk-${esc(x.id)}"><span class="lk-code">${esc(x.code)}</span></a>`;
    const nowB = `<div class="lk-now" role="note"><h4>${ic('info')}${bil('What is on the site now', 'ตอนนี้บนเว็บเป็นแบบไหน')}</h4>
<ul>
<li><span class="tag k-new">${bil('New', 'ใหม่')}</span><span>${bi(sup ? `In the build, but ${sup.code} later fixed the same parts again. What you see live now is ${sup.code}'s New.` : 'Live now. This is what the site shows today (merged into Sleep1109).', sup ? `อยู่ในเว็บแล้ว แต่ ${sup.code} แก้ส่วนเดียวกันซ้ำอีกรอบ สิ่งที่เห็นบนเว็บตอนนี้คือแบบใหม่ของ ${sup.code}` : 'อยู่บนเว็บแล้ว เว็บแสดงแบบนี้ตอนนี้ (รวมเข้า Sleep1109 แล้ว)')}</span></li>
<li><span class="tag k-old">${bil('Old', 'เดิม')}</span><span>${bi('Gone from the site. You see it here only as a picture from before.', 'ไม่มีบนเว็บแล้ว เห็นได้ที่นี่เป็นภาพก่อนแก้เท่านั้น')}</span></li>
<li>${ic('check-circle')}<span>${bi('"Keep all new" changes nothing. "Go back to old" means a builder undoes this change.', '"ใช้แบบใหม่ทั้งหมด" ไม่ต้องแก้อะไร "กลับไปใช้แบบเดิม" แปลว่าให้ทีมย้อนการแก้นี้')}</span></li>
${sameArea.length ? `<li>${ic('layers')}<span>${bi('Same pages as ', 'หน้าเดียวกับ ')}${sameArea.map(lnk).join(' ')}. ${bi('Newer checks are built on older ones, so keeping new on all of them never conflicts.', 'รอบใหม่สร้างต่อจากรอบเก่า ถ้าใช้แบบใหม่ทุกรอบจะไม่ขัดกันเลย')}</span></li>` : ''}
</ul><p class="lk-warn" data-warn="${esc(g.id)}" hidden></p></div>`;
    const ownerB = g.answered ? `<p class="lk-owner">${ic('check-circle')}<span>${bi(`Your answer, ${g.answered.when}: keep all new. "${g.answered.words}"`, `คำตอบของคุณ ${g.answered.when}: ใช้แบบใหม่ทั้งหมด`)}</span></p>` : '';
    return `<article class="card look" id="lk-${esc(g.id)}" data-g="${esc(g.id)}" data-code="${esc(g.code)}">
<header class="lk-h"><span class="lk-code">${esc(g.code)}</span><div class="lk-ht"><h3>${bi(g.title_en, g.title_th)}</h3>
<p class="lk-meta">${chip(g.state)}<span class="pill">${ic('clock')}${esc(g.when)}</span><span class="lk-ans" data-ans="${esc(g.id)}">${ic('circle-dashed')}${bil('Not answered', 'ยังไม่ตอบ')}</span></p></div></header>
<p class="lk-v">${bi(g.verdict_en, g.verdict_th)}</p>
${ownerB}${nowB}
<ul class="lk-stats"><li><b>${nch}</b>${bil('parts changed', 'ส่วนที่เปลี่ยน')}</li><li><b>${nsame}</b>${bil('no change', 'ไม่เปลี่ยน')}</li>${nflag ? `<li class="fl"><b>${nflag}</b>${bil('defects flagged', 'ข้อบกพร่องที่พบ')}</li>` : ''}<li class="lk-ol"><span class="tag k-old">${bil('Old', 'เดิม')}</span><span>${esc(s.oldLabel)}</span></li><li class="lk-ol"><span class="tag k-new">${bil('New', 'ใหม่')}</span><span>${esc(s.newLabel)}</span></li></ul>
${evidenceBlock(g)}
${s.intro ? `<details class="more lk-intro"><summary>${bil('What this check covered', 'รอบนี้ตรวจอะไร')}${CHEV}</summary><div class="body">${bi(s.intro, s.introTh)}</div></details>` : ''}
${pickG}
${nch ? `<details class="lk-rows" data-rows="changed"><summary>${ic('toggle')}${bil(`See the ${nch} changed parts, Old | New`, `ดู ${nch} ส่วนที่เปลี่ยน เดิม | ใหม่`)}${CHEV}</summary><div class="lk-body"></div>${tpl(g.changed)}</details>` : ''}
${nsame ? `<details class="lk-rows same" data-rows="same"><summary>${ic('check')}${bil(`No change (${nsame}): same picture before and after`, `ไม่เปลี่ยน (${nsame}) ภาพก่อนและหลังเหมือนกัน`)}${CHEV}</summary><div class="lk-body"></div>${tpl(g.same)}</details>` : ''}
${g.missing.length ? `<p class="lk-miss">${bil(`${g.missing.length} pictures are missing from the review folder`, `ไม่พบภาพ ${g.missing.length} ภาพในโฟลเดอร์ตรวจ`)}</p>` : ''}
</article>`;
  };
  const total = G.reduce((a, g) => a + g.changed.length, 0);
  const index = `<nav class="lk-index card" aria-label="Checks on this page · รอบตรวจในหน้านี้"><h3>${ic('list-checks')}${bil('Checks, newest first', 'รอบตรวจ ล่าสุดก่อน')}</h3><ol>${G.map(g => `<li><a href="#lk-${esc(g.id)}"><span class="lk-code">${esc(g.code)}</span>${bi(g.title_en, g.title_th)}<span class="lk-ix" data-ix="${esc(g.id)}">${g.changed.length}</span></a></li>`).join('')}</ol></nav>`;
  const html = `<section id="p8">${head('p8')}
<p class="intro">${bi(`Every look that changed tonight, in one place: ${G.length} checks, ${total} changed parts. Each part has Old, New and Compare (a slider). Answer each check with one pick; open the parts only where you want to look closer or change something.`, `ทุกหน้าตาที่เปลี่ยนคืนนี้อยู่ที่นี่ ${G.length} รอบตรวจ ${total} ส่วนที่เปลี่ยน แต่ละส่วนกด เดิม ใหม่ หรือ เทียบ (แถบเลื่อน) ได้ ตอบรอบละหนึ่งข้อ เปิดดูทีละส่วนเฉพาะที่อยากดูละเอียดหรืออยากให้แก้`)}</p>
<div class="lk-key card"><p>${bi('How to read it: every New look below is already on the site now. Every Old look is gone and lives only in these pictures. So "keep all new" never conflicts with anything. A conflict can only happen if you go back to old on an older check while keeping a newer check on the same pages; the card then shows a warning.', 'อ่านอย่างไร: แบบใหม่ทุกอันด้านล่างอยู่บนเว็บแล้วตอนนี้ แบบเดิมทุกอันไม่มีบนเว็บแล้ว เหลือแค่ในภาพ ดังนั้น "ใช้แบบใหม่ทั้งหมด" จะไม่ขัดกับอะไรเลย จะขัดกันได้ก็ต่อเมื่อคุณกลับไปใช้แบบเดิมในรอบเก่า แต่ยังใช้แบบใหม่ในรอบที่ใหม่กว่าบนหน้าเดียวกัน การ์ดจะขึ้นคำเตือนให้')}</p></div>
<p class="intro lk-count" id="lk-count" role="status">0 / ${G.length}</p>
<div class="acts lk-acts"><button type="button" id="lk-copy" class="btn primary">${ic('copy')}${bil('Copy my answers', 'คัดลอกคำตอบ')}</button><span id="lk-copy-msg" role="status" aria-atomic="true"></span></div>
<div class="lk-wrap">${index}<div class="lk-list">${G.map(gate).join('')}</div></div></section>`;
  return { html, n: G.length, total, css: LCSS, js: `(${lclient.toString()})(${JSON.stringify(LKEY)}, ${JSON.stringify(G.map(g => [g.id, g.code, g.title_en, g.area || '', g.answered ? g.answered.key : '']))});` };
}

const LCSS = `
#p8 .intro{max-width:75ch;margin:0 0 12px}
.lk-count{font-weight:600}
.lk-wrap{display:grid;gap:16px;grid-template-columns:minmax(0,1fr)}
@media (min-width:1100px){.lk-wrap{grid-template-columns:280px minmax(0,1fr);align-items:start}.lk-index{position:sticky;top:calc(var(--tb) + 12px)}}
.lk-index{padding:12px}.lk-index h3{display:flex;gap:8px;align-items:center;font-size:15px;margin:0 0 8px}
.lk-index ol{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.lk-index a{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:center;min-height:44px;padding:6px 8px;border-radius:8px;color:var(--text);text-decoration:none;font-size:14px}
.lk-index a:hover{background:var(--surface-2)}.lk-index a.ok .lk-ix{background:var(--done-bg);color:var(--done)}
.lk-ix{font-size:12px;font-weight:700;padding:2px 8px;border-radius:999px;background:var(--surface-2);color:var(--muted)}
.lk-list{display:grid;gap:20px;min-width:0}
.look{padding:16px;display:grid;gap:12px;min-width:0}
.lk-h{display:flex;gap:12px;align-items:flex-start}.lk-ht{min-width:0;display:grid;gap:6px}.lk-h h3{font-size:20px}
.lk-code{font:700 13px/1 var(--mono);padding:6px 8px;border-radius:6px;background:var(--text);color:var(--bg);white-space:nowrap}
.lk-index .lk-code{font-size:11px;padding:4px 6px}
.lk-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.lk-meta .pill{display:inline-flex;gap:6px;align-items:center;font-size:13px;color:var(--muted)}
.lk-ans{display:inline-flex;gap:6px;align-items:center;font-size:13px;font-weight:600;color:var(--muted)}.lk-ans.ok{color:var(--done)}
.lk-v{color:var(--text)}
.lk-stats{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;font-size:14px;color:var(--muted)}
.lk-stats li{display:flex;gap:6px;align-items:center;min-width:0}.lk-stats b{color:var(--text);font-size:18px}.lk-stats .fl b{color:var(--blocked)}
.lk-ol{flex-basis:100%}.lk-ol span:last-child{overflow-wrap:anywhere}
.tag{display:inline-flex;font-size:12px;font-weight:700;letter-spacing:.03em;padding:3px 8px;border-radius:6px;white-space:nowrap}
.k-old{background:var(--owner-bg);color:var(--owner)}.k-new{background:var(--done-bg);color:var(--done)}
.gpick{border:1px solid var(--line);border-radius:10px;padding:12px;margin:0;display:grid;gap:10px}
.gpick legend{font-weight:650;padding:0 4px}
.gopts{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))}
.gopt{display:flex;gap:8px;align-items:center;min-height:48px;padding:8px 12px;border:1px solid var(--line);border-radius:10px;cursor:pointer;background:var(--surface)}
.gopt:has(input:checked){border-color:var(--owner-fill);background:var(--owner-bg);box-shadow:inset 0 0 0 1px var(--owner-fill)}
.gopt input{width:20px;height:20px;accent-color:var(--owner-fill);flex:none}
.gnote{display:grid;gap:4px;font-size:14px;color:var(--muted)}
.gnote textarea,.lpick textarea{font:inherit;font-size:15px;padding:8px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--text);width:100%}
.lk-rows{border-top:1px solid var(--line);padding-top:4px}.lk-rows>summary{font-size:16px}
.lk-rows.same>summary{color:var(--muted)}
.lk-body{display:grid;gap:16px;padding-top:8px}
.lr{border:1px solid var(--line);border-radius:10px;padding:12px;display:grid;gap:10px;min-width:0}
.lr-h{display:flex;gap:10px;align-items:flex-start}.lr-t{min-width:0;display:grid;gap:2px}
.lr-n{font:700 15px/1 var(--mono);background:var(--accent);color:var(--accent-ink);border-radius:6px;padding:6px 8px}
.lr h4{font-size:16px}.lr-w,.lr-s,.lr-note{font-size:14px;color:var(--muted)}
.lk-flag{display:flex;gap:8px;align-items:flex-start;padding:10px 12px;border-radius:8px;background:var(--blocked-bg);border-left:4px solid var(--blocked)}
.lk-flag .ic{color:var(--blocked)}
.lseg{display:inline-flex;border:1px solid var(--line);border-radius:10px;overflow:hidden;max-width:100%}
.lseg button{font:inherit;font-size:14px;font-weight:600;min-height:44px;padding:0 14px;border:0;background:transparent;color:var(--text);cursor:pointer}
.lseg button[aria-pressed=true]{background:var(--text);color:var(--bg)}.lseg button .bil>.th{color:inherit}
.stage{position:relative;margin-top:8px;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:var(--surface-2)}
.layer img{display:block;width:100%;height:auto}.layer .tag{position:absolute;top:8px}.layer.old .tag{left:8px}.layer.new .tag{right:8px}
.layer.new{position:absolute;inset:0;clip-path:inset(0 0 0 calc(100% - var(--p)))}.layer.new img{height:100%;object-fit:contain;object-position:top}
.sw[data-mode=old] .layer.new{display:none}
.sw[data-mode=new] .layer.old{position:absolute;inset:0;visibility:hidden}.sw[data-mode=new] .layer.new{position:relative;clip-path:none}.sw[data-mode=new] .layer.new img{height:auto}
.sw[data-mode=cmp] .stage::after{content:"";position:absolute;top:0;bottom:0;left:calc(100% - var(--p));width:3px;background:var(--owner-fill);pointer-events:none}
.stage input[type=range]{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:ew-resize}
@media (prefers-reduced-motion:no-preference){.layer.new{transition:clip-path .2s ease-out}}
.lk-text{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}.lk-text>div{border:1px solid var(--line);border-radius:8px;padding:10px;display:grid;gap:6px;justify-items:start;min-width:0}
.lk-newonly{display:grid;gap:8px;justify-items:start}.lk-newonly img{max-width:100%;height:auto;border:1px solid var(--line);border-radius:8px}
.lk-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr))}.lk-grid figure{margin:0;min-width:0}.lk-grid img{width:100%;height:auto;border:1px solid var(--line);border-radius:8px}
.lk-grid figcaption{font-size:13px;color:var(--muted)}
.lk-miss{padding:24px;color:var(--owner);background:var(--owner-bg);border-radius:8px}
.lpick{border:0;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:4px 16px;align-items:center}
.lpick label{display:inline-flex;gap:6px;align-items:center;min-height:44px;cursor:pointer}.lpick input{width:18px;height:18px;accent-color:var(--owner-fill)}
.lpick textarea{flex-basis:100%}
.lk-ev{display:grid;gap:12px;border:1px solid var(--line);border-radius:10px;padding:12px;background:var(--surface-2);min-width:0}
.lk-ev h4{display:flex;gap:8px;align-items:center;font-size:16px;margin:0}.ev-how{font-size:14px;color:var(--muted);margin:0}
.ev-list{display:grid;gap:16px;min-width:0}
.ev{margin:0;display:grid;gap:8px;min-width:0;background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:10px}
.ev figcaption{display:flex;gap:10px;align-items:flex-start;min-width:0}.ev-t{display:grid;gap:2px;min-width:0;overflow-wrap:anywhere}
.ev-pair{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))}.ev-pair.one{grid-template-columns:minmax(0,1fr)}
.ev-im{position:relative;display:block;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:var(--surface-2);min-height:44px}
.ev-im img{display:block;width:100%;height:auto}.ev-im .tag{position:absolute;top:8px;left:8px;border:1px solid var(--line-2)}
.ev-im:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.ev-src{list-style:none;margin:0;padding:0;display:grid;gap:6px;font-size:14px}.ev-src li{display:flex;gap:8px;align-items:flex-start;min-width:0}
.ev-src li>span{min-width:0;overflow-wrap:anywhere}.ev-src code{font-size:12px}
.lk-key{padding:12px 14px;max-width:75ch;margin:0 0 12px;border-left:4px solid var(--done)}
.lk-acts{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin:0 0 16px}
.lk-now{display:grid;gap:8px;border:1px solid var(--line);border-radius:10px;padding:12px;min-width:0}
.lk-now h4{display:flex;gap:8px;align-items:center;font-size:15px;margin:0}
.lk-now ul{list-style:none;margin:0;padding:0;display:grid;gap:8px;font-size:14px}
.lk-now li{display:flex;gap:8px;align-items:flex-start;min-width:0}.lk-now li>span:last-child{min-width:0;overflow-wrap:anywhere}
.lk-now a{text-decoration:none}.lk-now .lk-code{font-size:11px;padding:4px 6px}
.lk-warn{display:flex;gap:8px;align-items:flex-start;margin:0;padding:10px 12px;border-radius:8px;background:var(--blocked-bg);border-left:4px solid var(--blocked);font-size:14px}
.lk-owner{display:flex;gap:8px;align-items:flex-start;margin:0;padding:10px 12px;border-radius:8px;background:var(--done-bg);color:var(--text);font-size:14px}.lk-owner .ic{color:var(--done)}
`;

// browser side (no build step): inflate rows on first open, Old/New/Compare switch, picks, storage, copy text
function lclient(LKEY, GATES) {
  var S = { g: {}, r: {} };
  try { var raw = localStorage.getItem(LKEY); if (raw) S = JSON.parse(raw) || S; S.g = S.g || {}; S.r = S.r || {}; } catch (e) { /* storage blocked */ }
  GATES.forEach(function (g) { if (g[4] && !(S.g[g[0]] && S.g[g[0]].c)) S.g[g[0]] = Object.assign({}, S.g[g[0]], { c: g[4] }); }); // answers already given to Relief
  function save() { try { localStorage.setItem(LKEY, JSON.stringify(S)); } catch (e) { /* storage blocked */ } }
  var root = document.getElementById('p8'); if (!root) return;
  function setMode(sw, v) {
    var r = sw.querySelector('input[type=range]');
    sw.dataset.mode = v;
    sw.querySelectorAll('.lseg button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); });
    if (r) { r.hidden = v !== 'cmp'; sw.style.setProperty('--p', v === 'old' ? '0%' : v === 'new' ? '100%' : r.value + '%'); }
  }
  function restore(scope) {
    scope.querySelectorAll('input[data-r]').forEach(function (i) { var s = S.r[i.dataset.r]; i.checked = !!s && s.c === i.value; });
    scope.querySelectorAll('textarea[data-rnote]').forEach(function (t) { var s = S.r[t.dataset.rnote]; t.value = s && s.n || ''; });
  }
  root.querySelectorAll('details.lk-rows').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open || d.dataset.built) return;
      var t = d.querySelector('template'), body = d.querySelector('.lk-body');
      body.appendChild(t.content.cloneNode(true)); d.dataset.built = '1'; restore(body);
    });
  });
  root.querySelectorAll('input[data-g]').forEach(function (i) { var s = S.g[i.dataset.g]; i.checked = !!s && s.c === i.value; });
  root.querySelectorAll('textarea[data-gnote]').forEach(function (t) { var s = S.g[t.dataset.gnote]; t.value = s && s.n || ''; });
  root.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.lseg button'); if (!b) return;
    var sw = b.closest('.sw'), r = sw.querySelector('input[type=range]');
    if (b.dataset.v === 'cmp' && r) r.value = 50;
    setMode(sw, b.dataset.v);
  });
  root.addEventListener('input', function (e) {
    var t = e.target;
    if (t.type === 'range') { t.closest('.sw').style.setProperty('--p', t.value + '%'); return; }
    if (t.dataset.gnote) { S.g[t.dataset.gnote] = Object.assign({}, S.g[t.dataset.gnote], { n: t.value }); upd(); }
    if (t.dataset.rnote) { S.r[t.dataset.rnote] = Object.assign({}, S.r[t.dataset.rnote], { n: t.value }); upd(); }
  });
  root.addEventListener('change', function (e) {
    var t = e.target; if (t.type !== 'radio') return;
    if (t.dataset.g) S.g[t.dataset.g] = Object.assign({}, S.g[t.dataset.g], { c: t.value });
    if (t.dataset.r) {
      S.r[t.dataset.r] = Object.assign({}, S.r[t.dataset.r], { c: t.value });
      var gid = t.dataset.r.split(':')[0]; // a row pick that differs from "keep all new" makes the gate "change some"
      if (t.value !== 'new' && (!S.g[gid] || S.g[gid].c !== 'change')) { S.g[gid] = Object.assign({}, S.g[gid], { c: 'change' }); var gi = root.querySelector('input[data-g="' + gid + '"][value="change"]'); if (gi) gi.checked = true; }
    }
    upd();
  });
  var PW = { new: 'keep new · ใช้แบบใหม่', old: 'keep old · ใช้แบบเดิม', change: 'change · ให้แก้' };
  var GW = { new: 'keep all new · ใช้แบบใหม่ทั้งหมด', old: 'go back to old · กลับไปใช้แบบเดิม', change: 'change some parts · ให้แก้บางส่วน' };
  window.__looksText = function () {
    var out = ['NEW LOOKS, Old | New (part 7) · หน้าตาใหม่ เดิม | ใหม่ (ส่วนที่ 7)'];
    GATES.forEach(function (g) {
      var s = S.g[g[0]] || {};
      out.push('- ' + g[1] + ' ' + g[2] + ' -> ' + (s.c ? GW[s.c] : '(no answer · ยังไม่ตอบ)') + (s.n ? ' | note: ' + s.n : ''));
      Object.keys(S.r).filter(function (k) { return k.indexOf(g[0] + ':') === 0 && (S.r[k].c || S.r[k].n); }).forEach(function (k) {
        var el = root.querySelector('[data-key="' + k + '"]'), part = el ? el.dataset.part : k;
        out.push('    part ' + k.split(':')[1] + ' ' + part + ': ' + (S.r[k].c ? PW[S.r[k].c] : '-') + (S.r[k].n ? ' | ' + S.r[k].n : ''));
      });
    });
    return out.join('\n');
  };
  function upd() {
    save();
    var done = 0;
    GATES.forEach(function (g) {
      var s = S.g[g[0]], ok = !!(s && s.c); if (ok) done++;
      var a = root.querySelector('[data-ans="' + g[0] + '"]');
      if (a) { a.classList.toggle('ok', ok); a.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-' + (ok ? 'check-circle' : 'circle-dashed') + '"/></svg>' + (ok ? 'Answered: ' + GW[s.c] : 'Not answered · ยังไม่ตอบ'); }
      var ix = root.querySelector('[data-ix="' + g[0] + '"]'); if (ix) ix.parentElement.classList.toggle('ok', ok);
    });
    // conflict: going back to old on an older check while a newer check on the same pages stays new or changed (GATES is newest first)
    GATES.forEach(function (g, i) {
      var w = root.querySelector('[data-warn="' + g[0] + '"]'); if (!w) return;
      var s = S.g[g[0]], newer = GATES.slice(0, i).filter(function (x) { var t = S.g[x[0]]; return x[3] && x[3] === g[3] && t && (t.c === 'new' || t.c === 'change'); });
      var bad = !!(s && s.c === 'old' && newer.length);
      w.hidden = !bad;
      w.textContent = bad ? 'May conflict: ' + newer.map(function (x) { return x[1]; }).join(', ') + ' is built on top of this check. Going back to old here can undo part of it; Relief will ask the builder before anything changes. · อาจขัดกัน: ' + newer.map(function (x) { return x[1]; }).join(', ') + ' สร้างต่อจากรอบนี้ การกลับไปใช้แบบเดิมตรงนี้อาจย้อนบางส่วนของรอบนั้นด้วย Relief จะถามทีมก่อนเปลี่ยนอะไร' : '';
    });
    var c = document.getElementById('lk-count'); if (c) c.textContent = done + ' of ' + GATES.length + ' checks answered · ตอบแล้ว ' + done + '/' + GATES.length;
    var mv = document.getElementById('mv-lk'); if (mv) mv.textContent = done + '/' + GATES.length;
    if (window.__rmUpd) window.__rmUpd();
  }
  window.__looksUpd = upd;
  var lc = document.getElementById('lk-copy'); // part 7's own copy button runs the page's one "Copy my answers" (parts 6 + 7)
  if (lc) lc.addEventListener('click', function () {
    var main = document.getElementById('copy'), msg = document.getElementById('lk-copy-msg'); if (!main) return;
    main.click();
    setTimeout(function () { var m = document.getElementById('copy-msg'); if (msg) msg.textContent = m && m.textContent || 'Copied · คัดลอกแล้ว'; }, 400);
  });
  window.__looksClear = function () { // "Clear all" in part 6 clears these picks too
    S = { g: {}, r: {} };
    root.querySelectorAll('input[type=radio]').forEach(function (i) { i.checked = false; });
    root.querySelectorAll('textarea').forEach(function (t) { t.value = ''; });
    upd();
  };
  upd();
}
