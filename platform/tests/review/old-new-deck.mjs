#!/usr/bin/env node
// Old | New gate deck (Owner rule, 10 Nov 00:22): every look change gets a switch per named part.
// Old = last merged Sleep1109 shot, New = candidate shot, same size, EN + TH. Each row: keep new / keep old / change.
// Text-only or logic-only rows are listed without a switch.
// Usage: node tests/review/old-new-deck.mjs <spec.json> <out.html>
// spec: { title, titleTh, oldLabel, newLabel, intro?, introTh?, accounts?: [[role, choice, user]], password?, url?,
//         rows: [{ id, part, partTh, where?, whereTh?, kind?: 'switch'|'text'|'new', old?, new?, size?, lang?, oldText?, newText?, note?,
//                  flag?, flagTh? (defect callout), more?: [{ path, label, labelTh? }] (other sizes/languages, inline under a disclosure) }] }
// Image paths are absolute local files; the deck is a local file opened in the Owner's browser (never published).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [specPath, outPath] = process.argv.slice(2);
if (!specPath || !outPath) { console.error('usage: old-new-deck.mjs <spec.json> <out.html>'); process.exit(2); }
const spec = JSON.parse(readFileSync(specPath, 'utf8'));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const url = p => pathToFileURL(resolve(p)).href;
const missing = [];
const img = (p, alt) => { if (!p || !existsSync(p)) { missing.push(p); return `<div class="miss">Missing picture / ไม่มีภาพ: ${esc(p)}</div>`; } return `<img src="${url(p)}" alt="${esc(alt)}" loading="lazy">`; };

const rowHtml = (r, i) => {
  const n = String(i + 1).padStart(2, '0');
  const head = `<header class="rh"><span class="num">${n}</span><div><h2>${esc(r.part)}<span class="th"> · ${esc(r.partTh)}</span></h2>
${r.where ? `<p class="where">Where to look: ${esc(r.where)}${r.whereTh ? ` · <span class="th">ดูตรงไหน: ${esc(r.whereTh)}</span>` : ''}</p>` : ''}
<p class="meta">${[r.size, r.lang].filter(Boolean).map(esc).join(' · ')}</p></div></header>`;
  const body = r.kind === 'text'
    ? `<div class="textrow"><div><span class="tag k-old">OLD · เดิม</span><p>${esc(r.oldText)}</p></div><div><span class="tag k-new">NEW · ใหม่</span><p>${esc(r.newText)}</p></div><p class="small">Text only: no picture switch. · เปลี่ยนเฉพาะข้อความ ไม่มีภาพสลับ</p></div>`
    : r.kind === 'new'
    ? `<div class="newonly"><span class="tag k-new">NEW PART · ส่วนใหม่</span>${img(r.new, `New: ${r.part}`)}<p class="small">New screen: there was no old version to switch to. Pick keep new or change. · หน้าจอใหม่ ไม่มีแบบเดิมให้สลับ เลือก ใช้แบบใหม่ หรือ ให้แก้</p></div>`
    : `<div class="sw" data-sw style="--p:100%">
<div class="seg" role="group" aria-label="Show old or new"><button type="button" data-v="old">Old · เดิม</button><button type="button" data-v="new" aria-pressed="true">New · ใหม่</button><button type="button" data-v="cmp">Compare · เทียบ</button></div>
<div class="stage"><div class="layer old">${img(r.old, `Old: ${r.part}`)}<span class="tag k-old">OLD · ${esc(spec.oldLabel)}</span></div>
<div class="layer new">${img(r.new, `New: ${r.part}`)}<span class="tag k-new">NEW · ${esc(spec.newLabel)}</span></div>
<input type="range" min="0" max="100" value="100" aria-label="Slide between old and new" hidden></div></div>`;
  const pick = `<fieldset class="pick"><legend>Your choice · คุณเลือก</legend>
${[['new', 'Keep new', 'ใช้แบบใหม่'], ['old', 'Keep old', 'ใช้แบบเดิม'], ['change', 'Change', 'ให้แก้']].filter(([v]) => !(r.kind === 'new' && v === 'old')).map(([v, en, th]) => `<label><input type="radio" name="c-${esc(r.id)}" value="${v}"> ${en} · <span class="th">${th}</span></label>`).join('')}
<textarea data-note="${esc(r.id)}" rows="2" placeholder="What to change (optional) · อยากให้แก้อะไร (ไม่บังคับ)"></textarea></fieldset>`;
  const flag = r.flag ? `<p class="flag" role="note"><strong>Defect found · พบข้อบกพร่อง:</strong> ${esc(r.flag)}${r.flagTh ? `<br><span class="th">${esc(r.flagTh)}</span>` : ''}</p>` : '';
  const more = r.more?.length ? `<details class="more"><summary>All sizes and languages (${r.more.length}) · <span class="th">ทุกขนาดและทุกภาษา</span></summary><div class="grid">${r.more.map(m => `<figure>${img(m.path, m.label)}<figcaption>${esc(m.label)}${m.labelTh ? ` · <span class="th">${esc(m.labelTh)}</span>` : ''}</figcaption></figure>`).join('')}</div></details>` : '';
  return `<section class="row" id="r-${esc(r.id)}" data-id="${esc(r.id)}" data-part="${esc(r.part)}">${head}${flag}${body}${r.note ? `<p class="small">${esc(r.note)}</p>` : ''}${more}${pick}</section>`;
};

