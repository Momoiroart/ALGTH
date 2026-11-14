import { execFile, spawn } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { parseLocalStatus, safeLocalUrl } from './local-config.mjs';
import { assertDemoTarget, DemoTargetError, supabaseCliArgs, supabaseCliEnv } from './demo-target.mjs';
import { headersFor } from './cloud-build.mjs';

// Relief hotfix gate (1 Nov): the local tests ran the Vite dev server, which sends no CSP, so the hosted site's CSP
// (no eval) broke Blockly and Scratch Run/Check unseen. This serves a production build of the working tree for the
// local demo stack with the hosted headers from cloud-build.mjs headersFor(), the connect-src pointed at the local API.
// Same demo-target checks as local-test-server.mjs. The build goes to the system temp folder (D: is nearly full).
// Usage: Playwright's webServer (playwright.csp.config.ts) on PW_PORT (default 5178); CSP_REUSE=1 serves the last build.
const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const web = fileURLToPath(new URL('../apps/web/', import.meta.url));
// An isolated gate may name its own temp build; never accept a path/traversal here.
const buildTag = process.env.CSP_BUILD_TAG || 'algth-csp-dist';
if (!/^[a-z0-9][a-z0-9-]{0,119}$/i.test(buildTag)) throw new Error('Invalid CSP build tag');
const out = join(tmpdir(), buildTag);
const port = Number(process.env.PW_PORT || 5178);
const cli = fileURLToPath(new URL('./dist/supabase.js', `file:///${require.resolve('supabase/package.json').replaceAll('\\', '/')}`));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.map': 'application/json', '.wasm': 'application/wasm',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.mp4': 'video/mp4',
  '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json', '.zip': 'application/zip',
  '.tar': 'application/x-tar', '.whl': 'application/zip', '.data': 'application/octet-stream', '.py': 'text/plain; charset=utf-8' };

/** The hosted _headers' rule for every path, as name/value pairs, with this PC's API in connect-src. */
export function localHeaders(apiUrl) {
  const stand = 'https://aaaaaaaaaaaaaaaaaaaa.supabase.co';
  const api = new URL(apiUrl);
  const lines = headersFor(stand).split('\n');
  const all = [];
  for (const line of lines.slice(1, lines.indexOf('/assets/*'))) {
    const match = /^\s+([A-Za-z-]+): (.*)$/.exec(line);
    // HSTS on a plain-http loopback port is ignored by browsers; leave it out rather than pin 127.0.0.1.
    if (match && match[1] !== 'Strict-Transport-Security') all.push([match[1], match[2]]);
  }
  const csp = all.find(([name]) => name === 'Content-Security-Policy');
  csp[1] = csp[1].replace(`https://${new URL(stand).host} wss://${new URL(stand).host}`, `${api.origin} ws://${api.host}`);
  if (!csp[1].includes(api.origin)) throw new Error('The hosted CSP changed shape; update local-csp-server.mjs.');
  return all;
}

const run = (args, env, cwd) => new Promise((done, fail) => {
  const child = spawn(process.execPath, args, { cwd, env, stdio: 'inherit', windowsHide: true });
  child.on('error', fail);
  child.on('exit', code => (code === 0 ? done() : fail(new Error(`${args[0]} exited ${code}`))));
});

try {
  const environment = { ...process.env, SUPABASE_TELEMETRY_DISABLED: '1' };
  const pathKey = Object.keys(environment).find(key => key.toLowerCase() === 'path') || 'PATH';
  if (process.platform === 'win32') environment[pathKey] = `C:\\Program Files\\Docker\\Docker\\resources\\bin;${environment[pathKey] || ''}`;
  const { stdout } = await promisify(execFile)(process.execPath, [cli, ...supabaseCliArgs(['status', '-o', 'json'])], { cwd: root, env: supabaseCliEnv(environment), maxBuffer: 1_000_000 });
  const status = parseLocalStatus(stdout);
  const key = status.PUBLISHABLE_KEY || status.ANON_KEY;
  if (typeof key !== 'string' || !key) throw new Error('No local public key');
  for (const name of Object.keys(environment)) if (name.startsWith('VITE_')) delete environment[name];
  assertDemoTarget({ apiUrl: status.API_URL });
  environment.VITE_SUPABASE_URL = safeLocalUrl(status.API_URL);
  environment.VITE_SUPABASE_PUBLISHABLE_KEY = key;
  environment.NODE_ENV = 'production';
  const headers = localHeaders(environment.VITE_SUPABASE_URL);
  if (!(process.env.CSP_REUSE === '1' && existsSync(join(out, 'index.html')))) {
    const vite = require.resolve('vite/package.json', { paths: [web] }).replace(/package\.json$/, 'bin/vite.js');
    if (!existsSync(join(web, 'public', 'python'))) await run([fileURLToPath(new URL('../courses/robotics/scripts/prepare-python.mjs', import.meta.url)), 'public/python'], environment, web);
    await run([vite, 'build', '--outDir', out, '--emptyOutDir', '--logLevel', process.env.CSP_LOG || 'warn'], environment, web);
  }
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    let file = normalize(join(out, path));
    if (!file.startsWith(out + sep) && file !== out) { response.writeHead(403).end(); return; }
    // Netlify's _redirects "/* /index.html 200": a path with no file is the app.
    if (!existsSync(file) || statSync(file).isDirectory()) file = join(out, 'index.html');
    const immutable = /^\/(assets|python)\//.test(path);
    response.writeHead(200, Object.fromEntries([...headers, ['Content-Type', TYPES[extname(file).toLowerCase()] || 'application/octet-stream'],
      ['Cache-Control', immutable ? 'public, max-age=31536000, immutable' : 'no-cache']]));
    if (request.method === 'HEAD') { response.end(); return; }
    createReadStream(file).pipe(response);
  });
  server.listen(port, '127.0.0.1', () => console.log(`CSP build served on http://127.0.0.1:${port} (hosted headers, local API)`));
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { server.close(); process.exit(0); });
} catch (error) {
  if (error instanceof DemoTargetError) console.error(error.message);
  else console.error('Cannot serve the CSP build. Start the local Supabase stack first. No credentials were logged.', String(error?.message ?? '').slice(0, 120));
  process.exitCode = 1;
}