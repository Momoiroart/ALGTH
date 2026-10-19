import { Fragment, type ReactNode } from 'react';

// Student v2 (brief section 11): word-aware Thai line breaks. Each Thai word becomes a no-wrap span followed by <wbr>,
// so a line never breaks inside a word ("ผู้ / เล่น"); a number stays with the word after it and a count with its total ("1 จาก 18", "18 บท").
const segmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
const THAI = /[\u0E00-\u0E7F]/, NUMBER = /^\d[\d.,]*$/;
// Prefixes the dictionary splits off a compound word ("ผู้|เล่น", "นัก|เรียน"); they never end a line.
const PREFIX = /^(ผู้|นัก|การ|ความ|ชาว|ช่าง)$/;
// shortcut: a group stops gluing at 16 characters so a no-wrap run cannot overflow a phone line; tune if a real string needs more.
const MAX = 16;

/** Groups of words (with the single spaces inside a group) and the spaces between groups; null when there is no Thai. */
export function thaiWordGroups(text: string): string[] | null {
  if (!segmenter || !THAI.test(text)) return null;
  const parts = [...segmenter.segment(text)].map(part => part.segment), out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]!;
    const last = out[out.length - 1];
    if (last !== undefined && PREFIX.test(last) && THAI.test(part)) { out[out.length - 1] += part; continue; }
    const glue = last !== undefined && last.length < MAX && part === ' ' && i + 1 < parts.length && !/^\s+$/.test(last) && (NUMBER.test(last.split(' ').pop()!) || /\d/.test(last) && NUMBER.test(parts[i + 1]!));
    if (glue) { out[out.length - 1] += ` ${parts[++i]}`; continue; }
    out.push(part);
  }
  return out;
}

/** The text as no-wrap word spans (class v2-word, styled by the new look) with a break chance after each. */
export function ThaiWords({ text }: { text: string }): ReactNode {
  const groups = thaiWordGroups(text);
  if (!groups) return text;
  return groups.map((group, i) => /^\s+$/.test(group) ? group : <Fragment key={i}><span className="v2-word">{group}</span><wbr/></Fragment>);
}
