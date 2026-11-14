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
      looking: 'เปิดสมุดก่อนนะ…',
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
  // The game's own boat, kite = Yacht('Kite'), not the Boat on the Guess step: no name or value here answers a lesson step
  // (Boat.built stays off the board, fix 1 of the 14 Nov gate). The sail is in both cards (Kite painted its own sail; the
  // board keeps the yard's 'white'); wheels is only on the board, so round 2 walks on to it.
  const kite = {
    title: th ? 'สมุดของ kite' : "kite's logbook",
    rows: [{ name: 'name', value: "'Kite'" }, { name: 'sail', value: "'red'" }],
  };
  const boat = {
    title: th ? 'กระดานของ Yacht' : "Yacht's board",
    rows: [{ name: 'wheels', value: '3' }, { name: 'sail', value: "'white'" }],
  };
  return [
    {
      id: 'sail',
      name: 'sail',
      own: kite,
      shared: boat,
      ask: th
        ? 'Python ต้องใช้ kite.sail จะอ่านจากที่ไหน แตะการ์ดที่ถูกเลย'
        : 'Python needs kite.sail. Where does it read it? Tap that card.',
      right: th
        ? "เปิดสมุดก่อน! kite มี sail ของตัวเอง เลยไม่ต้องดูกระดาน ได้ 'red'"
        : "Logbook first! kite has its own sail, so the board's 'white' is covered: 'red'.",
      wrong: th
        ? "อืม ป๋\u2060อ\u2060งเปิดสมุดก่อนเสมอ kite มี sail ของตัวเองคือ 'red' กระดานจะถูกอ่านก็ต่อเมื่อสมุดไม่มีชื่อนั้น"
        : "Hmm, logbook first, always. kite has its own sail: 'red'. The board is only for names the logbook lacks.",
      result: "kite.sail → 'red'",
    },
    {
      id: 'wheels',
      name: 'wheels',
      own: kite,
      shared: boat,
      ask: th
        ? 'ทีนี้ Python ต้องใช้ kite.wheels จะอ่านจากที่ไหน'
        : 'Now Python needs kite.wheels. Where does it read it?',
      right: th
        ? 'ในสมุดไม่มี wheels ป๋\u2060อ\u2060งเลยไปอ่านกระดานรวม ได้ 3'
        : 'No wheels in the logbook, so I read the shared board: 3.',
      wrong: th
        ? 'เปิดสมุดก่อนจริง แต่สมุดไม่มี wheels ป๋\u2060อ\u2060งเลยเดินต่อไปที่กระดานรวม ได้ 3'
        : 'Logbook first, yes, but it has no wheels. So I walk on to the shared board: 3.',
      result: 'kite.wheels → 3',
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
        ? 'รอบที่ 3 คือข้อสอบจริง (ข้อท้าทาย) จะเปิดเมื่อตอบข้อท้าทายถูก หรือกดดูเฉลยแล้ว จะได้ไม่บอกคำตอบล่วงหน้า'
        : 'Round 3 is the real exam question. It opens once you get the Challenge right or see its answer, so it never gives the answer away.',
    },
  ];
}
