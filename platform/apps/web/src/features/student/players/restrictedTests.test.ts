// HKICO plan task 1: the web list and the opening frame follow the (language, set) catalog.
import { describe, expect, it } from 'vitest';
import { HKICO_LESSON } from '../LessonOpening';
import { findRestrictedTest, restrictedTests } from './restrictedTests';

describe('restricted tests in the app', () => {
  it('lists eleven papers with their language and marking', () => {
    expect(restrictedTests).toHaveLength(11);
    expect(findRestrictedTest('hkico-blockly-set6-final')).toMatchObject({ language: 'blockly', marked: false, title: { en: 'Blockly · Set 6 · full test' } });
    expect(findRestrictedTest('hkico-scratch-set6-final')).toMatchObject({ lessonId: 'f1800000-0000-4000-8000-000000000006', title: { en: 'Set 6 · full test' } });
  });
  it('reserves the HKICO frame for every paper lesson ID and no neighbour', () => {
    for (const test of restrictedTests) expect(HKICO_LESSON.test(test.lessonId)).toBe(true);
    expect(HKICO_LESSON.test('f1810000-0000-4000-8000-000000004004')).toBe(false);
    expect(HKICO_LESSON.test('f1800000-0000-4000-8000-000000000008')).toBe(false);
  });
});
