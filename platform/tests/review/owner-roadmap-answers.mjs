// Builds the answerable Owner roadmap: node tests/review/owner-roadmap-answers.mjs <base.html> <decisions.json> <out.html>
// decisions.json = [{decision, question_en, question_th, why_en?, options:[{key,label_en,label_th,effect_en,recommended}],
//   evidence:[{image_path, caption_en, caption_th}], where_to_look:[string], source_refs:[string]}]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { extname } from 'node:path';
import { chromium } from '@playwright/test';

const [, , BASE, DEC, OUT] = process.argv;
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const decisions = JSON.parse(readFileSync(DEC, 'utf8')).sort((a, b) => a.decision - b.decision);
let html = readFileSync(BASE, 'utf8');

// ---------- pictures → inline webp ----------
const browser = await chromium.launch();
const page = await browser.newPage();
const IMG = new Map();
for (const d of decisions) for (const e of d.evidence || []) {
  if (IMG.has(e.image_path)) continue;
  if (!existsSync(e.image_path)) { console.warn('MISSING', e.image_path); continue; }
  const ext = extname(e.image_path).slice(1).toLowerCase();
  const raw = `data:${ext === 'jpg' ? 'image/jpeg' : 'image/' + ext};base64,` + readFileSync(e.image_path).toString('base64');
  IMG.set(e.image_path, await page.evaluate(async ({ raw }) => {
    const im = new Image(); im.src = raw; await im.decode();
    const s = Math.min(1, 1400 / im.naturalWidth), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return { url: c.toDataURL('image/webp', 0.8), w: c.width, h: c.height };
  }, { raw }));
}
await browser.close();

// ---------- markup ----------
const card = d => {
  const n = d.decision;
  const opts = d.options.map((o, i) => `
    <label class="opt"><input type="radio" name="d${n}" value="${esc(o.key)}" data-label="${esc(o.label_en)}">
      <span class="opt-body"><span class="opt-head"><b>${esc(o.key.length > 3 ? String.fromCharCode(65 + i) : o.key)}</b> ${esc(o.label_en)}${o.recommended ? ' <span class="rec">Team proposal · ทีมเสนอ</span>' : ''}</span>
      <span class="th">${esc(o.label_th)}</span><span class="opt-eff">${esc(o.effect_en)}</span></span></label>`).join('');
  const ev = (d.evidence || []).filter(e => IMG.has(e.image_path)).map(e => {
    const im = IMG.get(e.image_path);
    return `<figure><button type="button" class="zoom" aria-label="Enlarge: ${esc(e.caption_en)}"><img src="${im.url}" width="${im.w}" height="${im.h}" alt="${esc(e.caption_en)}" loading="lazy" decoding="async"></button>
      <figcaption>${esc(e.caption_en)}<span class="th">${esc(e.caption_th)}</span></figcaption></figure>`;
  }).join('');
  return `
<article class="dec" id="d${n}" data-n="${n}">
  <header class="dec-head"><span class="num">${n}</span><div><h3>${esc(d.question_en)}</h3><span class="th">${esc(d.question_th)}</span>${d.why_en ? `<details class="why"><summary>The full question and why it matters · รายละเอียด</summary><p class="small">${esc(d.why_en)}</p></details>` : ''}</div><span class="state" aria-live="polite">Not answered</span></header>
  <div class="dec-grid">
    <fieldset><legend>Your answer · คำตอบของคุณ</legend>${opts}
      <label class="note">Note (optional) · หมายเหตุ<textarea rows="2" data-note="${n}"></textarea></label></fieldset>
    <div class="dec-side">
      ${ev ? `<div class="ev"><h4>Evidence · หลักฐาน</h4>${ev}</div>` : '<p class="small">No picture for this one: it is about access, not a screen.<span class="th">ข้อนี้ไม่มีรูป เพราะเป็นเรื่องสิทธิ์ ไม่ใช่หน้าจอ</span></p>'}
      <div class="look"><h4>Where to look in the site · ดูตรงไหนในเว็บ</h4><ol>${d.where_to_look.map(s => `<li>${esc(s.replace(/^\d+\.\s+/, ''))}</li>`).join('')}</ol></div>
      ${d.source_refs?.length ? `<details class="src"><summary>Sources · ที่มา</summary><ul>${d.source_refs.map(s => `<li><code>${esc(s)}</code></li>`).join('')}</ul></details>` : ''}
    </div>
  </div>
</article>`;
};

