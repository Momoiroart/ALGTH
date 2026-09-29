import { execFile, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { parseLocalStatus, safeLocalUrl } from './local-config.mjs';
import { assertDemoTarget, DemoTargetError, supabaseCliArgs, supabaseCliEnv } from './demo-target.mjs';

// Browser tests never create accounts or write data in the owner's hosted project.
const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const cli = fileURLToPath(new URL('./dist/supabase.js', `file:///${require.resolve('supabase/package.json').replaceAll('\\', '/')}`));
try {
  const environment = { ...process.env, SUPABASE_TELEMETRY_DISABLED: '1' };
  const pathKey = Object.keys(environment).find(key => key.toLowerCase() === 'path') || 'PATH';
  if (process.platform === 'win32') environment[pathKey] = `C:\\Program Files\\Docker\\Docker\\resources\\bin;${environment[pathKey] || ''}`;
  // The CLI gets an explicit workdir and no SUPABASE_ variable, so it reports the stack config.toml names.
  const { stdout } = await promisify(execFile)(process.execPath, [cli, ...supabaseCliArgs(['status', '-o', 'json'])], { cwd: root, env: supabaseCliEnv(environment), maxBuffer: 1_000_000 });
  const status = parseLocalStatus(stdout);
  const key = status.PUBLISHABLE_KEY || status.ANON_KEY;
  if (typeof key !== 'string' || !key) throw new Error('No local public key');
  for (const name of Object.keys(environment)) if (name.startsWith('VITE_')) delete environment[name];
  // Every Playwright config (tests, workflow, review packs) serves the app through here: refuse a database with the
  // real-data marker, or an API or DB port that is not the demo stack's (DATA_RULES rule 9).
  assertDemoTarget({ apiUrl: status.API_URL });
  environment.VITE_SUPABASE_URL = safeLocalUrl(status.API_URL);
  environment.VITE_SUPABASE_PUBLISHABLE_KEY = key;
  const vite = require.resolve('vite/package.json', { paths: [fileURLToPath(new URL('../apps/web/', import.meta.url))] }).replace(/package\.json$/, 'bin/vite.js');
  const child = spawn(process.execPath, [vite, '--host', '127.0.0.1', '--port', String(Number(process.env.PW_PORT || 5176)), '--strictPort'], { cwd: fileURLToPath(new URL('../apps/web/', import.meta.url)), env: environment, stdio: 'inherit', windowsHide: true });
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
  child.on('exit', code => process.exit(code ?? 1));
} catch (error) {
  if (error instanceof DemoTargetError) console.error(error.message);
  else console.error('Cannot start isolated browser tests. Start the local Supabase stack first. No credentials were logged.');
  process.exitCode = 1;
}
