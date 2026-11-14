import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BLOCKLY_MEDIA } from './BlockView.tsx';

// HOTFIX-E: the site's content security policy refuses Blockly's default media (static.blockly.com), so the trash can and
// zoom pictures did not load. The web app serves a copy of the installed Blockly's media folder instead.
const served = fileURLToPath(new URL('../../../../apps/web/public/blockly-media/', import.meta.url));
const installed = fileURLToPath(new URL('../../node_modules/blockly/media/', import.meta.url));
const source = (name: string) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8');
// A Windows checkout gives the text pictures CRLF line ends (core.autocrlf); a browser reads them the same
const content = (path: string) => (path.endsWith('.svg') ? Buffer.from(readFileSync(path, 'utf8').replace(/\r\n/g, '\n')) : readFileSync(path));

describe('Blockly media comes from the site', () => {
  it('serves the same files as the installed Blockly (copy blockly/media again after an upgrade)', () => {
    const names = readdirSync(installed).sort();
    expect(names).toContain('sprites.svg');
    expect(readdirSync(served).sort()).toEqual(names);
    for (const name of names) expect(content(join(served, name)).equals(content(join(installed, name))), name).toBe(true);
  });

  it('gives every workspace the served media path', () => {
    expect(BLOCKLY_MEDIA).toBe('/blockly-media/');
    for (const name of ['engine.tsx', 'BlockView.tsx']) {
      const code = source(name);
      expect(code.match(/Blockly\.inject\(/g)?.length, name).toBeGreaterThan(0);
      expect(code.match(/Blockly\.inject\(/g)?.length, name).toBe(code.match(/media: BLOCKLY_MEDIA/g)?.length);
      expect(code, name).not.toMatch(/static\.blockly\.com/);
    }
  });
});
