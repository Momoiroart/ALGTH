// Relief dark-mode contrast audit (browser side). Measures every visible text run against the colours painted behind it.
// Text that is not large needs 4.5:1, and large text (24 px, or 18.66 px bold) needs 3:1. It also measures SVG text (Blockly) against the block shape behind it.
// It only reads computed styles, never form values.
window.__reliefContrast = function () {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = s => { if (!s || s === 'transparent' || s === 'none') return [0, 0, 0, 0]; cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = s; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (t, b) => [0, 1, 2].map(i => t[i] * t[3] + b[i] * (1 - t[3]));
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = c => '#' + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const COLOR = /(rgba?|hsla?|oklch|oklab|lab|lch|color|color-mix)\((?:[^()]|\([^()]*\))*\)|#[0-9a-f]{3,8}\b/gi;
  const label = el => { const c = e => (e.getAttribute && (e.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(k => '.' + k).join('')) || ''; const p = el.parentElement, g = p && p.parentElement; return [g, p, el].filter(Boolean).map(e => e.tagName.toLowerCase() + c(e)).join(' > '); };
  const bgFor = el => {
    const chain = []; for (let e = el; e && e.nodeType === 1; e = e.parentElement) chain.unshift(e);
    let bases = [[255, 255, 255]]; let img = false;
    for (const e of chain) {
      const cs = getComputedStyle(e); if (e instanceof SVGElement && e.tagName.toLowerCase() !== 'svg') continue;
      const bc = rgba(cs.backgroundColor); if (bc[3] > 0) bases = bases.map(b => over(bc, b));
      const bi = cs.backgroundImage; if (bi && bi !== 'none') {
        if (/url\(/.test(bi)) img = true;
        const stops = (bi.match(COLOR) || []).map(rgba).filter(c => c[3] > 0);
        if (stops.length) bases = bases.flatMap(b => stops.map(s => over(s, b))).slice(0, 24);
      }
    }
    return { bases, img };
  };
  const svgBg = t => {
    for (let g = t.parentNode; g && g.tagName && g.tagName.toLowerCase() !== 'svg'; g = g.parentNode) {
      const shape = [...g.children].find(k => /^(rect|path|circle|ellipse|polygon)$/.test(k.tagName.toLowerCase()) && rgba(getComputedStyle(k).fill)[3] > 0.5);
      if (shape) { const f = rgba(getComputedStyle(shape).fill); const under = bgFor(t.ownerSVGElement || t).bases[0]; return { bases: [over(f, under)], img: false, svg: true }; }
    }
    return { ...bgFor(t.ownerSVGElement || t), svg: true };
  };
  const opac = el => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity || '1'); return o; };
  document.querySelectorAll('[data-relief-c],[data-relief-m]').forEach(e => { e.removeAttribute('data-relief-c'); e.removeAttribute('data-relief-m'); });
  const out = new Map(); let measured = 0; const all = []; const seenAll = new Set();
  const visit = (el, isSvg) => {
    const r = el.getBoundingClientRect(); if (r.width <= 1 || r.height <= 1) return;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return;
    if (el.closest('[disabled],[aria-disabled="true"],input[type=password]')) return;
    const o = opac(el); if (o < 0.15) return;
    const txt = isSvg ? el.textContent : [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ');
    const text = txt.replace(/\s+/g, ' ').trim(); if (!text || !/[\p{L}\p{N}]/u.test(text)) return;
    const fg0 = rgba(isSvg ? cs.fill : cs.color); const { bases, img, svg } = isSvg ? svgBg(el) : bgFor(el);
    const size = parseFloat(cs.fontSize); const bold = parseInt(cs.fontWeight, 10) >= 700; const large = size >= 24 || (size >= 18.66 && bold);
    let worst = Infinity, fgw = null, bgw = null;
    for (const b of bases) { const f = over([fg0[0], fg0[1], fg0[2], fg0[3] * o], b); const k = ratio(f, b); if (k < worst) { worst = k; fgw = f; bgw = b; } }
    measured++;
    const need = large ? 3 : 4.5;
    const k2 = label(el) + '|' + text.slice(0, 24); if (!seenAll.has(k2) && all.length < 400) { seenAll.add(k2); el.setAttribute('data-relief-m', String(all.length)); all.push({ m: all.length, sel: label(el), text: text.slice(0, 48), ratio: Math.round(worst * 100) / 100, need, svg: !!svg }); }
    if (worst >= need) return;
    const key = label(el) + '|' + hex(fgw) + '|' + hex(bgw);
    const prev = out.get(key); if (prev) { prev.count++; return; }
    const id = String(out.size + 1); el.setAttribute('data-relief-c', id);
    out.set(key, { id, sel: label(el), text: text.slice(0, 48), ratio: Math.round(worst * 100) / 100, need, fg: hex(fgw), bg: hex(bgw), px: Math.round(size * 10) / 10, bold, img, svg: !!svg, box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], count: 1 });
  };
  document.querySelectorAll('body *').forEach(el => { const t = el.tagName.toLowerCase(); if (el instanceof SVGElement) { if (t === 'text') visit(el, true); } else if (!/^(script|style|noscript|template|option)$/.test(t)) visit(el, false); });
  return { theme: document.documentElement.dataset.theme || null, measured, all, fails: [...out.values()].sort((a, b) => a.ratio - b.ratio) };
};