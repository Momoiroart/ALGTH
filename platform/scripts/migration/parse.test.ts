import { describe, expect, it } from 'vitest';
import { parseTimestamp } from '../import/history.ts';
import {
  addDays, bangkokParts, codeTokens, displayName, formatHm, isCodeShape, isoWeekday, labelKey, normalizeCode, normalizePhone,
  parseDdMonyy, parseStartTime, parseTimeRange, parseWeekdays, pidTokens, roomKey, statusHint, suggestKind, suggestPayLevel,
} from './parse.ts';

/** Table-driven check: each row's input gives its expected output. */
const check = <I, O>(run: (input: I) => O, rows: ReadonlyArray<readonly [I, O]>) => {
  for (const [input, expected] of rows) expect(run(input), String(input)).toEqual(expected);
};
const range = (start: number, minutes: number) => ({ start, minutes });

describe('parseDdMonyy reads day, English month and year without guessing', () => {
  it('accepts the documented spellings', () => {
    check(parseDdMonyy, [
      ['24Sep26', '2026-09-24'], ['5Oct2026', '2026-10-05'], ['24 Sep 26', '2026-09-24'], ['24-Sep-26', '2026-09-24'],
      ['24Sept26', '2026-09-24'], ['24 September 2026', '2026-09-24'], [' 05OCT26 ', '2026-10-05'], ['3marc26', '2026-03-03'],
      ['1 May 2026', '2026-05-01'], ['29Feb24', '2024-02-29'], ['1Jan00', '2000-01-01'], ['31Dec99', '2099-12-31'],
    ]);
  });
  it('turns Buddhist years into Common Era years', () => {
    check(parseDdMonyy, [['24Sep2569', '2026-09-24'], ['1 Jan 2543', '2000-01-01'], ['31 Dec 2642', '2099-12-31']]);
  });
  it('refuses impossible dates, years outside 2000-2099 and other shapes', () => {
    for (const value of ['31Feb26', '29Feb25', '31Apr26', '0Sep26', '32Jan26', '24Sep1999', '24Sep2100', '24Sep2400', '1 Jan 2643',
      '24Sepx26', '24Se26', '24Septembers26', '24Jnu26', '24Sep026', '24Sep', 'Sep 24 2026', '24/09/26', '2026-09-24', '24.Sep.26', '๒๔Sep26', '']) {
      expect(parseDdMonyy(value), value).toBeNull();
    }
  });
});

describe('calendar arithmetic is plain UTC', () => {
  it('gives ISO weekdays, and 0 for a date that is not real', () => {
    check(isoWeekday, [['2026-09-28', 1], ['2026-09-29', 2], ['2026-09-30', 3], ['2026-09-24', 4], ['2026-09-25', 5], ['2026-09-26', 6],
      ['2026-09-27', 7], ['2024-02-29', 4], ['2026-02-30', 0], ['2026-9-24', 0], ['24Sep26', 0], ['', 0]]);
  });
  it('adds days across month, year and leap boundaries, and refuses bad input', () => {
    const rows: Array<[string, number, string]> = [
      ['2026-09-24', 7, '2026-10-01'], ['2026-12-31', 1, '2027-01-01'], ['2024-02-28', 1, '2024-02-29'], ['2025-02-28', 1, '2025-03-01'],
      ['2026-03-01', -1, '2026-02-28'], ['2026-03-28', 2, '2026-03-30'], ['2026-09-24', 0, '2026-09-24'],
      ['2026-02-30', 1, ''], ['2026-09-24', 1.5, ''], ['2026-09-24', Number.NaN, ''], ['9999-12-31', 1, ''],
    ];
    for (const [date, days, expected] of rows) expect(addDays(date, days), `${date} ${days}`).toBe(expected);
  });
});

