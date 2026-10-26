// The one Thai and English term list (student brief §9, M6): the review step shows a chip for each term its own English
// text uses, as "ตัวแปร · variable". The Thai is the word the lessons already use. Add a term here, never in a lesson.
export interface Term { en: string; th: string; match: RegExp }

export const TERMS: readonly Term[] = [
  { en: 'variable', th: 'ตัวแปร', match: /\bvariables?\b/i },
  { en: 'nested loop', th: 'ลูปซ้อน', match: /\bloops? (?:inside|in) (?:a|an|the|another) loop|\bnested loops?\b|\bloops nest\b/i },
  { en: 'loop', th: 'ลูป', match: /\bloops?\b/i },
  { en: 'condition', th: 'เงื่อนไข', match: /\bconditions?\b/i },
  { en: 'output', th: 'ผลลัพธ์', match: /\boutput\b/i },
  { en: 'trace', th: 'ไล่โค้ด', match: /\btrac(?:e|es|ed|ing)\b/i },
  { en: 'remainder', th: 'เศษจากการหาร', match: /\bremainders?\b/i },
  { en: 'integer', th: 'จำนวนเต็ม', match: /\bintegers?\b/i },
  { en: 'function', th: 'ฟังก์ชัน', match: /\bfunctions?\b/i },
  { en: 'array', th: 'อาร์เรย์', match: /\barrays?\b/i },
  { en: 'sprite', th: 'ตัวละคร', match: /\bsprites?\b/i },
  { en: 'stage', th: 'เวที', match: /\bstage\b/i },
];

/** The terms these English texts use, in list order. A nested loop is not also listed as a loop. */
export function termsIn(texts: readonly string[]): Term[] {
  const all = texts.join('\n');
  const found = TERMS.filter(term => term.match.test(all));
  return found.some(term => term.en === 'nested loop') ? found.filter(term => term.en !== 'loop') : found;
}
