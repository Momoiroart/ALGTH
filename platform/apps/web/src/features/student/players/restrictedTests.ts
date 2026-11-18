// Public identifiers/display labels ONLY. No question content or media dependencies.
export const restrictedTests = [6, 7].map(set => ({
 id: `hkico-scratch-set${set}-final`,
 lessonId: `f1800000-0000-4000-8000-00000000000${set}`,
 courseVersionId: 'd1000000-0000-4000-8000-000000000108',
 title: set === 7 ? { en: 'Set 7 · supplied questions 1–16', th: 'ชุดที่ 7 · ข้อที่ได้รับ 1–16' } : { en: 'Set 6 · full test', th: 'ชุดที่ 6 · แบบทดสอบทั้งชุด' },
 starter: '',
}));
export const findRestrictedTest = (slug: string) => restrictedTests.find(test => test.id === slug);
