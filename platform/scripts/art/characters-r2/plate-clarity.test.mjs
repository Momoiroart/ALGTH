// The sign-in plate is the only picture of the friend in calm and Lite. Fog must not wash the friend out of it.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const plates = fileURLToPath(new URL('../../../apps/web/src/features/auth/journey/assets/signin-islands/', import.meta.url));
// Centre-crop luminance spread and mean saturation (0-255), measured with Pillow on the delivered WebP.
const stats = friend => JSON.parse(execFileSync('python', ['-c', `
import json, sys
from PIL import Image, ImageStat
img = Image.open(sys.argv[1]).convert('RGB'); w, h = img.size
c = img.crop((int(w*.2), int(h*.2), int(w*.8), int(h*.8)))
print(json.dumps({'lumSd': ImageStat.Stat(c.convert('L')).stddev[0], 'sat': ImageStat.Stat(c.convert('HSV').split()[1]).mean[0]}))
`, `${plates}${friend}.webp`], { encoding: 'utf8' }));

it.each(['wun', 'tumtum', 'tao', 'mok'])('%s sign-in plate keeps the friend clear of fog wash', friend => {
  const { lumSd, sat } = stats(friend);
  // Clear plates measure 16.9-29.4 spread and 49.9-64.0 saturation; the fog-washed Mok plate measured 12.6 and 32.5.
  expect(lumSd, `${friend} luminance spread`).toBeGreaterThan(15);
  expect(sat, `${friend} saturation`).toBeGreaterThan(42);
});