const section = `<section id="p6">
<h2>6 · Decisions waiting for you: answer here</h2>
<p>Pick one choice for each question. Each one has pictures from tonight's checks and the steps to see it yourself in the site. Your picks stay in this browser only. When you are done, press <b>Copy my answers</b> and paste them to me.<span class="th">เลือกหนึ่งข้อต่อคำถาม แต่ละข้อมีรูปจากการตรวจคืนนี้ และขั้นตอนเปิดดูในเว็บเอง คำตอบเก็บในเบราว์เซอร์นี้เท่านั้น เสร็จแล้วกด "คัดลอกคำตอบ" แล้ววางส่งให้ Relief</span></p>
<div class="acct"><h3>Login for "where to look" · บัญชีสำหรับเปิดดู</h3>
<p>Site: <code>http://127.0.0.1:5178/login</code> (local; it is up while my checks run, or ask me to start it). Password for every account: <code>LocalDemo!2026</code></p>
<div class="table"><table><thead><tr><th>Role</th><th>Login choice</th><th>Username / email</th></tr></thead><tbody>
<tr><td>Student</td><td>"Student"</td><td><code>demo.qa.all</code></td></tr>
<tr><td>Parent</td><td>"Parent, teacher or admin"</td><td><code>demo.parent.a@example.test</code></td></tr>
<tr><td>Teacher</td><td>"Parent, teacher or admin"</td><td><code>demo.teacher.a@example.test</code></td></tr>
<tr><td>Admin</td><td>"Parent, teacher or admin"</td><td><code>demo.admin.a@example.test</code></td></tr>
</tbody></table></div><p class="small">Synthetic demo accounts only. No real people or money.</p></div>
<div class="progress" role="status"><span id="done-count">0 of ${decisions.length} answered</span><span class="jump">${decisions.map(d => `<a href="#d${d.decision}" data-jump="${d.decision}">${d.decision}</a>`).join('')}</span></div>
${decisions.map(card).join('\n')}
<div class="copybox"><h3>Send me your answers · ส่งคำตอบ</h3>
<div class="row"><button type="button" id="copy" class="primary">Copy my answers · คัดลอกคำตอบ</button><button type="button" id="clear">Clear all · ล้างทั้งหมด</button><span id="copy-msg" role="status"></span></div>
<label class="note">Your answers as text (you can also select and copy this) · คำตอบแบบข้อความ<textarea id="out" rows="8" readonly></textarea></label></div>
</section>`;

const css = `
.acct,.copybox{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:14px 18px;margin-top:16px}
.acct p{margin:.4em 0}
code{font-family:Consolas,'Cascadia Mono',monospace;font-size:.92em;overflow-wrap:anywhere}
.progress{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;background:var(--bg);padding-block:10px;margin-top:16px;border-bottom:1px solid var(--line)}
#done-count{font-weight:700}
.jump{display:flex;flex-wrap:wrap;gap:6px}.jump a{display:inline-grid;place-items:center;min-width:36px;min-height:36px;border:1px solid var(--line);border-radius:8px;text-decoration:none;font-weight:700}
.jump a.ok{background:var(--donebg);color:var(--done);border-color:var(--done)}
.dec{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:18px;margin-top:18px;scroll-margin-top:64px}
.dec.ok{border-color:var(--done)}
.dec-head{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:start}
.dec-head>div{min-width:0}
.num{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--soft);color:var(--accent);font-weight:800;font-size:1.1rem}
.state{font-size:.8rem;font-weight:700;padding:3px 10px;border-radius:999px;background:var(--planbg);color:var(--plan);white-space:nowrap}
.dec.ok .state{background:var(--donebg);color:var(--done)}
.dec-grid{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:20px;margin-top:14px}
fieldset{border:0;padding:0;margin:0;min-width:0;display:grid;gap:10px;align-content:start}
legend{font-weight:700;margin-bottom:6px;padding:0}
.opt{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border:1px solid var(--line);border-radius:10px;cursor:pointer;background:var(--bg)}
.opt:hover{border-color:var(--accent)}
.opt:has(input:checked){border:2px solid var(--accent);background:var(--soft);padding:11px 13px}
.opt input{width:22px;height:22px;margin-top:2px;accent-color:var(--accent);flex:none}
.opt:focus-within{outline:3px solid var(--focus);outline-offset:2px}
.opt-body{min-width:0}.opt-head{display:block}
.opt-eff{display:block;font-size:.9rem;color:var(--muted);margin-top:4px}
.rec{display:inline-block;font-size:.72rem;font-weight:700;letter-spacing:.03em;padding:2px 8px;border-radius:999px;background:var(--ownbg);color:var(--own);vertical-align:2px}
.note{display:grid;gap:4px;font-size:.9rem;color:var(--muted)}
textarea{width:100%;font:inherit;font-size:.95rem;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--text)}
textarea:focus-visible{outline:3px solid var(--focus);outline-offset:1px}
.dec-side{min-width:0;display:grid;gap:14px;align-content:start}
h4{margin:0 0 8px;font-size:.95rem}
.ev{display:grid;gap:12px}
figure{margin:0}
.zoom{display:block;padding:0;border:1px solid var(--line);border-radius:8px;overflow:hidden;cursor:zoom-in;background:var(--bg);width:100%}
.zoom img{display:block;width:100%;height:auto;max-height:min(60vh,460px);object-fit:contain}
figcaption{font-size:.88rem;margin-top:6px}
.look ol{margin:0;padding-left:22px}.look li{margin-block:4px;overflow-wrap:anywhere}
.src summary{cursor:pointer;font-size:.88rem;color:var(--muted);min-height:32px}
.src ul{margin:6px 0 0;padding-left:20px;font-size:.85rem}
.copybox .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-block:10px}
button.primary{background:var(--accent);color:var(--bg);border-color:var(--accent);font-weight:700}
#copy-msg{font-weight:700;color:var(--done)}
dialog.big{max-width:min(96vw,1600px);padding:0;border:0;border-radius:10px;background:var(--surface);color:var(--text)}
dialog.big::backdrop{background:rgba(0,0,0,.75)}
dialog.big img{display:block;max-width:100%;max-height:82vh;width:auto;height:auto}
dialog.big p{margin:0;padding:10px 14px}
dialog.big form{position:absolute;top:8px;right:8px}
@media(max-width:900px){.dec-grid{grid-template-columns:1fr}}
@media(max-width:560px){.dec{padding:14px}.dec-head{grid-template-columns:auto 1fr}.state{grid-column:1/-1;justify-self:start}}
@media(prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}
`;