describe('bangkokParts reads instants on the Bangkok clock', () => {
  it('converts UTC and offset instants, rolling the date over at Bangkok midnight', () => {
    check(bangkokParts, [
      ['2026-09-24T11:30:00.000Z', { date: '2026-09-24', minutes: 1110, weekday: 4 }],
      ['2026-09-30T17:30:00Z', { date: '2026-10-01', minutes: 30, weekday: 4 }],
      ['2026-09-30T16:59:59.999Z', { date: '2026-09-30', minutes: 1439, weekday: 3 }],
      ['2025-12-31T17:01:00.000Z', { date: '2026-01-01', minutes: 1, weekday: 4 }],
      ['2026-09-24T18:30:00+07:00', { date: '2026-09-24', minutes: 1110, weekday: 4 }],
      ['2026-09-24T04:30-07:00', { date: '2026-09-24', minutes: 1110, weekday: 4 }],
    ]);
  });
  it('agrees with what history.ts writes', () => {
    expect(bangkokParts(parseTimestamp('25/9/2026, 18:38:28').value ?? '')).toEqual({ date: '2026-09-25', minutes: 1118, weekday: 5 });
  });
  it('refuses instants without an offset, impossible values and other text', () => {
    for (const value of ['', 'garbage', '2026-09-24', '2026-09-24T11:30:00', '2026-02-30T00:00:00Z', '2026-09-24T24:00:00Z',
      '2026-09-24T11:60:00Z', '2026-09-24T11:30:60Z', '2026-09-24T11:30:00+24:00', '25/9/2026, 18:38:28']) {
      expect(bangkokParts(value), value).toBeNull();
    }
  });
});

describe('parseWeekdays finds whole day names only', () => {
  it('reads English names and abbreviations in any case', () => {
    check(parseWeekdays, [
      ['Mon', [1]], ['MONDAY', [1]], ['Tue/Thu', [2, 4]], ['Sat & Sun', [6, 7]], ['Every Saturday', [6]], ['tues, thurs', [2, 4]],
      ['Thur.', [4]], ['wed', [3]], ['Weds', [3]], ['Wednesday', [3]], ['Fri', [5]], ['friday', [5]], ['Sunday sat SUN', [6, 7]],
      ['Saturdays', [6]], ['10.00 Sat', [6]], ['Sat10.00', [6]],
    ]);
  });
  it('reads Thai names with or without วัน', () => {
    check(parseWeekdays, [
      ['จันทร์', [1]], ['วันอังคาร', [2]], ['พุธ', [3]], ['พฤหัส', [4]], ['วันพฤหัสบดี', [4]], ['ศุกร์', [5]], ['วันเสาร์', [6]],
      ['อาทิตย์', [7]], ['เสาร์-อาทิตย์', [6, 7]], ['Sat / วันอาทิตย์', [6, 7]],
    ]);
  });
  it('does not expand ranges: only the named days count', () => {
    check(parseWeekdays, [['Mon-Fri', [1, 5]], ['จันทร์-ศุกร์', [1, 5]]]);
  });
  it('ignores words that merely start with a day, Thai abbreviations, planets and "per week"', () => {
    for (const value of ['Monsoon', 'Sunshine room', 'Saturn', 'Tu', 'Th', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.',
      'ดาวอังคาร', 'ดวงอาทิตย์', 'พระจันทร์', 'อาทิตย์ละ 2 ครั้ง', 'Synthetic', '']) {
      expect(parseWeekdays(value), value).toEqual([]);
    }
  });
});

