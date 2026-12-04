// HKICO plan task 1: one catalog of restricted papers keyed by (language, set), so Scratch 4, Blockly 4 and Python 4
// are three lessons, and SET 6–7 keep the IDs and slugs they have today.
import { describe, expect, it } from 'vitest';
import { HKICO_PAPERS_COURSE, HKICO_PAPERS_VERSION, SUPPLIED_SCRATCH_VERSION, isRestrictedLesson, paperFor, restrictedPapers } from './catalog.ts';

describe('restricted papers catalog', () => {
  it('lists SET 6–7 plus the nine approved sets (Director 11:33)', () => {
    expect(restrictedPapers.map(p => p.slug)).toEqual([
      'hkico-scratch-set6-final', 'hkico-scratch-set7-final',
      'hkico-scratch-set4-final', 'hkico-scratch-set8-final', 'hkico-scratch-set9-final',
      'hkico-blockly-set4-final', 'hkico-blockly-set5-final', 'hkico-blockly-set6-final',
      'hkico-python-set4-final', 'hkico-python-set5-final', 'hkico-python-set7-final',
    ]);
  });
  it('keeps SET 6–7 exactly as shipped', () => {
    expect(paperFor('f1800000-0000-4000-8000-000000000006')).toMatchObject({ language: 'scratch', set: 6, slug: 'hkico-scratch-set6-final', contentVersion: SUPPLIED_SCRATCH_VERSION, courseVersionId: 'd1000000-0000-4000-8000-000000000108' });
    expect(paperFor('f1800000-0000-4000-8000-000000000007')?.slug).toBe('hkico-scratch-set7-final');
  });
  it('set numbers repeat across languages but lessons do not', () => {
    const fours = restrictedPapers.filter(p => p.set === 4);
    expect(fours.map(p => p.language)).toEqual(['scratch', 'blockly', 'python']);
    expect(new Set(fours.map(p => p.lessonId)).size).toBe(3);
    expect(new Set(restrictedPapers.map(p => p.lessonId)).size).toBe(restrictedPapers.length);
    expect(paperFor('f1810000-0000-4000-8000-000000002004')).toMatchObject({ language: 'blockly', set: 4, contentVersion: HKICO_PAPERS_VERSION });
  });
  it('Blockly 6 and Python 7 are delivered but never marked until the source owner answers', () => {
    expect(restrictedPapers.filter(p => !p.marked).map(p => p.slug)).toEqual(['hkico-blockly-set6-final', 'hkico-python-set7-final']);
  });
  it('knows its lessons and nothing else', () => {
    expect(isRestrictedLesson('f1810000-0000-4000-8000-000000003005')).toBe(true);
    expect(isRestrictedLesson('f1810000-0000-4000-8000-000000004004')).toBe(false);
    expect(HKICO_PAPERS_COURSE).toBe('hkico-papers');
  });
});
