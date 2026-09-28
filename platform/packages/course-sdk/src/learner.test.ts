import { describe, expect, it } from 'vitest';
import { cleanName as posnCleanName, withoutLearner as posnWithoutLearner } from '../../../courses/posn/src/components/Prose.tsx';
import { LEARNER_SLOT, cleanName, fillLearner, learnerPieces, withoutLearner } from './learner.ts';
import { copyStrings, decodeEscapes, thaiAddressWords } from './thai-address.ts';

const names = ['น้องมิว', '  น้องมิว  ', 'Demo\nStudent\tReady', '', '   ', null, undefined, 'ก'.repeat(60), '<img src=x onerror=alert(1)>', '{learner}'];
const templates = ['ถึงตา{learner}แล้ว! ซ่อมสะพาน', '{learner}สลับค่าได้แล้ว!', 'ทำได้แล้ว {learner}!', 'สวัสดี {learner}', '{learner}เห็นอะไรเปลี่ยนไปบ้าง แล้วเปลี่ยนเพราะอะไร?', 'Hello, {learner}', 'ไม่มีช่อง', 'a{learner}b{learner}c', '( {learner} )'];

describe('display name helpers (shared by Luau and the web shell)', () => {
  it('match POSN Prose exactly, so every course treats the name the same way', () => {
    // Names over 40 code units whose cut falls inside a character or on a space differ until POSN Prose.cleanName
    // takes the grapheme-safe cut below (follow-up); every name here is cut the same way by both.
    for (const name of names) expect(cleanName(name)).toBe(posnCleanName(name));
    for (const template of templates) expect(withoutLearner(template)).toBe(posnWithoutLearner(template));
  });
  it('clean a name to one trimmed line of at most 40 characters', () => {
    expect(cleanName('  น้องมิว  ')).toBe('น้องมิว');
    expect(cleanName('Demo\nStudent\tReady')).toBe('Demo Student Ready');
    expect(cleanName('ก'.repeat(60))).toHaveLength(40);
    expect(cleanName(null)).toBe('');
  });
  describe('cut a long name between characters, never inside one', () => {
    const cases = () => {
      // Thai vowel and tone marks stay on their consonant: 60 code units but 30 characters is not cut at all.
      expect(cleanName('น้'.repeat(30))).toBe('น้'.repeat(30));
      expect(cleanName('น้ำ'.repeat(50))).toBe('น้ำ'.repeat(40));
      // Emoji keep both surrogate halves, skin tones and zero-width joins.
      expect(cleanName('😀'.repeat(50))).toBe('😀'.repeat(40));
      expect(cleanName('👍🏽'.repeat(50))).toBe('👍🏽'.repeat(40));
      const coder = '\u{1f469}\u200d\u{1f4bb}'; // two emoji joined by a zero-width joiner
      expect(cleanName(coder.repeat(50))).toBe(coder.repeat(40));
      // A cut that lands after a space is trimmed, so no space is left before the punctuation.
      const long = 'Demo Student With A Rather Long Display Name';
      expect(cleanName(long)).toBe('Demo Student With A Rather Long Display');
      expect(fillLearner('ทำได้แล้ว {learner}!', long)).toBe('ทำได้แล้ว Demo Student With A Rather Long Display!');
    };
    it('with Intl.Segmenter', cases);
    it('without Intl.Segmenter (Firefox before 125)', () => {
      const segmenter = Intl.Segmenter;
      Reflect.set(Intl, 'Segmenter', undefined);
      try { cases(); } finally { Reflect.set(Intl, 'Segmenter', segmenter); }
    });
  });
  it('keep the whole name when a heading asks for it', () => {
    const long = 'เด็กหญิงทดสอบ ชื่อยาวมากสำหรับทดสอบระบบหน้าแรก (น้องมิว)';
    expect(cleanName(long, Infinity)).toBe(long);
    expect(fillLearner('สวัสดี {learner}', `  ${long}\n`, Infinity)).toBe(`สวัสดี ${long}`);
    expect(learnerPieces('สวัสดี {learner}', 'ก'.repeat(100), Infinity)[1]).toEqual({ text: 'ก'.repeat(100), name: true });
    expect(cleanName(long)).not.toBe(long);
  });
  it('put the name in its own piece with a space on each side, as POSN does', () => {
    expect(learnerPieces('ถึงตา{learner}แล้ว!', 'น้องมิว')).toEqual([{ text: 'ถึงตา ', name: false }, { text: 'น้องมิว', name: true }, { text: ' แล้ว!', name: false }]);
    expect(learnerPieces('ทำได้แล้ว {learner}!', ' น้องมิว ')).toEqual([{ text: 'ทำได้แล้ว ', name: false }, { text: 'น้องมิว', name: true }, { text: '!', name: false }]);
    expect(learnerPieces('{learner}สลับค่าได้แล้ว!', 'น้องมิว')).toEqual([{ text: 'น้องมิว', name: true }, { text: ' สลับค่าได้แล้ว!', name: false }]);
    expect(fillLearner('a{learner}b{learner}c', 'X')).toBe('a X b X c');
  });
  it('without a name, read naturally without it', () => {
    for (const name of ['', '   ', null, undefined]) {
      expect(fillLearner('ถึงตา{learner}แล้ว! ซ่อมสะพาน', name)).toBe('ถึงตาแล้ว! ซ่อมสะพาน');
      expect(fillLearner('ทำได้แล้ว {learner}!', name)).toBe('ทำได้แล้ว!');
      expect(fillLearner('{learner}สลับค่าได้แล้ว!', name)).toBe('สลับค่าได้แล้ว!');
      expect(learnerPieces('สวัสดี {learner}', name)).toEqual([{ text: 'สวัสดี', name: false }]);
    }
  });
  it('leave text without a slot untouched, and never leave the slot behind', () => {
    expect(learnerPieces('  ไม่มีช่อง  ', 'น้องมิว')).toEqual([{ text: '  ไม่มีช่อง  ', name: false }]);
    for (const template of templates) for (const name of names) {
      const pieces = learnerPieces(template, name);
      expect(pieces.filter(piece => !piece.name).map(piece => piece.text).join('')).not.toContain(LEARNER_SLOT);
      for (const piece of pieces.filter(piece => piece.name)) expect(piece.text).toBe(cleanName(name));
    }
  });
});

describe('Thai address-word scan (test support)', () => {
  it('finds คุณ, เธอ and นักเรียน, but not words that only contain คุณ', () => {
    expect(thaiAddressWords('ถึงตาคุณแล้ว')).toEqual(['คุณ']);
    expect(thaiAddressWords('โลกของเธอ')).toEqual(['เธอ']);
    expect(thaiAddressWords('นักเรียนทุกคน')).toEqual(['นักเรียน']);
    expect(thaiAddressWords('คุณครูจะเปิดให้ ขอบคุณ คุณสมบัติ')).toEqual([]);
  });
  it('walks copy objects (functions included) and decodes escaped Thai', () => {
    expect(copyStrings({ a: 'x', b: ['y'], c: { d: (n: string) => `z${n}` } })).toEqual([['a', 'x'], ['b[0]', 'y'], ['c.d', 'z1']]);
    expect(decodeEscapes("'\\u0e44\\u0e17\\u0e22'")).toBe("'ไทย'");
  });
});
