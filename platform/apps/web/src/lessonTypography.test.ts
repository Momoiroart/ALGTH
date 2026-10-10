import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./lantern.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, declarations]) => ({ selector: selector.trim(), declarations }));

describe('app typography preserves the fitted lesson workspace', () => {
  it.each(['h1', 'h2'])('display %s sizing does not override compact lesson headings', heading => {
    const display = rules.find(rule => rule.declarations.includes(`var(--type-${heading})`));
    expect(display).toBeDefined();
    // Descendant exclusion is independent of DOM depth and covers future course players too.
    expect(display!.selector).toContain(':where(:not(.lesson-page *))');
  });
  it('Thai heading leading leaves course-specific compact leading authoritative', () => {
    const thai = rules.find(rule => rule.selector.startsWith(':lang(th)') && rule.declarations.includes('line-height'));
    expect(thai?.selector).toContain(':where(:not(.lesson-page *))');
  });
  it('body leading does not enlarge inherited lesson controls and sheet labels', () => {
    expect(rules.find(rule => rule.selector === '.lesson-page')?.declarations).toMatch(/line-height:\s*normal/);
  });
  it('staff and family display headings retain their typography', () => {
    for (const heading of ['h1', 'h2']) {
      const display = rules.find(rule => rule.declarations.includes(`var(--type-${heading})`))!;
      expect(display.selector).toContain(':is(.app-content, .platform-main)');
      expect(display.declarations).toContain('font-weight: 800');
    }
  });
});