describe('time fields', () => {
  it('parseTimeRange accepts every documented variant', () => {
    check(parseTimeRange, [
      ['17.00-18.30', range(1020, 90)], ['9.00-10.30', range(540, 90)], ['09:30-11:00', range(570, 90)], ['17.00 - 18.30', range(1020, 90)],
      ['17.00น.-18.30น.', range(1020, 90)], ['17.00 น. - 18.30 น.', range(1020, 90)], ['17.00น-18.30น', range(1020, 90)],
      ['17.00–18.30', range(1020, 90)], ['17.00~18.30', range(1020, 90)], ['17.00-18.30 (Sat)', range(1020, 90)],
      ['17:00-18:30Sat', range(1020, 90)], [' 13.30-15.00 ', range(810, 90)], ['06.00-07.00', range(360, 60)], ['20.30-22.00', range(1230, 90)],
    ]);
  });
  it('parseTimeRange sends a range with am/pm or a second time to review (null, so pattern_missing)', () => {
    for (const value of ['17.00-18.30-19.00', '6.00-7.30 pm', '6.00-7.30pm', '10.00-11.30, 13.00-14.30', '10.00-11.30 / 13.00-14.30']) {
      expect(parseTimeRange(value), value).toBeNull();
    }
  });
  it('parseTimeRange refuses times outside 06:00-22:00, reversed or empty ranges and other shapes', () => {
    for (const value of ['05.30-07.00', '21.00-22.30', '18.30-17.00', '17.00-17.00', '24.00-25.00', '17.60-18.30', '17.00-18.60',
      'Sat 17.00-18.30', '17-18.30', '17.00-18', '17.00-18.300', '17.000-18.30', '17.00 to 18.30', '17.00—18.30', '17.00.18.30', '']) {
      expect(parseTimeRange(value), value).toBeNull();
    }
  });
  it('parseStartTime accepts the start-time column spellings', () => {
    check(parseStartTime, [
      ['17h', 1020], ['1030h', 630], ['9h', 540], ['0930h', 570], ['930h', 570], ['17H', 1020], ['17 h', 1020], [' 17h ', 1020],
      ['17.30', 1050], ['17:30', 1050], ['17:30น.', 1050], ['17.30 น.', 1050], ['17.30น', 1050], ['6h', 360], ['22h', 1320],
    ]);
  });
  it('parseStartTime refuses times outside 06:00-22:00 and other shapes', () => {
    for (const value of ['5h', '0559h', '2201h', '2230h', '23h', '24h', '1060h', '17', '1730', '17h30', '17.3', 'h', '17.30-18.30', 'Sat 17h', '']) {
      expect(parseStartTime(value), value).toBeNull();
    }
  });
  it('formatHm pads hours and minutes and is total', () => {
    check(formatHm, [[0, '00:00'], [545, '09:05'], [1020, '17:00'], [1439, '23:59'], [-1, ''], [1440, ''], [12.5, ''], [Number.NaN, ''],
      [Number.POSITIVE_INFINITY, '']]);
    expect(formatHm(parseStartTime('0930h') ?? -1)).toBe('09:30');
    expect(formatHm(parseTimeRange('17.00-18.30')?.start ?? -1)).toBe('17:00');
  });
});

describe('normalizePhone keeps Thai mobile numbers only', () => {
  it('normalizes separators, the text apostrophe, +66 and a lost leading 0', () => {
    check(normalizePhone, [
      ['081-234-5678', '0812345678'], ["'0812345678", '0812345678'], ['+66 81 234 5678', '0812345678'], ['66812345678', '0812345678'],
      ['812345678', '0812345678'], ['612345678', '0612345678'], ['912345678', '0912345678'], ['(081) 234 5678', '0812345678'],
      ['โทร 081 234 5678', '0812345678'],
    ]);
  });
  it('refuses landlines, wrong lengths, two numbers in one cell and text', () => {
    for (const value of ['712345678', '02-123-4567', '081234567', '08123456789', '081-234-5678, 089-876-5432', '+1 415 555 0100', "'", 'none', '']) {
      expect(normalizePhone(value), value).toBeNull();
    }
  });
});

