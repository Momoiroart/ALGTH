// Captures public design-reference pages for study: tiled pictures, a scroll clip and the page text.
// Usage: node capture.mjs --platform <platform dir with node_modules> [--only id,id] [--profile <dir>] [--headed] [--extra id=url,id=url]
// Sends plain page requests only. Never put project names, accounts or data in a URL here.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args[i + 1];
};
const has = (name) => args.includes(`--${name}`);

const platformDir = arg('platform');
if (!platformDir) {
  console.error('Missing --platform <platform dir>');
  process.exit(2);
}
const require = createRequire(path.join(platformDir, 'package.json'));
const { chromium } = require('@playwright/test');

const here = path.dirname(fileURLToPath(import.meta.url));
const rawDir = path.join(here, 'raw');
const indexPath = path.join(here, 'sources.json');

const SITES = [
  { id: 'getlayers', url: 'https://getlayers.ai/', use: 'layout and section ideas' },
  { id: 'navbar-gallery', url: 'https://www.navbar.gallery/', use: 'top bars and navigation' },
  { id: 'footer-design', url: 'https://www.footer.design/', use: 'footers' },
  { id: 'cta-gallery', url: 'https://www.cta.gallery/', use: 'call-to-action blocks' },
  { id: '404s-design', url: 'https://www.404s.design/', use: 'empty and error states' },
  { id: 'bentogrids', url: 'https://bentogrids.com/', use: 'bento dashboards and cards' },
  { id: 'loadmore', url: 'https://loadmo.re/', use: 'loaders and waiting states' },
  { id: 'wonderlist', url: 'https://wonderlist.design/', use: 'curated product design' },
  { id: 'appshot', url: 'https://appshot.gallery/', use: 'app screens' },
  { id: 'grainient', url: 'https://grainient.supply/', use: 'grain and gradient texture (public pages only)' },
  { id: 'jiro', url: 'https://jiro.build/', use: 'component and motion prompts (public pages)' },
  { id: 'designspells', url: 'https://www.designspells.com/', use: 'micro-interactions and delight' },
  { id: 'refero-styles', url: 'https://styles.refero.design/', use: 'visual styles' },
  { id: 'supahero', url: 'https://www.supahero.io/', use: 'hero sections' },
  { id: 'mobbin', url: 'https://mobbin.com/', use: 'product flows (public pages only)' },
  { id: 'typewolf', url: 'https://www.typewolf.com/', use: 'type pairings' },
  { id: 'reactbits', url: 'https://reactbits.dev/', use: 'licensed motion components' },
  { id: 'lucide', url: 'https://lucide.dev/icons/', use: 'icons' }
];

const extra = (arg('extra') || '')
  .split(',')
  .filter(Boolean)
  .map((pair) => {
    const eq = pair.indexOf('=');
    return { id: pair.slice(0, eq), url: pair.slice(eq + 1), use: 'targeted capture' };
  });

const only = (arg('only') || '').split(',').filter(Boolean);
const targets = [...SITES, ...extra].filter((s) => only.length === 0 || only.includes(s.id) || extra.includes(s));

const VIEWPORT = { width: 1440, height: 900 };
const MAX_TILES = Number(arg('tiles') || 8);
const profile = arg('profile');
const headed = has('headed');

const readIndex = () => {
  try {
    return JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  } catch {
    return { note: 'Index of reference captures. Raw files are local and untracked (raw/).', items: [] };
  }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function captureOne(browserOrContext, site, persistent) {
  const dir = path.join(rawDir, site.id);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) {
    if (/^\d\d\.png$|^scroll\.webm$|^page\.txt$|^links\.txt$|^capture\.json$/.test(f)) fs.rmSync(path.join(dir, f));
  }
  const videoTmp = path.join(dir, '_video');
  const context = persistent
    ? browserOrContext
    : await browserOrContext.newContext({ viewport: VIEWPORT, recordVideo: { dir: videoTmp, size: VIEWPORT } });
  const page = await context.newPage();
  const result = { id: site.id, site: new URL(site.url).hostname, url: site.url, use: site.use, ok: false };
  try {
    const response = await page.goto(site.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await sleep(3500);
    result.status = response ? response.status() : null;
    result.finalUrl = page.url();
    result.title = (await page.title()).slice(0, 160);
    // Some galleries scroll an inner panel, so stop when the picture stops changing, not when scrollY stops.
    let tiles = 0;
    let last = null;
    await page.mouse.move(VIEWPORT.width / 2, VIEWPORT.height / 2);
    for (let i = 0; i < MAX_TILES; i += 1) {
      const shot = await page.screenshot();
      if (last && shot.equals(last)) break;
      last = shot;
      tiles += 1;
      fs.writeFileSync(path.join(dir, `${String(tiles).padStart(2, '0')}.png`), shot);
      await page.mouse.wheel(0, 780);
      await sleep(900);
    }
    const text = await page.evaluate(() => (document.body ? document.body.innerText : ''));
    fs.writeFileSync(path.join(dir, 'page.txt'), text.slice(0, 30000));
    const links = await page.evaluate(() =>
      [...new Set([...document.querySelectorAll('a[href]')].map((a) => a.href).filter((h) => h.startsWith(location.origin)))].slice(0, 200)
    );
    fs.writeFileSync(path.join(dir, 'links.txt'), links.join('\n'));
    result.tiles = tiles;
    result.textChars = text.length;
    result.ok = tiles > 0 && (result.status === null || result.status < 400);
  } catch (error) {
    result.error = String(error && error.message ? error.message : error).split('\n')[0].slice(0, 200);
  }
  const video = persistent ? null : page.video();
  await page.close();
  if (!persistent) {
    await context.close();
    if (video) {
      try {
        const from = await video.path();
        fs.renameSync(from, path.join(dir, 'scroll.webm'));
        result.clip = true;
      } catch {
        result.clip = false;
      }
    }
    fs.rmSync(videoTmp, { recursive: true, force: true });
  }
  result.capturedAt = new Date().toISOString();
  fs.writeFileSync(path.join(dir, 'capture.json'), JSON.stringify(result, null, 2));
  return result;
}

const index = readIndex();
let browser;
let persistentContext;
if (profile) {
  persistentContext = await chromium.launchPersistentContext(profile, { headless: !headed, viewport: VIEWPORT, channel: arg('channel') });
} else {
  browser = await chromium.launch({ headless: !headed });
}

for (const site of targets) {
  const r = await captureOne(persistentContext || browser, site, Boolean(persistentContext));
  index.items = index.items.filter((item) => item.id !== r.id);
  index.items.push({
    id: r.id,
    site: r.site,
    url: r.url,
    finalUrl: r.finalUrl,
    use: r.use,
    capturedAt: r.capturedAt,
    pictures: r.tiles || 0,
    clip: Boolean(r.clip),
    ok: r.ok,
    ...(r.error ? { error: r.error } : {}),
    ...(r.status ? { status: r.status } : {})
  });
  index.items.sort((a, b) => a.id.localeCompare(b.id));
  fs.writeFileSync(indexPath, `${JSON.stringify(index, null, 2)}\n`);
  console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.id} status=${r.status ?? '-'} pictures=${r.tiles || 0} ${r.error || ''}`);
}

if (persistentContext) await persistentContext.close();
if (browser) await browser.close();
