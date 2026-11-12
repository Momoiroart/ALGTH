// Merges the motion notes written per batch (raw/rb-notes/batch-N.json) into reactbits-motion.json
// and checks every note against the measured inventory and the source files it quotes.
// Usage: node reactbits-motion.mjs
// Local files only: no network request is made. Source files in the clone are read as text, nothing is executed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const notesDir = path.join(here, 'raw', 'rb-notes');
const clone = path.join(here, 'raw', 'reactbits-src');
const inventory = JSON.parse(fs.readFileSync(path.join(here, 'reactbits-inventory.json'), 'utf8'));

const TRIGGERS = ['load', 'in-view', 'hover', 'pointer-move', 'click', 'press-hold', 'drag', 'scroll', 'state-change', 'typing', 'continuous'];
const TECHNIQUES = ['css', 'gsap', 'motion', 'raf-dom', 'canvas2d', 'webgl', 'three', 'svg'];
const USE_FOR = ['student-workspace', 'class-wizard', 'sign-in', 'parent-invite', 'dashboard', 'feedback-success', 'loading', 'navigation', 'marketing-only'];
const KEYS = ['category', 'name', 'sheetOpened', 'shows', 'trigger', 'alsoTriggers', 'loops', 'technique', 'timing', 'mainProps', 'reducedMotion', 'disagreesWithMeasured', 'portWork', 'useFor', 'risk'];

const notes = new Map();
const problems = [];
const flag = (name, text) => problems.push(`${name}: ${text}`);

for (let b = 1; b <= 8; b += 1) {
  const file = path.join(notesDir, `batch-${b}.json`);
  if (!fs.existsSync(file)) {
    flag(`batch-${b}`, 'notes file missing');
    continue;
  }
  let rows;
  try {
    rows = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    flag(`batch-${b}`, `not valid JSON (${String(error.message).slice(0, 80)})`);
    continue;
  }
  for (const row of rows) {
    const id = `${row.category}/${row.name}`;
    if (notes.has(id)) flag(id, 'written twice');
    notes.set(id, row);
  }
}