describe('codes and keys', () => {
  it('normalizeCode and isCodeShape', () => {
    check(normalizeCode, [['  AB12 ', 'ab12'], ['A123', 'a123'], ['Aé', 'aé'], ['', '']]);
    for (const code of ['ab12', 'a123', 'ab123', 'a12']) expect(isCodeShape(code), code).toBe(true);
    for (const code of ['abc12', 'ab1', 'ab1234', 'AB12', '12ab', 'ab-12', 'ab12 ', 'กข12', '']) expect(isCodeShape(code), code).toBe(false);
  });
  it('codeTokens finds lower-case letter and digit runs', () => {
    check(codeTokens, [['AB12 Python Start (Sat)', ['ab12', 'python', 'start', 'sat']], ['ab12/AB12-x', ['ab12', 'x']],
      ['รหัส ab12 ห้อง 3', ['ab12', '3']], ['', []]]);
  });
  it('roomKey and labelKey', () => {
    check(roomKey, [[' Room 3.1 ', 'ROOM3.1'], ['Room 31', 'ROOM31'], ['Rm. 3.', 'RM3'], ['room 3', 'ROOM3'], ['R.101 ', 'R101'], ['ห้อง 2', 'ห้อง2'], ['', '']]);
    check(labelKey, [['  Python   Start\tSat ', 'python start sat'], ['Café', 'café'], ['', '']]);
  });
  it('pidTokens splits on whitespace , ; | and /', () => {
    check(pidTokens, [['P001, P002;P003 | P004/P005  P001', ['P001', 'P002', 'P003', 'P004', 'P005']], ['P001', ['P001']], [' , ; ', []], ['', []]]);
  });
});

describe('statusHint', () => {
  it('finds whole closing words in English and Thai', () => {
    for (const value of ['Closed', 'CLOSE', 'class ended', 'The End', 'finish', 'finished', 'cancel', 'Cancelled', 'canceled', 'stop', 'Stopped',
      'drop', 'dropped', 'end-of-term', 'จบแล้ว', 'ปิดคลาส', 'ยกเลิก', 'หยุดเรียน', 'พักเรียน', 'ปิดเทอม']) expect(statusHint(value), value).toBe('closed');
  });
  it('finds whole open words in English and Thai, and ปิด inside เปิด is not closing', () => {
    for (const value of ['Active', 'open', 'Running', 'ongoing', 'OPEN (Sat)', 'เปิด', 'เปิดสอน', 'กำลังเรียน', 'เรียนอยู่']) {
      expect(statusHint(value), value).toBe('open');
    }
  });
  it('is unknown for part-words, both kinds, negations and nothing', () => {
    for (const value of ['weekend', 'weekend class', 'attend', 'attended', 'endless', 'reopened', 'inactive', 'open and closed', 'Active - ended',
      'เปิด/ปิด', 'not active', "isn't closed", 'ยังไม่จบ', 'ไม่เปิด', 'Synthetic note', '']) expect(statusHint(value), value).toBe('unknown');
  });
});

