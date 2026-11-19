import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Ops style fix (T1, 20 Nov): the operations page's element defaults skip the shared kit's own elements, so a kit piece
// keeps its kit look on any admin or teacher page, and no screen needs its own copy of the kit's values.
const ops = readFileSync(new URL('./operations.css', import.meta.url), 'utf8');
const wizard = readFileSync(new URL('./admin-v2/class-wizard.css', import.meta.url), 'utf8');
const SKIP = ":where(:not([class^='kit-'], [class*=' kit-']))";

describe('operations page defaults and the kit', () => {
  it('every .ops-page element default skips kit elements, in :where so other ops elements keep their old weight', () => {
    const rules = ops.split('\n').filter(line => /^\s*\.ops-page (h[123]|button|select|input|textarea|:is\()/.test(line) && !line.includes('button.primary'));
    expect(rules.length).toBeGreaterThanOrEqual(8);
    for (const rule of rules) {
      const selectors = rule.slice(0, rule.indexOf('{')).split(/,(?![^(]*\))/);
      for (const selector of selectors) expect(selector.trim().endsWith(SKIP), selector).toBe(true);
    }
  });

  it('the class wizard carries no host reset of kit values', () => {
    expect(wizard).not.toMatch(/\.cw \.kit-wz-box \{/);
    expect(wizard).not.toMatch(/\.cw button\.kit-wz-step-go/);
    expect(wizard).not.toMatch(/\.cw \.kit-wz-(title|done-title) \{/);
    expect(wizard).not.toMatch(/\.cw input\.kit-wz-date-native/);
  });
});
