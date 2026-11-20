// A hint's body (the step player and the coding player): the words, then each maths line with its code kept in chips.
import { Prose } from './Prose.tsx';
import type { Hint, Locale } from '../types.ts';

/** Thai 'ๆ' stays on the line of the word before it (clarity list §5). A silent final (a consonant under ์, as in the
 *  loanwords แคมป์, ซอฟต์แวร์) stays on the line of the letter before it: a word joiner goes between them, so a line never
 *  starts with 'ป์' (Relief 20 Nov 02:11 item 3: 'ที่แคม / ป์' at 375 TH). */
const SILENT_FINAL = /([ก-๋])(?=[ก-ฮ][ัิ-ฺ็-๋]*์)/g;
export const keepMai = (text: string) => text.replace(/ ๆ/g, ' ๆ').replace(SILENT_FINAL, '$1⁠');

// A hint's maths lines (fix 9, clarity list §2 L5 step 6): each run of code or maths ('y = y ** (1/2)', 's = 1/1² + …')
// is one chip that never breaks inside, so 'y = y' or 's = 1/1' is never split from the rest; words stay prose.
const MATH_TOKEN = /[=+\-*/%()<>²³≈×÷…\d'"[\]]/;
const THAI = /[฀-๿]/;
export function mathPieces(line: string): { text: string; code: boolean }[] {
  const tokens = line.split(' ').filter(Boolean);
  const maths = tokens.map(token => MATH_TOKEN.test(token) && !THAI.test(token));
  // A lone one-letter name beside maths is maths too: both s in 's = s + 1'.
  const code = tokens.map((token, i) => maths[i] || (/^[A-Za-z_]$/.test(token) && (!!maths[i - 1] || !!maths[i + 1])));
  const out: { text: string; code: boolean }[] = [];
  tokens.forEach((token, i) => {
    const prev = out.at(-1);
    if (code[i] && prev?.code) prev.text += ` ${token}`;
    else out.push({ text: token, code: code[i]! });
  });
  // Punctuation after a chip is prose ('7.69:' -> '7.69' and ':').
  return out.flatMap(piece => {
    const end = piece.code ? /[,:;]+$/.exec(piece.text)?.[0] : undefined;
    return end ? [{ text: piece.text.slice(0, -end.length), code: true }, { text: end, code: false }] : [piece];
  });
}
function MathLine({ text }: { text: string }) {
  const pieces = mathPieces(text);
  return pieces.map((piece, i) => <span key={i}>{i > 0 && !(piece.code === false && /^[,:;]/.test(piece.text)) ? ' ' : ''}{piece.code ? <code className="py-chip" translate="no" lang="en" dir="ltr">{piece.text}</code> : piece.text}</span>);
}

export function HintBody({ hint, locale }: { hint: Hint; locale: Locale }) {
  return (
    <div className="py-hint">
      <p><Prose text={keepMai(hint[locale])}/></p>
      {hint.math && <ol className="py-hint-math">{hint.math.map((line, i) => <li key={i}><MathLine text={line[locale]}/></li>)}</ol>}
    </div>
  );
}
