import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '../../shell/themeColors';

// Relief 27 October 2026 23:44: in dark mode the import ask panel read 1.01:1 and the ready line 1.95:1,
// because the shared fits/look tokens kept their light values. The admin frame now sets dark ones.
const css = readFileSync(new URL('./workspace.css', import.meta.url), 'utf8');
const dark = Object.fromEntries([.../:root\[data-theme=dark\] \.admin-v2-frame \{([^}]*)\}/.exec(css)![1].matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})/g)].map(m => [m[1], m[2]]));

describe('admin workspace dark tones', () => {
  it('fits and look text reach 4.5:1 on the page, the surface and their own soft panel; ink reads on both panels', () => {
    for (const tone of ['--color-fits', '--color-look']) for (const ground of ['--color-background', '--color-surface', '--color-fits-bg', '--color-look-bg'])
      expect(contrast(dark[tone], dark[ground]), `${tone} on ${ground}`).toBeGreaterThanOrEqual(4.5);
    for (const ground of ['--color-fits-bg', '--color-look-bg']) for (const text of ['--color-ink', '--color-muted'])
      expect(contrast(dark[text], dark[ground]), `${text} on ${ground}`).toBeGreaterThanOrEqual(4.5);
  });
  it('danger and saved read on the page, the surface and their own soft panel; ink reads on the danger, saved and tag panels (gate 2dbc910e G)', () => {
    for (const [tone, soft] of [['--color-danger', '--color-danger-soft'], ['--color-saved', '--color-saved-bg']])
      for (const ground of ['--color-background', '--color-surface', soft])
        expect(contrast(dark[tone], dark[ground]), `${tone} on ${ground}`).toBeGreaterThanOrEqual(4.5);
    for (const ground of ['--color-danger-soft', '--color-saved-bg', '--color-tag'])
      expect(contrast(dark['--color-ink'], dark[ground]), `ink on ${ground}`).toBeGreaterThanOrEqual(4.5);
  });
  it('the class wizard sheet sets no colours of its own', () => {
    expect(readFileSync(new URL('./class-wizard.css', import.meta.url), 'utf8')).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });
});
