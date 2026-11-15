// P4 kit, KIT_GATE Lock 2.3 + Lock 1.6 measurements on the kit page (no sign-in, no writes).
// 1. Thai text in the P4 pieces ("Ours" column only): font family, line height / font size, letter spacing, from computed
//    styles. Headings (h1-h6, legend) need 1.35 or more; body text 1.65 to 1.80 (never under 1.5); no negative spacing.
// 2. Reduced motion: the same page with prefers-reduced-motion: reduce; every animation and transition in the P4 pieces
//    must be 0.01 s or less, or touch only opacity.
// Usage: node thai.mjs [port]  -> shots/thai-motion-r5.json
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire('D:/prototype1/platform/package.json');
const { chromium } = require('@playwright/test');
const port = process.argv[2] ?? '5175';
const OUT = 'D:/prototype1/.worktrees/claude-t1-map/.impeccable/critique/P4-kit/capture/shots/thai-motion-r5.json';
const browser = await chromium.launch();

const thaiPage = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await thaiPage.goto(`http://127.0.0.1:${port}/kit.html?lang=th`);
await thaiPage.waitForTimeout(2500);
await thaiPage.evaluate(() => document.fonts.ready);
const thai = await thaiPage.evaluate(() => {
  const rows = [];
  for (const ours of document.querySelectorAll('.kp-piece[id^="p4"] .kp-ours')) {
    const walker = document.createTreeWalker(ours, NodeFilter.SHOW_TEXT);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      const text = t.textContent.trim(); const node = t.parentElement;
      if (!text || !/[\u0E00-\u0E7F]/.test(text) || !node || node.closest('.kit-sr')) continue;
      const r = node.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
      const s = getComputedStyle(node);
      const kind = node.closest('h1,h2,h3,h4,h5,h6,legend') ? 'heading' : node.closest('button,a,label,[role=radio],[role=checkbox]') ? 'control' : 'body';
      const lh = s.lineHeight === 'normal' ? null : +(parseFloat(s.lineHeight) / parseFloat(s.fontSize)).toFixed(3);
      rows.push({ piece: node.closest('.kp-piece').id, kind, text: text.slice(0, 30), size: parseFloat(s.fontSize), lh, spacing: s.letterSpacing, font: s.fontFamily.split(',')[0].replace(/"/g, '').trim() });
    }
  }
  return rows;
});
const by = kind => thai.filter(r => r.kind === kind);
const range = list => list.length ? { n: list.length, min: Math.min(...list.map(r => r.lh ?? 0)), max: Math.max(...list.map(r => r.lh ?? 0)) } : { n: 0 };
const fonts = [...new Set(thai.map(r => r.font))];
const negative = thai.filter(r => r.spacing !== 'normal' && parseFloat(r.spacing) < 0);
const normalLh = thai.filter(r => r.lh === null);
const headingLow = by('heading').filter(r => r.lh < 1.35);
const bodyOut = by('body').filter(r => r.lh < 1.65 || r.lh > 1.8);
const controlLow = by('control').filter(r => r.lh < 1.5);

const motionPage = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })).newPage();
await motionPage.goto(`http://127.0.0.1:${port}/kit.html?lang=en`);
await motionPage.waitForTimeout(2500);
const moving = await motionPage.evaluate(() => {
  const secs = v => v.split(',').map(x => x.trim().endsWith('ms') ? parseFloat(x) / 1000 : parseFloat(x));
  const out = [];
  for (const el of document.querySelectorAll('.kp-piece[id^="p4"] .kp-ours *')) {
    const s = getComputedStyle(el); const cls = String(el.className?.baseVal ?? el.className).split(' ')[0];
    const anim = s.animationName !== 'none' && Math.max(...secs(s.animationDuration)) > 0.011;
    // A colour change is a fade, not movement; only geometry (transform, size, place) counts as moving.
    const props = s.transitionProperty.split(',').map(x => x.trim());
    const fade = new Set(['opacity', 'background-color', 'border-color', 'color', 'outline-color', 'box-shadow']);
    const tr = Math.max(...secs(s.transitionDuration)) > 0.011 && props.some(p => !fade.has(p));
    if (anim || tr) out.push({ el: `${el.tagName.toLowerCase()}.${cls}`, animation: anim ? `${s.animationName} ${s.animationDuration}` : '', transition: tr ? `${s.transitionProperty} ${s.transitionDuration}` : '' });
  }
  return out;
});
// The transform transition on buttons only matters if a press still moves: hold one down and read its transform.
const button = motionPage.locator('.kp-piece[id^="p4"] .kp-ours button.kit-wz-btn:not(:disabled)').first();
await button.scrollIntoViewIfNeeded();
const box = await button.boundingBox();
await motionPage.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await motionPage.mouse.down();
await motionPage.waitForTimeout(300);
const pressedTransform = await button.evaluate(el => getComputedStyle(el).transform);
await motionPage.mouse.up();
const animations = moving.filter(m => m.animation).length;
await browser.close();

const result = {
  thai: { fonts, heading: range(by('heading')), body: range(by('body')), control: range(by('control')), lineHeightNormal: normalLh.length, negativeSpacing: negative.length, headingUnder135: headingLow, bodyOutside165to180: bodyOut, controlUnder150: controlLow },
  reducedMotion: { animationsRunning: animations, transitionsOnGeometry: moving.length - animations, pressedButtonTransform: pressedTransform, list: moving.slice(0, 40) },
};
console.log(`reduced motion: animations ${animations}, geometry transitions ${moving.length - animations}, pressed button transform ${pressedTransform}`);
writeFileSync(OUT, JSON.stringify(result, null, 2));
console.log(JSON.stringify({ fonts, heading: result.thai.heading, body: result.thai.body, control: result.thai.control, normal: normalLh.length, negative: negative.length, headingLow: headingLow.length, bodyOut: bodyOut.length, controlLow: controlLow.length, moving: moving.length }));
for (const r of [...bodyOut, ...headingLow, ...controlLow].slice(0, 15)) console.log(JSON.stringify(r));
for (const m of moving.slice(0, 15)) console.log(JSON.stringify(m));
