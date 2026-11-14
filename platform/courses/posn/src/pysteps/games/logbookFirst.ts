// "Logbook first / เปิดสมุดก่อน": the lookup game in HKICO Py5 L3's stage (P2, Owner 14 Nov 07:20 "game need to be real").
// The sand-boat yard: each boat's own logbook (instance attributes) and the one shared board on the wall (class
// attributes). Rounds 1-2 use the game's own boat; round 3 is HKICO Heat Round 2021-2022 Q15 (obj.ans, answer 0), so
// it stays locked until the Challenge step is answered or its answer is shown: the game never gives the answer away.
// Coins here are the game's own; XP is written only by complete_lesson. Pong's Thai name is written ป๋⁠อ⁠ง (word
// joiners): the Thai line breaker does not know the name and would split it across two lines.
import type { LookupCopy, LookupRound, SpriteSheet } from '@algorithmics/ui';
import sheet from './pong-sprites.json' with { type: 'json' };

type Locale = 'en' | 'th';

export const pongSprite: SpriteSheet = {
  urls: {
    idle: new URL('./pong-idle.webp', import.meta.url).href,
    walk: new URL('./pong-walk.webp', import.meta.url).href,
    cheer: new URL('./pong-cheer.webp', import.meta.url).href,
    'look-again': new URL('./pong-look-again.webp', import.meta.url).href,
  },
  meta: sheet,
};

export function logbookCopy(locale: Locale): LookupCopy {
  return locale === 'th'
    ? {
      title: 'เปิดสมุดก่อน',
      roundOf: (n, total) => `รอบที่ ${n} จาก ${total}`,
      looking: 'เปิดสมุดของเรือก่อนนะ…',
      notHere: 'ไม่มี',
      yourPick: 'ที่เลือก',
      next: 'รอบต่อไป',
      again: 'เล่นอีกรอบ',
      coin: '+5',
      coinName: 'ได้ 5 เหรียญในเกม',
      coins: (n) => `${n} เหรียญ`,
      cardName: (card, name) => `${card} หา ${name}`,
      first: 'ดูเป็นที่แรก',
      second: 'ดูเป็นที่สอง',
    }
    : {
      title: 'Logbook first',
      roundOf: (n, total) => `Round ${n} of ${total}`,
      looking: 'Logbook first…',
      notHere: 'not here',
      yourPick: 'Your pick',
      next: 'Next round',
      again: 'Play again',
      coin: '+5',
      coinName: '5 game coins',
      coins: (n) => `${n} coins`,
      cardName: (card, name) => `${card}, look for ${name}`,
      first: 'looked at first',
      second: 'looked at second',
    };
}

/** The rounds. `examOpen` = the Challenge is answered or its answer is shown; until then round 3 stays locked. */
export function logbookRounds(locale: Locale, examOpen: boolean): LookupRound[] {
  const th = locale === 'th';
  // The boat from the trace code on screen: a = Boat('Kite'), the board after Kite and Swan are built (built 2). The sail is
  // the game's own row (Kite painted its sail; the board keeps the yard's 'white'), so one name sits in both cards.
  const kite = {
    title: th ? 'สมุดของ a' : "a's logbook",
    rows: [{ name: 'name', value: "'Kite'" }, { name: 'sail', value: "'red'" }],
  };
  const boat = {
    title: th ? 'กระดานของ Boat' : "Boat's board",
    rows: [{ name: 'built', value: '2' }, { name: 'sail', value: "'white'" }],
  };
  return [
    {
      id: 'sail',
      name: 'sail',
      own: kite,
      shared: boat,
      ask: th
        ? 'Python ต้องใช้ a.sail จะอ่านจากที่ไหน แตะการ์ดที่ถูกเลย'
        : 'Python needs a.sail. Where does it read it? Tap that card.',
      right: th
        ? "เปิดสมุดก่อน! a มี sail ของตัวเอง เลยไม่ต้องดูกระดาน ได้ 'red'"
        : "Logbook first! a has its own sail, so the board's 'white' is covered: 'red'.",
      wrong: th
        ? "อืม ป๋\u2060อ\u2060งเปิดสมุดก่อนเสมอ a มี sail ของตัวเองคือ 'red' กระดานจะถูกอ่านก็ต่อเมื่อสมุดไม่มีชื่อนั้น"
        : "Hmm, logbook first, always. a has its own sail: 'red'. The board is only for names the logbook lacks.",
      result: "a.sail → 'red'",
    },
    {
      id: 'built',
      name: 'built',
      own: kite,
      shared: boat,
      ask: th
        ? 'ทีนี้ Python ต้องใช้ a.built จะอ่านจากที่ไหน'
        : 'Now Python needs a.built. Where does it read it?',
      right: th
        ? 'ในสมุดไม่มี built ป๋\u2060อ\u2060งเลยไปอ่านกระดานรวม ได้ 2'
        : 'No built in the logbook, so I read the shared board: 2.',
      wrong: th
        ? 'เปิดสมุดก่อนจริง แต่สมุดไม่มี built ป๋\u2060อ\u2060งเลยเดินต่อไปที่กระดานรวม ได้ 2'
        : 'Logbook first, yes, but it has no built. So I walk on to the shared board: 2.',
      result: 'a.built → 2',
    },
    {
      id: 'q15',
      name: 'ans',
      own: { title: th ? 'สมุดของ obj' : "obj's logbook", rows: [{ name: 'fir', value: '1000' }, { name: 'sen', value: '2000' }] },
      shared: { title: th ? 'กระดานของ Add' : "Add's board", rows: [{ name: 'fir', value: '0' }, { name: 'sen', value: '0' }, { name: 'ans', value: '0' }] },
      ask: th
        ? 'ข้อสอบจริง: obj.dis() พิมพ์ self.ans แล้ว Python อ่าน ans จากที่ไหน'
        : 'The real exam: obj.dis() prints self.ans. Where does Python read ans?',
      right: th
        ? 'เปิดสมุดก่อน! สมุดไม่มี ans เพราะไม่มีใครเรียก cal() ป๋\u2060อ\u2060งเลยอ่านกระดาน ได้ 0'
        : 'Logbook first! No ans in it, because cal() is never called. So I read the board: 0.',
      wrong: th
        ? 'สมุดของ obj มีแค่ fir กับ sen ไม่มี ans เพราะไม่มีใครเรียก cal() ป๋\u2060อ\u2060งเลยอ่านกระดาน ได้ 0'
        : "obj's logbook has fir and sen, but no ans: cal() is never called. So I read the board: 0.",
      result: th ? 'obj.dis() พิมพ์ 0' : 'obj.dis() prints 0',
      locked: !examOpen,
      lockLine: th
        ? 'รอบที่ 3 คือข้อสอบจริง (ข้อท้าทาย) จะเปิดหลังตอบข้อท้าทายแล้ว จะได้ไม่บอกคำตอบล่วงหน้า'
        : 'Round 3 is the real exam question. It opens after you answer the Challenge, so it never gives the answer away.',
    },
  ];
}
