// Lists every free React Bits component in the local study clone with the packages it imports,
// and sorts each one by how it fits our mandated stack. Reads files as text only; runs nothing from the clone.
// Usage: node reactbits-inventory.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, 'raw', 'reactbits-src');
const src = path.join(root, 'src', 'ts-default');
const outPath = path.join(here, 'reactbits-inventory.json');

// Packages already in our stack (apps/web): a piece that needs only these can be adapted with no new dependency.
const IN_STACK = new Set(['react', 'react-dom', 'gsap', 'three', '@react-three/fiber', '@react-three/drei', 'lucide-react']);
// Packages we replace during the port instead of adding.
const PORTABLE = new Set(['motion', 'framer-motion', '@gsap/react', '@hugeicons/react', '@hugeicons/core-free-icons', 'react-icons']);

const DEVICE_APIS = [
  ['camera or microphone (getUserMedia)', /getUserMedia/],
  ['device tilt (deviceorientation)', /DeviceOrientationEvent|deviceorientation/],
  ['device motion (devicemotion)', /DeviceMotionEvent|devicemotion/],
  ['location', /navigator\.geolocation/],
  ['audio (AudioContext)', /AudioContext/],
  ['clipboard', /navigator\.clipboard/],
  ['vibration', /navigator\.vibrate/]
];

const pkgName = (spec) => {
  if (spec.startsWith('.') || spec.startsWith('/')) return null;
  const parts = spec.split('/');
  return spec.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
};

// Resolve the clone's commit by reading git's files as text (no git command is run inside the clone).
const readCommit = () => {
  try {
    const gitDir = path.join(root, '.git');
    const head = fs.readFileSync(path.join(gitDir, 'HEAD'), 'utf8').trim();
    if (!head.startsWith('ref: ')) return head;
    const ref = head.slice(5);
    const loose = path.join(gitDir, ref);
    if (fs.existsSync(loose)) return fs.readFileSync(loose, 'utf8').trim();
    const packed = fs.readFileSync(path.join(gitDir, 'packed-refs'), 'utf8').split('\n').find((l) => l.endsWith(` ${ref}`));
    return packed ? packed.split(' ')[0] : 'unknown';
  } catch {
    return 'unknown';
  }
};
const commit = readCommit();

const items = [];
for (const category of fs.readdirSync(src).sort()) {
  const catDir = path.join(src, category);
  if (!fs.statSync(catDir).isDirectory()) continue;
  for (const name of fs.readdirSync(catDir).sort()) {
    const dir = path.join(catDir, name);
    if (!fs.statSync(dir).isDirectory()) continue;
    const files = fs.readdirSync(dir).filter((f) => /\.(tsx|ts|css)$/.test(f));
    const specs = new Set();
    let lines = 0;
    let gsapPlugins = new Set();
    let webgl = false;
    let webgpu = false;
    let reducedMotion = false;
    const hosts = new Set();
    const deviceApis = new Set();
    let scriptInjection = false;
    for (const f of files) {
      const text = fs.readFileSync(path.join(dir, f), 'utf8');
      lines += text.split('\n').length;
      for (const m of text.matchAll(/from\s+['"]([^'"]+)['"]|import\s+['"]([^'"]+)['"]/g)) {
        const spec = m[1] || m[2];
        if (spec.startsWith('gsap/')) gsapPlugins.add(spec.slice(5));
        const p = pkgName(spec);
        if (p) specs.add(p);
      }
      if (/getContext\(\s*['"]webgl2?['"]|WebGLRenderer|gl_FragColor|precision\s+(highp|mediump)/.test(text)) webgl = true;
      // WebGPU pieces draw through the vgpu package or navigator.gpu, with no WebGL call in their own files.
      if (/from\s+['"]vgpu['"]|navigator\.gpu\b/.test(text)) webgpu = true;
      // Reduced motion is read either from the media query or through the motion package
      // (its useReducedMotion hook, or <MotionConfig reducedMotion="user">).
      if (/prefers-reduced-motion|\buseReducedMotion\b|reducedMotion\s*=\s*['"{]/.test(text)) reducedMotion = true;
      // Outside addresses written in the file (default pictures, fonts, scripts, links). The SVG namespace is not one.
      for (const m of text.matchAll(/https?:\/\/([A-Za-z0-9.-]+)/g)) if (m[1] !== 'www.w3.org') hosts.add(m[1]);
      // Device and sensor paths a children's product must not carry over without a decision.
      for (const [api, re] of DEVICE_APIS) if (re.test(text)) deviceApis.add(api);
      if (/createElement\(\s*['"]script['"]\s*\)/.test(text)) scriptInjection = true;
    }
    const packages = [...specs].sort();
    const outside = packages.filter((p) => !IN_STACK.has(p) && !PORTABLE.has(p));
    const swap = packages.filter((p) => PORTABLE.has(p));
    let fit;
    if (outside.length > 0) fit = 'needs a package outside our stack';
    else if (swap.length > 0) fit = 'port: replace ' + swap.join(', ');
    else fit = 'in stack';
    items.push({
      category,
      name,
      path: `src/ts-default/${category}/${name}`,
      files: files.sort(),
      lines,
      packages,
      gsapPlugins: [...gsapPlugins].sort(),
      outsideStack: outside,
      webgl,
      webgpu,
      hasReducedMotion: reducedMotion,
      outsideHosts: [...hosts].sort(),
      deviceApis: [...deviceApis].sort(),
      scriptInjection,
      fit
    });
  }
}

const count = (pred) => items.filter(pred).length;
const summary = {
  total: items.length,
  byCategory: Object.fromEntries([...new Set(items.map((i) => i.category))].map((c) => [c, count((i) => i.category === c)])),
  inStack: count((i) => i.fit === 'in stack'),
  port: count((i) => i.fit.startsWith('port')),
  outsideStack: count((i) => i.outsideStack.length > 0),
  webgl: count((i) => i.webgl),
  webgpu: count((i) => i.webgpu),
  withReducedMotion: count((i) => i.hasReducedMotion),
  withoutReducedMotion: count((i) => !i.hasReducedMotion),
  withOutsideHost: count((i) => i.outsideHosts.length > 0),
  withDeviceApi: count((i) => i.deviceApis.length > 0),
  withScriptInjection: count((i) => i.scriptInjection)
};

fs.writeFileSync(
  outPath,
  `${JSON.stringify(
    {
      note: 'Inventory of the free React Bits components in the local study clone (raw/reactbits-src, untracked). Names and package lists only; no source is copied here.',
      source: 'https://github.com/DavidHDev/react-bits',
      licence: 'MIT + Commons Clause License Condition v1.0 (see raw/reactbits-src/LICENSE.md)',
      head: commit,
      summary,
      items
    },
    null,
    2
  )}\n`
);
console.log(JSON.stringify(summary, null, 2));
const outsidePkgs = {};
for (const i of items) for (const p of i.outsideStack) outsidePkgs[p] = (outsidePkgs[p] || 0) + 1;
console.log('outside-stack packages:', JSON.stringify(outsidePkgs));
