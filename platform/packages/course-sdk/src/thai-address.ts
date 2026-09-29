// Test support for the Thai address rule (Owner, 28 September 2026); no app code imports this file.
// Learner-facing Thai never addresses the child as คุณ, เธอ or นักเรียน. The name goes in a {learner}
// slot, or the sentence drops the pronoun. Words that merely contain คุณ are not address words.
const NOT_ADDRESS = ['คุณครู', 'คุณสมบัติ', 'คุณลักษณะ', 'คุณภาพ', 'คุณค่า', 'ขอบคุณ'];
const ADDRESS = ['คุณ', 'เธอ', 'นักเรียน'];

/** The address words (คุณ, เธอ, นักเรียน) left in a Thai text once the non-address compounds are removed. */
export function thaiAddressWords(text: string): string[] {
  let rest = text;
  for (const word of NOT_ADDRESS) rest = rest.split(word).join(' ');
  return ADDRESS.filter(word => rest.includes(word));
}

/** Every string in a copy object with its key path. Functions are called with placeholder arguments. */
export function copyStrings(value: unknown, path = ''): [path: string, text: string][] {
  if (typeof value === 'string') return [[path, value]];
  if (typeof value === 'function') return copyStrings((value as (...args: unknown[]) => unknown)(...Array(value.length).fill('1')), path);
  if (Array.isArray(value)) return value.flatMap((item, i) => copyStrings(item, `${path}[${i}]`));
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([key, item]) => copyStrings(item, path ? `${path}.${key}` : key));
  return [];
}

/** Source text with \uXXXX escapes decoded, so escaped Thai is scanned too. */
export const decodeEscapes = (source: string) => source.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));
