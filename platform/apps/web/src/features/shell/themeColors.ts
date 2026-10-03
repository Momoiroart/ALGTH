// A child's favourite colour becomes the app's primary colour. Buttons put text on it, and it is
// used as text on the surface, the page background and its own soft tint, so it must reach WCAG AA
// (4.5:1) against all of them. Keep as much of the child's colour as possible: mix it toward navy
// (light mode) or white (dark mode) only as far as needed.
const NAVY = '#15213a';
const WHITE = '#ffffff';
const TARGET = 4.6; // a little above 4.5 so rounding never lands below AA
const SURFACES = { light: { surface: '#ffffff', background: '#f7f8fc' }, dark: { surface: '#20283b', background: '#151b2b' } };
/** The colours a child can pick in one tap (ThemePreferences); tests check each of them, light and dark. */
export const themePresets = [{ color: '#663bc4', name: 'purple' }, { color: '#126b83', name: 'ocean' }, { color: '#943a63', name: 'berry' }, { color: '#327451', name: 'forest' }] as const;

type Rgb = [number, number, number];
const toRgb = (hex: string): Rgb => [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16)) as Rgb;
const toHex = (rgb: Rgb) => `#${rgb.map(value => Math.round(value).toString(16).padStart(2, '0')).join('')}`;
/** Same as CSS color-mix(in srgb, a share%, b). */
export const mix = (a: string, b: string, share: number) => { const x = toRgb(a); const y = toRgb(b); return toHex(x.map((value, i) => value * share + y[i] * (1 - share)) as Rgb); };
export function luminance(hex: string) {
  const [r, g, b] = toRgb(hex).map(value => value / 255).map(value => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Primary colour, the text colour on it, and the soft tint, for a chosen colour and mode. */
export function themeColors(color: string, dark: boolean) {
  const { surface, background } = SURFACES[dark ? 'dark' : 'light'];
  const onPrimary = dark ? NAVY : WHITE;
  const soft = mix(color, surface, dark ? 0.22 : 0.11);
  const toward = dark ? WHITE : NAVY;
  const partners = [onPrimary, surface, background, soft];
  for (let share = 100; share >= 0; share -= 5) {
    const primary = mix(color, toward, share / 100);
    if (partners.every(partner => contrast(primary, partner) >= TARGET)) return { primary, onPrimary, soft };
  }
  return { primary: toward, onPrimary, soft };
}
