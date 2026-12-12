// Public identifiers/display labels ONLY. No question content or media dependencies.
// HKICO plan task 1: every restricted paper (SET 6–7 and the nine approved sets) comes from one (language, set) catalog.
import { restrictedPapers, type PaperLanguage } from '@algorithmics/posn/catalog';

const languageName: Record<PaperLanguage, { en: string; th: string }> = { scratch: { en: 'Scratch', th: 'Scratch' }, blockly: { en: 'Blockly', th: 'Blockly' }, python: { en: 'Python', th: 'Python' } };
const paperTitle = (language: PaperLanguage, set: number) => set === 7 && language === 'scratch'
  ? { en: 'Set 7 · supplied questions 1–16', th: 'ชุดที่ 7 · ข้อที่ได้รับ 1–16' }
  : set === 6 && language === 'scratch' ? { en: 'Set 6 · full test', th: 'ชุดที่ 6 · แบบทดสอบทั้งชุด' }
    : { en: `${languageName[language].en} · Set ${set} · full test`, th: `${languageName[language].th} · ชุดที่ ${set} · แบบทดสอบทั้งชุด` };
export const restrictedTests = restrictedPapers.map(paper => ({
 id: paper.slug,
 set: paper.set,
 lessonId: paper.lessonId,
 courseVersionId: paper.courseVersionId,
 language: paper.language,
 marked: paper.marked,
 title: paperTitle(paper.language, paper.set),
 starter: '',
}));
export const findRestrictedTest = (slug: string) => restrictedTests.find(test => test.id === slug);
