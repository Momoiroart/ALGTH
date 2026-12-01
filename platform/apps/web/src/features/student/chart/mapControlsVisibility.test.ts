import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('does not hide the ready 3D map camera controls at tablet container widths', () => {
  const css = readFileSync(new URL('./course-sea.css', import.meta.url), 'utf8');
  expect(css).not.toMatch(/@container\s+kit-map\s*\(max-width:\s*640px\)\s*\{\s*\.course-sea-tools\s+\.voyage-camera-controls\s*\{\s*display:\s*none/);
});