const js = `<dialog class="big" id="big" aria-label="Enlarged picture"><form method="dialog"><button aria-label="Close">Close ✕</button></form><img id="big-img" alt=""><p id="big-cap"></p></dialog>
<script>
(function(){
  var KEY='owner-roadmap-answers-2026-11-09', N=${decisions.length};
  var Q=${JSON.stringify(Object.fromEntries(decisions.map(d => [d.decision, d.question_en])))};
  function load(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return {}}}
  function save(s){try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}}
  var st=load();
  document.querySelectorAll('.dec').forEach(function(a){
    var n=a.dataset.n, s=st[n]||{};
    if(s.pick){var r=a.querySelector('input[value="'+CSS.escape(s.pick)+'"]'); if(r) r.checked=true;}
    var t=a.querySelector('textarea'); if(s.note) t.value=s.note;
    a.addEventListener('change',upd); t.addEventListener('input',upd);
  });
  function upd(){
    var s={}, done=0, lines=['Owner answers, roadmap 9 Nov 2026'];
    document.querySelectorAll('.dec').forEach(function(a){
      var n=a.dataset.n, r=a.querySelector('input[type=radio]:checked'), note=a.querySelector('textarea').value.trim();
      s[n]={pick:r?r.value:'',note:note};
      var ok=!!r; if(ok) done++;
      a.classList.toggle('ok',ok); a.querySelector('.state').textContent=ok?'Answered':'Not answered';
      var j=document.querySelector('[data-jump="'+n+'"]'); if(j) j.classList.toggle('ok',ok);
      lines.push(n+'. '+Q[n]+' -> '+(r?r.value+' '+r.dataset.label:'(no answer)')+(note?' | note: '+note:''));
    });
    save(s);
    document.getElementById('done-count').textContent=done+' of '+N+' answered';
    document.getElementById('out').value=lines.join('\\n');
  }
  upd();
  var msg=document.getElementById('copy-msg');
  document.getElementById('copy').addEventListener('click',function(){
    var o=document.getElementById('out'), txt=o.value;
    function fb(){o.focus();o.select();msg.textContent='Selected: press Ctrl+C · เลือกแล้ว กด Ctrl+C';}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(function(){msg.textContent='Copied · คัดลอกแล้ว';},fb);}else fb();
  });
  var clr=document.getElementById('clear'), armed=false;
  clr.addEventListener('click',function(){
    if(!armed){armed=true;clr.textContent='Press again to clear · กดอีกครั้งเพื่อล้าง';setTimeout(function(){armed=false;clr.textContent='Clear all · ล้างทั้งหมด';},4000);return;}
    document.querySelectorAll('.dec input[type=radio]').forEach(function(r){r.checked=false});
    document.querySelectorAll('.dec textarea').forEach(function(t){t.value=''});
    armed=false;clr.textContent='Clear all · ล้างทั้งหมด';upd();msg.textContent='Cleared · ล้างแล้ว';
  });
  var dlg=document.getElementById('big');
  document.querySelectorAll('.zoom').forEach(function(b){b.addEventListener('click',function(){
    var im=b.querySelector('img'); document.getElementById('big-img').src=im.src; document.getElementById('big-img').alt=im.alt;
    document.getElementById('big-cap').textContent=im.alt; if(dlg.showModal) dlg.showModal();
  })});
  dlg.addEventListener('click',function(e){if(e.target===dlg) dlg.close();});
})();
</script>`;

html = html.replace(/<section id="p6">[\s\S]*?<\/section>/, section)
  .replace('</style>', css + '</style>')
  .replace('<a href="#p6">6 Your decisions</a>', '<a href="#p6">6 Answer your decisions</a>')
  .replace('</body>', js + '\n</body>');
writeFileSync(OUT, html);
console.log('wrote', OUT, (html.length / 1048576).toFixed(2) + ' MB', 'images', IMG.size);