describe('displayName', () => {
  const rows: Array<[string, string, string | null, boolean]> = [
    ['ด.ช. สมชาย ใจดี', '', 'สมชาย', true], ['สมชาย ใจดี (บอส)', '', 'บอส', false], ['', 'Mr. John Smith', 'John', true],
    ['บอส', '', 'บอส', false], ['ด.ช.สมชาย', '', 'สมชาย', false], ['ดช. สมชาย', '', 'สมชาย', false], ['ดญ.สมหญิง', '', 'สมหญิง', false],
    ['เด็กหญิงสมหญิง ใจงาม', '', 'สมหญิง', true], ['ด.ญ.สมหญิง ใจงาม (น้องมายด์)', '', 'มายด์', false],
    ['สมชาย ใจดี （บอส）', '', 'บอส', false], ['สมชาย ใจดี [บอส]', '', 'บอส', false], ['สมชาย ใจดี (บอส บีม)', '', 'บอส', true],
    ['สมชาย () (บอส)', '', 'บอส', false], ['สมชาย ใจดี (น้อง)', '', 'สมชาย', true], ['น้องบอส', '', 'บอส', false],
    ['ด.ช. น้อง บอส', '', 'บอส', false], ['นายสมชาย ใจดี', '', 'สมชาย', true], ['นางสาวสมหญิง ใจงาม', '', 'สมหญิง', true],
    ['น.ส. สมหญิง ใจงาม', '', 'สมหญิง', true], ['นายน์', '', 'นายน์', false], ['สมชาย\u200Bใจดี', '', 'สมชาย', true],
    ['Mr. Smith', '', 'Smith', true], ['(Miss Jane)', '', 'Jane', true],
  ];
  it('uses the bracketed nickname, a one-word name or the first given name, without titles', () => {
    for (const [child, english, name, review] of rows) expect(displayName(child, english), child || english).toEqual({ name, review });
  });
  it('falls back to the English name, always reviewed, only when the child name gives none', () => {
    const fallback: Array<[string, string, string | null]> = [
      ['', 'Boss', 'Boss'], ['', 'Miss Jane Doe', 'Jane'], ['', 'Missy', 'Missy'], ['', 'MASTER Tom Smith', 'Tom'], ['', 'Mr.John', 'John'],
      ['ด.ช.', 'Boss', 'Boss'], ['-', 'Boss', 'Boss'], ['บอส2', 'Boss', 'Boss'], ['', '', null], ['-', '', null], ['ด.ช.', 'Mr.', null],
    ];
    for (const [child, english, name] of fallback) expect(displayName(child, english), `${child}|${english}`).toEqual({ name, review: true });
  });
  it('refuses digits, @, /, :, commas, control characters and names over 40 code points', () => {
    for (const value of ['บอส2', '๒บอส', 'boss@example.test', 'สมชาย/บอส', '12:30', 'Smith, John', 'บอส\u0007', 'ก'.repeat(41)]) {
      expect(displayName(value, ''), value).toEqual({ name: null, review: true });
    }
    // A run of Thai letters over 10 code points may be a given name and surname written together: reviewed.
    expect(displayName('ก'.repeat(40), '')).toEqual({ name: 'ก'.repeat(40), review: true });
    expect(displayName('ก'.repeat(10), '')).toEqual({ name: 'ก'.repeat(10), review: false });
  });
  it('never returns a surname or a full name', () => {
    for (const [child, english, surname] of [['ด.ช. สมชาย ใจดี', '', 'ใจดี'], ['เด็กชายสมชาย ใจดี', '', 'ใจดี'], ['สมหญิง ใจงาม', '', 'ใจงาม'],
      ['', 'Mr. John Smith', 'Smith'], ['', 'John Smith', 'Smith'], ['Smith, John', '', 'Smith'], ['', 'SMITH, John', 'SMITH']]) {
      const result = displayName(child, english);
      expect(result.name?.includes(surname) ?? false, child || english).toBe(false);
      expect(result.review, child || english).toBe(true);
    }
  });
});

describe('course suggestions', () => {
  it('suggestPayLevel takes the first matching rule', () => {
    check(suggestPayLevel, [
      ['Coding Knight', 'coding-knight'], ['codingknight Sat', 'coding-knight'], ['Mars Academy', 'mars-academy'],
      ['Unity Game Design', 'unity-game-design'], ['Game Design', 'game-design'], ['GameDesign', 'game-design'], ['Roblox Studio', 'game-design'],
      ['Python Start', 'python-start'], ['PythonPro', 'python-pro'], ['Python Pro 2', 'python-pro'], ['Front-end', 'front-end'],
      ['Frontend', 'front-end'], ['front - end', 'front-end'], ['Coding Knight with Unity', 'coding-knight'],
      ['Scratch', null], ['Visual Programming', null], ['Python', null], ['', null],
    ]);
  });
  it('suggestKind: catch-up is CUD, intro or trial is IL, make-up stays regular', () => {
    check(suggestKind, [
      ['Intro lesson', 'IL'], ['ทดลองเรียน', 'IL'], ['Free trial', 'IL'], ['Python IL', 'IL'], ['Catch up', 'CUD'], ['catch-up', 'CUD'],
      ['Catchup', 'CUD'], ['CUD Sat', 'CUD'], ['Intro catch-up', 'CUD'], ['เรียนชดเชย', 'regular'], ['Make-up class', 'regular'],
      ['Python Start', 'regular'], ['April', 'regular'], ['Brazil', 'regular'], ['CUDDLE', 'regular'], ['', 'regular'],
    ]);
  });
});
