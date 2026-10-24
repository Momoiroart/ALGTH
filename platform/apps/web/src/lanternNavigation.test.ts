import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const shell = readFileSync(new URL('./features/shell/platform-shell.css', import.meta.url), 'utf8');
const lantern = readFileSync(new URL('./lantern.css', import.meta.url), 'utf8');
// Resolve only the shipped nav-link font declarations and width media queries. Rendered labels remain Relief's gate.
function navFont(width: number, override = lantern): string {
  const candidates: { value: string; specificity: number; order: number }[] = [];
  let order = 0;
  function walk(css: string) {
    css = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (let start = 0; start < css.length;) {
      const open = css.indexOf('{', start); if (open < 0) break;
      let end = open + 1, depth = 1;
      while (end < css.length && depth) { if (css[end] === '{') depth++; if (css[end] === '}') depth--; end++; }
      const selector = css.slice(start, open).trim(), body = css.slice(open + 1, end - 1); start = end;
      if (selector.startsWith('@media')) {
        const min = /min-width:\s*(\d+)px/.exec(selector), max = /max-width:\s*(\d+)px/.exec(selector);
        if ((min || max) && (!min || width >= +min[1]) && (!max || width <= +max[1])) walk(body);
      } else if (selector.includes('.app-navigation a')) {
        const value = /(?:^|;)\s*font-size:\s*([^;]+)/.exec(body)?.[1]?.trim();
        if (!value) continue;
        const classes = selector.includes(':is(') ? 2 : (selector.match(/\.[\w-]+/g) ?? []).length;
        candidates.push({ value, specificity: classes * 100 + 1, order: order++ });
      }
    }
  }
  walk(shell); walk(override);
  return candidates.sort((a, b) => a.specificity - b.specificity || a.order - b.order).at(-1)?.value ?? '16px';
}

describe('phone navigation labels are 13px (overnight 4, 23 Oct; was 11px in S3)', () => {
  it('the shell alone keeps phone size; unrelated S3 rules do not cause the override', () => {
    expect(navFont(390, lantern.replace(/, \.app-navigation a(?=\))/g, ''))).toBe('13px');
  });
  it.each([390, 639])('keeps 13px nav labels at %i px', width => {
    expect(navFont(width)).toBe('13px');
  });
  it.each([640, 834, 1440])('retains S3 small type at %i px', width => {
    expect(navFont(width)).toBe('var(--type-small)');
  });
});