const acc = spec.accounts?.length ? `<details class="acc"><summary>Test site and accounts · เว็บทดสอบและบัญชี</summary><p>${esc(spec.url || 'http://127.0.0.1:5178/login')} · password / รหัสผ่าน <code>${esc(spec.password || 'LocalDemo!2026')}</code></p>
<table><tr><th>Role</th><th>Login choice</th><th>User</th></tr>${spec.accounts.map(a => `<tr>${a.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></details>` : '';

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(spec.title)}</title>
<style>
:root{--bg:#f6f4ef;--card:#fff;--ink:#1d2421;--mute:#5b6560;--line:#d9d5cb;--accent:#0f5c4a;--old:#9a5b00;--old-bg:#fff1d6;--new:#0f5c4a;--new-bg:#dff3ea}
@media (prefers-color-scheme:dark){:root{--bg:#141816;--card:#1d2321;--ink:#e8ece9;--mute:#a4ada8;--line:#333b37;--accent:#6fd3b0;--old:#ffc56b;--old-bg:#3a2c10;--new:#6fd3b0;--new-bg:#123a2e}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,"Noto Sans Thai",sans-serif}
main{max-width:1180px;margin:0 auto;padding:24px max(16px,env(safe-area-inset-left))}
h1{font-size:28px;margin:0 0 4px;text-wrap:balance}.th{font-family:"Noto Sans Thai","Leelawadee UI",system-ui,sans-serif}
.lead{color:var(--mute);max-width:70ch}.row{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;margin:20px 0}
.rh{display:flex;gap:12px;align-items:flex-start}.num{font:700 20px/1 ui-monospace,monospace;background:var(--accent);color:var(--card);border-radius:8px;padding:8px 10px}
h2{font-size:20px;margin:0}.where{margin:4px 0 0}.meta,.small{color:var(--mute);font-size:14px;margin:4px 0}
.tag{display:inline-block;font:700 12px/1 system-ui;letter-spacing:.04em;padding:5px 8px;border-radius:6px}.k-old{background:var(--old-bg);color:var(--old)}.k-new{background:var(--new-bg);color:var(--new)}
.seg{display:inline-flex;border:1px solid var(--line);border-radius:10px;overflow:hidden;margin:12px 0 8px}.seg button{font:600 15px system-ui;padding:10px 16px;min-height:44px;border:0;background:transparent;color:var(--ink);cursor:pointer}
.seg button[aria-pressed=true]{background:var(--accent);color:var(--card)}.seg button:focus-visible{outline:3px solid var(--accent);outline-offset:-3px}
.stage{position:relative;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:#0001}
.layer img{display:block;width:100%;height:auto}.layer .tag{position:absolute;top:8px}.old .tag{left:8px}.new .tag{right:8px}
.layer.new{position:absolute;inset:0;clip-path:inset(0 0 0 calc(100% - var(--p)))}.layer.new img{height:100%;object-fit:contain}
.sw[data-mode=old] .layer.new{display:none}.sw[data-mode=new] .layer.old{position:absolute;inset:0;visibility:hidden}.sw[data-mode=new] .layer.new{position:relative;clip-path:none}.sw[data-mode=new] .layer.new img{height:auto}.sw[data-mode=cmp] .stage::after{content:"";position:absolute;top:0;bottom:0;left:calc(100% - var(--p));width:3px;background:var(--accent);pointer-events:none}
.stage input[type=range]{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:ew-resize}
.textrow{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}.textrow>div{min-width:0;border:1px solid var(--line);border-radius:10px;padding:10px}.textrow .small{grid-column:1/-1}
@media (max-width:640px){.textrow{grid-template-columns:1fr}}
.newonly{display:grid;gap:8px;margin-top:12px;justify-items:start}.newonly img{display:block;max-width:100%;height:auto;border:1px solid var(--line);border-radius:10px}
.pick{border:1px solid var(--line);border-radius:10px;margin:12px 0 0;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center}
.pick label{min-height:44px;display:inline-flex;align-items:center;gap:6px;cursor:pointer}.pick textarea{flex-basis:100%;font:inherit;padding:8px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--ink)}
.flag{margin:10px 0 0;padding:10px 12px;border-radius:10px;background:var(--old-bg);color:var(--ink);border-left:4px solid var(--old)}
.more{margin-top:12px}.more summary{min-height:44px;display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:600}
.more .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:12px}.more figure{margin:0;min-width:0}
.more img{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:8px}.more figcaption{font-size:14px;color:var(--mute);margin-top:4px}
.miss{padding:40px;color:var(--old);background:var(--old-bg)}
.bar{position:sticky;bottom:0;background:var(--card);border-top:1px solid var(--line);padding:12px max(16px,env(safe-area-inset-left));display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:center}
.bar button{font:600 15px system-ui;min-height:44px;padding:10px 16px;border-radius:10px;border:0;background:var(--accent);color:var(--card);cursor:pointer}
.bar output{color:var(--mute)}.acc{margin:12px 0}table{border-collapse:collapse}td,th{border:1px solid var(--line);padding:4px 8px;text-align:left}
@media (prefers-reduced-motion:no-preference){.layer.new{transition:clip-path .25s ease-out}}
</style></head><body><main>
<h1>${esc(spec.title)}<br><span class="th" style="font-size:22px">${esc(spec.titleTh)}</span></h1>
<p class="lead">${esc(spec.intro || 'Each part has a switch: Old shows the last approved build, New shows the candidate, Compare gives a slider. Pick keep new, keep old or change for each part.')}<br><span class="th">${esc(spec.introTh || 'แต่ละส่วนมีปุ่มสลับ: เดิม = งานที่อนุมัติแล้ว, ใหม่ = งานที่ส่งตรวจ, เทียบ = เลื่อนดูคู่กัน เลือก ใช้แบบใหม่ / ใช้แบบเดิม / ให้แก้ ทีละส่วน')}</span></p>
${acc}
${spec.rows.map(rowHtml).join('\n')}
</main>
<div class="bar"><output id="count"></output><button type="button" id="copy">Copy my answers · คัดลอกคำตอบ</button><output id="copied" aria-live="polite"></output></div>
<script>
const KEY='old-new-deck:'+${JSON.stringify(spec.title)};
let S={};try{S=JSON.parse(localStorage.getItem(KEY)||'{}')}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
document.querySelectorAll('[data-sw]').forEach(sw=>{const r=sw.querySelector('input[type=range]');
 const set=v=>{sw.dataset.mode=v;sw.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));r.hidden=v!=='cmp';sw.style.setProperty('--p',v==='old'?'0%':v==='new'?'100%':r.value+'%')};
 sw.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{if(b.dataset.v==='cmp')r.value=50;set(b.dataset.v)});
 r.oninput=()=>sw.style.setProperty('--p',r.value+'%');set('new')});
const rows=[...document.querySelectorAll('.row')];
const count=()=>{const n=rows.filter(x=>S[x.dataset.id]?.c).length;document.getElementById('count').textContent=n+' / '+rows.length+' answered · ตอบแล้ว'};
rows.forEach(x=>{const id=x.dataset.id;x.querySelectorAll('input[type=radio]').forEach(i=>{if(S[id]?.c===i.value)i.checked=true;i.onchange=()=>{S[id]={...S[id],c:i.value};save();count()}});
 const t=x.querySelector('textarea');t.value=S[id]?.n||'';t.oninput=()=>{S[id]={...S[id],n:t.value};save()}});
count();
document.getElementById('copy').onclick=async()=>{const txt=rows.map((x,i)=>{const s=S[x.dataset.id]||{};return (i+1)+'. '+x.dataset.part+': '+(s.c||'-')+(s.n?' — '+s.n:'')}).join('\\n');
 const o=document.getElementById('copied');try{await navigator.clipboard.writeText(txt);o.textContent='Copied · คัดลอกแล้ว'}catch{o.textContent=txt}};
</script></body></html>`;
writeFileSync(outPath, html);
console.log(`wrote ${outPath}: ${spec.rows.length} rows, ${missing.length} missing pictures`);
if (missing.length) { console.log(missing.join('\n')); process.exitCode = 1; }
