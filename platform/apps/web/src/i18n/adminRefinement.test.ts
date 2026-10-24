import { expect, it } from 'vitest';
import { adminRefinementEn } from './adminRefinement.en';
import { adminRefinementTh } from './adminRefinement.th';

it('keeps all admin refinement copy intact in both languages', () => {
  expect(Object.keys(adminRefinementTh).sort()).toEqual(Object.keys(adminRefinementEn).sort());
  for (const value of [...Object.values(adminRefinementEn), ...Object.values(adminRefinementTh)])
    expect(value).not.toMatch(/[?\uFFFD]/);
  for (const value of Object.values(adminRefinementTh))
    expect(value).toMatch(/[\u0E00-\u0E7F]/);
});
