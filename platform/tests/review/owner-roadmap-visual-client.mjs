// Browser code for owner-roadmap-visual.mjs. Serialised into the page with client.toString(); keep it ES5-ish and self-contained.
// S = short question titles { n: [en, th] } for the review rows. Cards with data-owner were answered in TEAM_CHAT: counted, never stored.
export function client(KEY, N, Q, ASOF, S) {
  var root = document.documentElement;
  function $(id) { return document.getElementById(id); }
  function all(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function sget(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function sset(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  var curN = null, curEl = null;
  // language
  var lb = all('[data-setlang]');
  function setLang(l, store) {
    root.setAttribute('data-lang', l);
    lb.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.setlang === l)); });
    if (store) sset('owner-roadmap-lang', l);
    if (curEl) measureCaps(curEl);
  }
  lb.forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.setlang, true); }); });
  // top bar height for scroll padding + sticky rail
  var topb = document.querySelector('.top');
  function tb() { root.style.setProperty('--tb', getComputedStyle(topb).position === 'sticky' ? topb.offsetHeight + 'px' : '0px'); }
  tb();
  window.addEventListener('resize', function () { tb(); if (curEl) measureCaps(curEl); });
  function go(el) { if (!el) return; el.scrollIntoView({ block: 'start' }); if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
  function openLogin() { var l = $('login'); if (l) { l.open = true; go(l); } }
  var jump = $('jump');
  jump.addEventListener('change', function () { if (jump.value === 'login') openLogin(); else go($(jump.value)); jump.selectedIndex = 0; });
  // one decision at a time
  var decs = all('.dec'), byN = {}, order = [], pane = $('pane');
  decs.forEach(function (a) { byN[a.dataset.n] = a; order.push(a.dataset.n); });
  function grow(t) { t.style.height = 'auto'; if (t.scrollHeight) t.style.height = Math.max(44, t.scrollHeight + 2) + 'px'; }
  function measureCaps(a) {
    all('.hf figcaption', a).forEach(function (f) {
      if (f.classList.contains('open')) return;
      var need = false;
      all('.bi>span', f).forEach(function (s) { if (s.offsetParent !== null && s.scrollHeight > s.clientHeight + 1) need = true; });
      f.classList.toggle('need', need);
    });
  }
  function show(n, scroll) {
    var a = byN[n]; if (!a) return;
    decs.forEach(function (d) { d.classList.toggle('cur', d === a); });
    curN = String(n); curEl = a;
    var i = order.indexOf(curN);
    all('.pg-n').forEach(function (s) { s.textContent = curN; });
    all('[data-step="-1"]').forEach(function (b) { b.disabled = i === 0; });
    all('[data-jump]').forEach(function (j) { if (j.dataset.jump === curN) j.setAttribute('aria-current', 'true'); else j.removeAttribute('aria-current'); });
    var t = a.querySelector('textarea[data-note]'); if (t && t.value) grow(t);
    measureCaps(a);
    if (scroll) {
      var top = pane.getBoundingClientRect().top, h = parseFloat(getComputedStyle(root).getPropertyValue('--tb')) || 0;
      if (top < h || top > window.innerHeight * 0.6) pane.scrollIntoView({ block: 'start' });
    }
  }
  function setHash(n) { try { history.replaceState(null, '', '#d' + n); } catch (e) { /* file: urls may refuse */ } }
  function step(d) {
    var i = order.indexOf(curN) + d;
    if (i < 0) return;
    if (i >= order.length) { go($('review')); return; }
    show(order[i], true); setHash(order[i]);
  }
  all('[data-step]').forEach(function (b) { b.addEventListener('click', function () { step(+b.dataset.step); }); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    var h = a.getAttribute('href'), m = /^#d(\d+)$/.exec(h);
    if (m && byN[m[1]]) { e.preventDefault(); show(m[1], false); setHash(m[1]); go(pane); }
    else if (h === '#login') { e.preventDefault(); openLogin(); }
  });
  window.addEventListener('hashchange', function () {
    var m = /^#d(\d+)$/.exec(location.hash);
    if (m && byN[m[1]]) { show(m[1], false); go(pane); } else if (location.hash === '#login') openLogin();
  });
  // answers
  var st = {}; try { st = JSON.parse(sget(KEY) || '{}') || {}; } catch (e) { st = {}; }
  decs.forEach(function (a) {
    var n = a.dataset.n, s = st[n] || {};
    if (s.pick) { var r = a.querySelector('input[value="' + CSS.escape(s.pick) + '"]'); if (r) r.checked = true; }
    var t = a.querySelector('textarea[data-note]'), nb = a.querySelector('.addnote'), lab = t ? t.closest('.note') : null;
    a.addEventListener('change', upd);
    if (!t) return;
    if (s.note && lab) { t.value = s.note; lab.hidden = false; if (nb) nb.hidden = true; }
    if (nb && lab) nb.addEventListener('click', function () { lab.hidden = false; nb.hidden = true; grow(t); t.focus(); });
    t.addEventListener('input', function () { grow(t); upd(); });
  });
  var CHEV = '<svg class="ic" aria-hidden="true"><use href="#i-chevron-right"/></svg>';
  function bil(en, th) {
    var w = document.createElement('span'); w.className = 'bil';
    var a = document.createElement('span'); a.className = 'en'; a.textContent = en;
    var s = document.createElement('span'); s.className = 'sep'; s.setAttribute('aria-hidden', 'true'); s.textContent = ' · ';
    var b = document.createElement('span'); b.className = 'th'; b.lang = 'th'; b.textContent = th;
    w.append(a, s, b); return w;
  }
  var C = 2 * Math.PI * 13;
  function upd() {
    var s = {}, done = 0, lines = ['Owner answers · คำตอบของ Owner (roadmap ' + ASOF + ')', ''], rv = $('rv');
    rv.textContent = '';
    decs.forEach(function (a) {
      var n = a.dataset.n, own = a.hasAttribute('data-owner'), ta = a.querySelector('textarea[data-note]');
      var r = own ? null : a.querySelector('input[type=radio]:checked'), note = ta ? ta.value.trim() : '';
      if (!own) s[n] = { pick: r ? r.value : '', note: note }; else if (st[n]) s[n] = st[n]; // keep any older local pick untouched
      var ok = own || !!r, k = own ? (a.dataset.k || '') : r ? r.dataset.k : ''; if (ok) done++;
      a.classList.toggle('ok', ok);
      all('[data-jump="' + n + '"]').forEach(function (j) {
        j.classList.toggle('ok', ok);
        if (j.classList.contains('rrow')) {
          j.querySelector('.rk b').textContent = k;
          j.querySelector('.vh').textContent = own ? ', answered by you at ' + a.dataset.when + ' · คุณตอบแล้ว ' + a.dataset.when
            : ok ? ', answered ' + k + ' · ตอบแล้ว ' + k : ', not answered · ยังไม่ตอบ';
        } else j.setAttribute('aria-label', 'Question ' + n + (ok ? ', answered' : '') + ' · ข้อ ' + n + (ok ? ' ตอบแล้ว' : ''));
      });
      lines.push(n + '. ' + Q[n][0] + ' / ' + Q[n][1] + ' -> ' + (own
        ? 'answered by you at ' + a.dataset.when + (k ? ': ' + k + ' ' + a.dataset.label + ' / ' + a.dataset.labelTh : '') + ' (your words: "' + a.dataset.words + '")'
        : r ? k + (k !== r.value ? ' (' + r.value + ')' : '') + ' ' + r.dataset.label + ' / ' + r.dataset.labelTh : '(no answer · ยังไม่ตอบ)') + (note ? ' | note: ' + note : ''));
      // review row: number, short question title, then the chosen answer
      var li = document.createElement('li'); if (ok) li.className = 'ok';
      var ln = document.createElement('a'); ln.href = '#d' + n;
      var rn = document.createElement('span'); rn.className = 'rn'; rn.textContent = n;
      var body = document.createElement('span'); body.className = 'rb';
      var t2 = S && S[n] ? S[n] : Q[n], rt = bil(t2[0], t2[1]); rt.classList.add('rt');
      var rp = document.createElement('span'); rp.className = 'rp';
      if (own) {
        var ob = document.createElement('b'); ob.textContent = (k ? k + ' ' : '');
        rp.append(ob, k ? bil(a.dataset.label, a.dataset.labelTh) : document.createTextNode('"' + a.dataset.words + '"'));
        var ow = document.createElement('span'); ow.className = 'muted'; ow.textContent = ' · ';
        ow.append(bil('you answered at ' + a.dataset.when, 'คุณตอบแล้ว ' + a.dataset.when)); rp.append(ow);
      } else if (r) { var kb = document.createElement('b'); kb.textContent = k + ' '; rp.append(kb, bil(r.dataset.label, r.dataset.labelTh)); if (note) { var nt = document.createElement('span'); nt.className = 'muted'; nt.textContent = ' · ' + note; rp.append(nt); } }
      else { var m = bil('Not answered', 'ยังไม่ตอบ'); m.classList.add('miss'); rp.append(m); }
      body.append(rt, rp); ln.append(rn, body); ln.insertAdjacentHTML('beforeend', CHEV); li.append(ln); rv.append(li);
    });
    var saved = sset(KEY, JSON.stringify(s));
    $('saved').innerHTML = saved
      ? '<svg class="ic" aria-hidden="true"><use href="#i-check"/></svg>Saved in this browser · บันทึกในเบราว์เซอร์นี้แล้ว'
      : 'Not saved: this browser blocks storage. Copy before closing. · เบราว์เซอร์นี้ไม่ให้บันทึก คัดลอกก่อนปิด';
    document.querySelector('#done-count .dcl').textContent = done + ' of ' + N + ' answered · ตอบแล้ว ' + done + '/' + N;
    document.querySelector('#done-count .dcs').innerHTML = '<b>' + done + '/' + N + '</b> answered · ตอบแล้ว';
    $('ring-t').textContent = done + '/' + N;
    document.querySelector('.r-fg').style.strokeDashoffset = String(C * (1 - done / N));
    var mc = $('mv-c'); if (mc) mc.textContent = done + '/' + N;
    $('out').value = lines.join('\n') + (window.__looksText ? '\n' + window.__looksText() : ''); // part 7 Old|New picks
  }
  upd();
  window.__rmUpd = upd;
  var m0 = /^#d(\d+)$/.exec(location.hash);
  show(m0 && byN[m0[1]] ? m0[1] : (order.filter(function (n) { return !byN[n].classList.contains('ok'); })[0] || order[0]), false);
  if (location.hash === '#login') openLogin();
  var sl = sget('owner-roadmap-lang'); setLang(sl === 'en' || sl === 'th' ? sl : 'both', false);
  // phone bar + arrow keys only while part 6 is on screen
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { document.body.classList.toggle('in-decide', es[0].isIntersecting); }).observe($('p6'));
  var dlg = $('big');
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (dlg.open || !document.body.classList.contains('in-decide')) return;
    var t = e.target; if (t.closest && t.closest('input,textarea,select,[contenteditable]')) return;
    e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1);
  });
  // next unanswered, after the current one
  $('next-un').addEventListener('click', function () {
    var i = order.indexOf(curN);
    for (var k = 1; k <= order.length; k++) { var n = order[(i + k) % order.length]; if (!byN[n].classList.contains('ok')) { show(n, true); setHash(n); return; } }
    go($('review'));
  });
  // copy + clear
  var msg = $('copy-msg'), out = $('out'), mt;
  function say(t) { msg.textContent = t; msg.classList.remove('fade'); clearTimeout(mt); mt = setTimeout(function () { msg.classList.add('fade'); }, 4000); }
  function clip(txt, ok, fb) { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, fb); else fb(); }
  function copyAnswers(cb) {
    clip(out.value, function () { say('Copied. Paste it to Relief. · คัดลอกแล้ว วางส่งให้ Relief'); if (cb) cb(true); }, function () {
      out.closest('details').open = true; out.focus(); out.select();
      var d = false; try { d = document.execCommand('copy'); } catch (e) { d = false; }
      say(d ? 'Copied · คัดลอกแล้ว' : 'Selected: press Ctrl+C · เลือกแล้ว กด Ctrl+C'); if (cb) cb(d);
    });
  }
  $('copy').addEventListener('click', function () { copyAnswers(); });
  var mbc = $('mb-copy');
  if (mbc) { var mbo = mbc.innerHTML; mbc.addEventListener('click', function () { copyAnswers(function (ok) { if (!ok) go($('review')); mbc.textContent = ok ? 'Copied · คัดลอกแล้ว' : 'See text · ดูข้อความ'; setTimeout(function () { mbc.innerHTML = mbo; }, 1800); }); }); }
  var clr = $('clear'), clt = $('clear-t'), orig = clt ? clt.innerHTML : '', armed = false, at;
  function disarm() { armed = false; if (clr) clr.classList.remove('armed'); if (clt) clt.innerHTML = orig; }
  if (clr) clr.addEventListener('click', function () {
    if (!armed) { armed = true; clr.classList.add('armed'); if (clt) clt.textContent = 'Press again to clear · กดอีกครั้งเพื่อล้าง'; at = setTimeout(disarm, 4000); return; }
    clearTimeout(at); disarm();
    decs.forEach(function (a) {
      all('input[type=radio]', a).forEach(function (r) { r.checked = false; });
      var t = a.querySelector('textarea[data-note]');
      if (t) { t.value = ''; t.style.height = ''; var lab = t.closest('.note'); if (lab) lab.hidden = true; }
      var nb = a.querySelector('.addnote'); if (nb) nb.hidden = false;
    });
    if (window.__looksClear) window.__looksClear();
    upd(); say('Cleared · ล้างแล้ว');
  });
  all('.cpy').forEach(function (b) {
    var o = b.innerHTML;
    b.addEventListener('click', function () {
      function done(t) { b.textContent = t; setTimeout(function () { b.innerHTML = o; }, 1800); }
      clip(b.dataset.copy, function () { done('Copied · คัดลอกแล้ว'); }, function () { done(b.dataset.copy); });
    });
  });
  // captions + thumbnails
  all('.capmore').forEach(function (b) {
    b.addEventListener('click', function () { var f = b.closest('figcaption'), o = f.classList.toggle('open'); b.setAttribute('aria-expanded', String(o)); if (!o) measureCaps(f.closest('.dec')); });
  });
  decs.forEach(function (a) {
    var hero = a.querySelector('.hf .zoom'); if (!hero) return;
    var him = hero.querySelector('img'), th = all('.thumb', a), f = a.querySelector('.hf figcaption');
    th.forEach(function (t) {
      var ti = t.querySelector('img'), ph = t.querySelector('[data-same]'); if (ph) { ti = document.createElement('img'); ti.alt = ''; ti.decoding = 'async'; ti.src = him.src; t.replaceChild(ti, ph); }
      t.addEventListener('click', function () {
        him.src = ti.src; him.alt = t.dataset.capEn;
        hero.dataset.i = t.dataset.i; hero.dataset.capEn = t.dataset.capEn; hero.dataset.capTh = t.dataset.capTh;
        hero.setAttribute('aria-label', t.dataset.zl); hero.querySelector('.zc').textContent = (+t.dataset.i + 1) + '/' + th.length;
        f.querySelector('.en').textContent = t.dataset.capEn; f.querySelector('.th').textContent = t.dataset.capTh;
        f.classList.remove('open'); var cm = f.querySelector('.capmore'); if (cm) cm.setAttribute('aria-expanded', 'false');
        th.forEach(function (x) { x.setAttribute('aria-pressed', String(x === t)); });
        measureCaps(a);
      });
    });
  });
  // picture viewer
  var wrap = $('big-wrap'), cur = [], ci = 0, pv = $('big-prev'), nv = $('big-next');
  function vshow() {
    var b = cur[ci], im = b.querySelector('img'), x = new Image();
    x.src = im.src; x.alt = b.dataset.capEn || im.alt; wrap.textContent = ''; wrap.append(x);
    $('cap-en').textContent = b.dataset.capEn; $('cap-th').textContent = b.dataset.capTh;
    $('big-n').textContent = (ci + 1) + ' / ' + cur.length;
    pv.disabled = nv.disabled = cur.length < 2;
  }
  function vstep(d) { if (cur.length < 2) return; ci = (ci + d + cur.length) % cur.length; vshow(); }
  all('.hf .zoom').forEach(function (h) {
    h.addEventListener('click', function () { var th = all('.thumb', h.closest('.dec')); cur = th.length ? th : [h]; ci = th.length ? (+h.dataset.i || 0) : 0; vshow(); dlg.showModal(); $('big-close').focus(); });
  });
  pv.addEventListener('click', function () { vstep(-1); });
  nv.addEventListener('click', function () { vstep(1); });
  $('big-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') vstep(-1); if (e.key === 'ArrowRight') vstep(1); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { wrap.textContent = ''; });
}
