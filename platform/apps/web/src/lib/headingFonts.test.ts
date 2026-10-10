import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { createHeadingFonts } from './headingFonts';

const storage = () => {
  const values = new Map<string, string>();
  return { values, getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
};

describe('learner heading choices', () => {
  it('defaults to Nunito without loading a font; choices and blocked storage never cross learners', () => {
    const local = storage(); const load = vi.fn(async () => {});
    const fonts = createHeadingFonts(() => local, load);
    expect(fonts.get(null)).toBe('nunito'); expect(fonts.get('synthetic-a')).toBe('nunito');
    fonts.set('synthetic-a', 'mitr');
    expect(fonts.get('synthetic-a')).toBe('mitr'); expect(fonts.get('synthetic-b')).toBe('nunito');
    expect(fonts.get(null)).toBe('nunito'); expect(load).not.toHaveBeenCalled();
    expect(createHeadingFonts(() => local, load).get('synthetic-a')).toBe('mitr');
    expect(local.values.get('algth.heading-font.synthetic-a')).toBe('mitr');
  });
  it('keeps a choice in memory when storage reads or writes are blocked and marks it temporary', () => {
    const fonts = createHeadingFonts(() => { throw new Error('Synthetic blocked storage'); }, async () => {});
    expect(fonts.get('synthetic-a')).toBe('nunito'); expect(fonts.temporary('synthetic-a')).toBe(true);
    fonts.set('synthetic-a', 'mitr');
    expect(fonts.get('synthetic-a')).toBe('mitr'); expect(fonts.get('synthetic-b')).toBe('nunito');
    expect(fonts.temporary('synthetic-a')).toBe(true);
  });
  it('ignores malformed saved choices and updates only the relevant learner after a storage event', () => {
    const local = storage(); local.setItem('algth.heading-font.synthetic-a', 'unexpected');
    const fonts = createHeadingFonts(() => local, async () => {});
    expect(fonts.get('synthetic-a')).toBe('nunito'); fonts.set('synthetic-b', 'mitr');
    local.setItem('algth.heading-font.synthetic-a', 'mitr');
    fonts.outside('unrelated'); expect(fonts.get('synthetic-a')).toBe('nunito');
    fonts.outside('algth.heading-font.synthetic-a'); expect(fonts.get('synthetic-a')).toBe('mitr');
    local.values.clear(); fonts.outside(null);
    expect(fonts.get('synthetic-a')).toBe('nunito'); expect(fonts.get('synthetic-b')).toBe('nunito');
  });
  it('coalesces pending font loads and does not report ready before the glyphs load', async () => {
    let finish!: () => void; const load = vi.fn(() => new Promise<void>(resolve => { finish = resolve; }));
    const fonts = createHeadingFonts(storage, load);
    const notifications = vi.fn(); const unsubscribe = fonts.subscribe(notifications);
    const first = fonts.ensureMitr(); const second = fonts.ensureMitr();
    expect(first).toBe(second); expect(fonts.status()).toBe('loading');
    await Promise.resolve(); expect(load).toHaveBeenCalledTimes(1);
    finish(); expect(await first).toBe(true); expect(fonts.status()).toBe('ready');
    expect(await fonts.ensureMitr()).toBe(true); expect(load).toHaveBeenCalledTimes(1);
    unsubscribe(); expect(notifications).toHaveBeenCalledTimes(2);
  });
  it('turns font failures into a retryable fallback and not an unhandled rejection', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('Synthetic offline font')).mockResolvedValue(undefined);
    const fonts = createHeadingFonts(storage, load);
    expect(await fonts.ensureMitr()).toBe(false); expect(fonts.status()).toBe('error');
    expect(await fonts.ensureMitr()).toBe(true); expect(fonts.status()).toBe('ready');
    expect(load).toHaveBeenCalledTimes(2);
  });
  it('keeps the real loader lazy and the typography override scoped to learner headings only', () => {
    const source = readFileSync(new URL('./headingFonts.ts', import.meta.url), 'utf8');
    expect(source).toContain("await Promise.all([import('@fontsource/mitr/thai-600.css'), import('@fontsource/mitr/latin-600.css')])");
    expect(source).not.toMatch(/^import ['"].*mitr.*['"]/m);
    expect(source).toContain("document.fonts.load('600 1em \"Mitr\"', 'กA')");
    const css = readFileSync(new URL('../features/shell/heading-font.css', import.meta.url), 'utf8');
    expect(css).toContain('.app-frame[data-heading-font=mitr] :where(h1,h2,h3)');
    expect(css).not.toMatch(/(?:^|\n)(?:body|code|input|textarea|:root)\b/);
    expect(css).not.toMatch(/font-size:.*h1|line-height:.*h1/);
    const app = readFileSync(new URL('../PlatformApp.tsx', import.meta.url), 'utf8');
    expect(app).toContain("activeRole === 'student' && !scenePage && !accountPage && auth.roles.includes('student')");
    expect(app).toContain('data-heading-font={headingUser ? headingFont.applied : undefined}');
  });
});
