import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Relief 13 Nov 09:31: the parent's menu ("My family") read 14 px wide and 13 px in the phone bar; it reads at 16 px.
const css = readFileSync(new URL('./family.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector!.trim(), body: body! }));

describe('parent menu', () => {
  const navRules = rules.filter(rule => rule.selector.includes('.app-navigation'));
  it('the parent menu links are 16px with a 1.4 line height', () => {
    expect(navRules.map(rule => rule.selector)).toEqual(['.app-frame>.app-body>.app-navigation:not(.admin-v2-navigation):has(>a[href="/family"]) a']);
    expect(navRules[0]?.body).toBe('font-size:16px;line-height:1.4');
  });
  it('only the menu that holds the /family link, never the teacher or admin sidebar or the student menu', () => {
    for (const { selector } of navRules) {
      expect(selector).toContain(':not(.admin-v2-navigation)');
      expect(selector).toContain('a[href="/family"]');
      expect(selector).not.toMatch(/data-learner|admin-v2-frame|school/);
    }
  });
});