// A timing note quotes "File.tsx:12" or "File.tsx:12-18". Check that the file is one of the component's
// files and that the line exists in it.
const lineCount = new Map();
const linesOf = (file) => {
  if (!lineCount.has(file)) {
    lineCount.set(file, fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').length : -1);
  }
  return lineCount.get(file);
};

const items = [];
for (const it of inventory.items) {
  const id = `${it.category}/${it.name}`;
  const n = notes.get(id);
  if (!n) {
    flag(id, 'no note');
    continue;
  }
  notes.delete(id);
  for (const k of KEYS) if (!(k in n)) flag(id, `key "${k}" missing`);
  if (n.sheetOpened !== true) flag(id, 'sheet picture was not opened');
  if (!TRIGGERS.includes(n.trigger)) flag(id, `trigger "${n.trigger}" not in the list`);
  for (const t of n.alsoTriggers || []) if (!TRIGGERS.includes(t)) flag(id, `alsoTriggers "${t}" not in the list`);
  if (!TECHNIQUES.includes(n.technique)) flag(id, `technique "${n.technique}" not in the list`);
  for (const u of n.useFor || []) if (!USE_FOR.includes(u)) flag(id, `useFor "${u}" not in the list`);
  if (!/^(low|medium|high)\b/.test(String(n.risk || ''))) flag(id, `risk "${n.risk}" has no level`);
  if (typeof n.shows !== 'string' || n.shows.length < 20) flag(id, '"shows" is empty or too short');
  if (typeof n.timing !== 'string' || n.timing.length < 8) flag(id, '"timing" is empty');

  // Against the measured facts.
  // The technique list has no WebGPU value: a WebGPU piece is noted as "webgl", the nearest one.
  const drawsGl = n.technique === 'webgl' || n.technique === 'three';
  const measuredGpu = Boolean(it.webgl || it.webgpu);
  if (drawsGl !== measuredGpu) flag(id, `technique "${n.technique}" but measured webgl is ${it.webgl} and webgpu is ${Boolean(it.webgpu)}`);
  const noteRm = n.reducedMotion === 'yes';
  if (noteRm !== it.hasReducedMotion) flag(id, `reducedMotion "${n.reducedMotion}" but measured hasReducedMotion is ${it.hasReducedMotion}`);
  if (n.technique === 'motion' && !it.packages.some((p) => p === 'motion' || p.startsWith('motion/'))) {
    flag(id, 'technique "motion" but the motion package is not imported');
  }
  if (n.technique === 'gsap' && !it.packages.some((p) => p === 'gsap' || p.startsWith('gsap/') || p === '@gsap/react')) {
    flag(id, 'technique "gsap" but gsap is not imported');
  }
  if (it.fit !== 'in stack' && /^none\b/i.test(String(n.portWork || ''))) flag(id, `portWork "none" but measured fit is "${it.fit}"`);
  if (drawsGl && /^low\b/.test(String(n.risk || ''))) flag(id, 'risk "low" on a WebGL piece');

  // Against the source: every quoted file:line must exist.
  const refs = [...String(n.timing || '').matchAll(/([A-Za-z0-9_.-]+\.(?:tsx|ts|css|jsx|js)):(\d+)(?:\s*[-–]\s*(\d+))?/g)];
  let badRefs = 0;
  for (const [, fileName, from, to] of refs) {
    const candidates = [
      path.join(clone, it.path, fileName),
      path.join(clone, 'src', 'demo', it.category, fileName),
      path.join(clone, 'src', 'constants', 'code', it.category, fileName)
    ];
    const found = candidates.find((c) => linesOf(c) > 0);
    const last = Number(to || from);
    if (!found) {
      badRefs += 1;
      flag(id, `timing quotes ${fileName}, which is not a file of this component`);
    } else if (last > linesOf(found)) {
      badRefs += 1;
      flag(id, `timing quotes ${fileName}:${last}, but the file has ${linesOf(found)} lines`);
    }
  }

  items.push({
    category: it.category,
    name: it.name,
    shows: n.shows,
    trigger: n.trigger,
    alsoTriggers: n.alsoTriggers || [],
    loops: Boolean(n.loops),
    technique: n.technique,
    timing: n.timing,
    timingRefs: refs.length,
    timingRefsBad: badRefs,
    mainProps: n.mainProps || [],
    reducedMotion: n.reducedMotion,
    portWork: n.portWork,
    useFor: n.useFor || [],
    risk: n.risk,
    disagreesWithMeasured: n.disagreesWithMeasured || ''
  });
}
for (const id of notes.keys()) flag(id, 'note for a component that is not in the inventory');

const tally = (key) => {
  const out = {};
  for (const r of items) for (const v of [].concat(r[key])) out[v] = (out[v] || 0) + 1;
  return Object.fromEntries(Object.entries(out).sort((a, b) => b[1] - a[1]));
};
const byRisk = () => {
  const o = {};
  for (const r of items) {
    const level = String(r.risk).split(':')[0].trim();
    o[level] = (o[level] || 0) + 1;
  }
  return o;
};
const out = {
  note: 'Motion notes on the React Bits components, written by Relief and helpers from the official preview clips and the source in the local study clone. Our own words; the timing field quotes short default values with their file and line so each one can be looked up. Study notes, not measured facts: the measured facts are in reactbits-inventory.json and reactbits-clips.json, and a piece is re-read at the source before it is ported.',
  source: inventory.source,
  licence: inventory.licence,
  head: inventory.head,
  summary: {
    total: inventory.items.length,
    withNote: items.length,
    withSourceLineInTiming: items.filter((r) => r.timingRefs > 0).length,
    noSourceLineInTiming: items.filter((r) => r.timingRefs === 0).length,
    byTrigger: tally('trigger'),
    byTechnique: tally('technique'),
    loops: items.filter((r) => r.loops).length,
    byRisk: byRisk(),
    byUseFor: tally('useFor'),
    openProblems: problems.length
  },
  items
};
fs.writeFileSync(path.join(here, 'reactbits-motion.json'), `${JSON.stringify(out, null, 1)}\n`);
console.log(JSON.stringify(out.summary, null, 1));
console.log(`\nproblems: ${problems.length}`);
for (const p of problems) console.log(` - ${p}`);
