// Opens a normal browser window on a reference site so the Owner can sign in themself.
// The session stays in a local browser profile outside the repo. No agent types or stores a password.
// Usage: node login-window.mjs --platform <platform dir> --url https://jiro.build/ --profile <profile dir>
// Close the window when signed in; the script then exits.
import path from 'node:path';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args[i + 1];
};
const platformDir = arg('platform');
const url = arg('url');
const profile = arg('profile');
if (!platformDir || !url || !profile) {
  console.error('Need --platform, --url and --profile');
  process.exit(2);
}
const require = createRequire(path.join(platformDir, 'package.json'));
const { chromium } = require('@playwright/test');

const options = {
  headless: false,
  viewport: null,
  ignoreDefaultArgs: ['--enable-automation'],
  args: ['--disable-blink-features=AutomationControlled', '--start-maximized']
};

let context;
let used = 'bundled chromium';
for (const channel of ['msedge', 'chrome', undefined]) {
  try {
    context = await chromium.launchPersistentContext(profile, channel ? { ...options, channel } : options);
    used = channel || used;
    break;
  } catch (error) {
    console.log(`could not start ${channel || 'bundled chromium'}: ${String(error.message).split('\n')[0]}`);
  }
}
if (!context) process.exit(1);
console.log(`window open with ${used}`);
const page = context.pages()[0] || (await context.newPage());
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch((error) => console.log(`open failed: ${error.message.split('\n')[0]}`));
await new Promise((resolve) => context.on('close', resolve));
console.log('window closed; session kept in the profile');
