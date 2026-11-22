import { describe, expect, it } from 'vitest';
import { bedGrowth, oasisBloom } from './growth';

describe('oasis growth sequence', () => {
  it('shows a seed sprout growing before its final palm', () => {
    expect(bedGrowth('palm', 'planting')).toBe('seed');
    expect(bedGrowth('palm', 'sprouting')).toBe('sprout');
    expect(bedGrowth('palm', 'grown')).toBe('palm');
  });
  it('blooms the whole board only when every bed is planted and the well is full', () => {
    expect(oasisBloom({ beds: 3, planted: 2, well: true })).toBe(false);
    expect(oasisBloom({ beds: 3, planted: 3, well: false })).toBe(false);
    expect(oasisBloom({ beds: 3, planted: 3, well: true })).toBe(true);
  });
});
