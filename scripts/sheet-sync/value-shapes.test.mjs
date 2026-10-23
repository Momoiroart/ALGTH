import test from 'node:test';
import assert from 'node:assert/strict';
import { newShapes, addShape, shapeReport } from './value-shapes.mjs';
import { profileCsv } from './profile-sheet.mjs';

const quote = value => `"${value.replaceAll('"', '""')}"`;
const report = values => profileCsv(`PRIVATE_HEADER_CANARY\n${values.map(quote).join('\n')}`, { shapes: true });
const repeated = value => report(Array(5).fill(value)).columns[0].shapes;

test('all requested shapes use fixed labels and aggregate counts', () => {
  for (const [key, value] of Object.entries({
    dateLike: '20/10/2026', excelSerialLike: '45000', timeLike: '09:30',
    timeRangeLike: '09:30–11:00', weekdayNameLike: 'วันจันทร์',
    emailLike: 'canary@example.invalid', phoneLike: '081-234-5678',
    urlLike: 'https://example.invalid/private', lineIdLike: 'line: fake_handle',
    codeLike: 'SYN-123', integer: '-123', decimal: '12.25', moneyLike: '฿1,000',
    boolean: 'true', thaiTwoWordNameLike: 'สมมติ ทดสอบ',
    thaiText: 'ทดสอบ', latinText: 'synthetic', mixedText: 'ทดสอบ synthetic',
  })) {
    const result = repeated(value);
    assert.notEqual(result, 'suppressed', key);
    assert.equal(result.counts[key], 5, key);
    assert.equal(result.distinctBucket, '1');
  }
  assert.equal(repeated('2026-10-20').counts.dateLike, 5);
  assert.equal(repeated('Monday').counts.weekdayNameLike, 5);
  assert.equal(repeated('1,000').counts.moneyLike, 5);
  assert.equal(repeated('25:99').counts.timeLike, 0);
});

test('length and distinct buckets have fixed boundaries', () => {
  for (const [value, bucket] of [['abc', '1-3'], ['abcd', '4-10'], ['a'.repeat(11), '11-30'], ['a'.repeat(31), '31+']]) {
    assert.equal(repeated(value).lengths[bucket], 5);
  }
  for (const [count, expected] of [[1, '1'], [2, '2-5'], [5, '2-5'], [6, '6-20'], [20, '6-20'], [21, '21-100'], [100, '21-100'], [101, '100+']]) {
    const values = Array.from({ length: count }, (_, i) => `SYN-${String(i).padStart(3, '0')}`);
    const result = report([...values, ...values, ...values, ...values, ...values]).columns[0].shapes;
    assert.equal(result.distinctBucket, expected);
  }
});

test('rare bins and small complements suppress all shape metadata', () => {
  for (const values of [
    ['abc'], [], [...Array(5).fill('abcd'), 'a'],
    [...Array(99).fill('canary@example.invalid'), 'something'],
    [...Array(5).fill('something'), 'canary@example.invalid'],
  ]) {
    assert.equal(report(values).columns[0].shapes, 'suppressed');
  }
});

test('personal hint includes contact shapes and conservative name heuristic', () => {
  for (const value of ['canary@example.invalid', '0812345678', '@fake_line', 'https://example.invalid', 'สมมติ ทดสอบ']) {
    assert.equal(repeated(value).looksPersonal, true);
  }
  assert.equal(repeated('SYN-123').looksPersonal, false);
  assert.equal(report([...Array(5).fill('สมมติ ทดสอบ'), ...Array(5).fill('ทดสอบข้อความ')]).columns[0].shapes.looksPersonal, true);
  assert.equal(report([...Array(5).fill('สมมติ ทดสอบ'), ...Array(10).fill('ทดสอบข้อความ')]).columns[0].shapes.looksPersonal, true);
});

test('no values, headers, samples or distinct values are serialized', () => {
  const value = 'PRIVATE_BODY_CANARY@example.invalid';
  const output = JSON.stringify(report(Array(5).fill(value)));
  assert.ok(!output.includes(value));
  assert.ok(!output.includes('PRIVATE_HEADER_CANARY'));
  assert.ok(!output.includes('example.invalid'));
  assert.ok(!output.includes('samples'));
});

test('large unrecognized cells stay bounded and do not match code', () => {
  const value = `${'a1'.repeat(10000)}!`;
  assert.equal(repeated(value), 'suppressed');
});
for (const [name, counts, base] of [
  ['integer minus Excel serial', {integer:20,excelSerialLike:17}, []],
  ['shape boolean minus base boolean', {boolean:20}, [17]],
  ['integer minus phone', {integer:20,phoneLike:17}, []],
  ['filled minus Thai minus Latin', {thaiText:17,latinText:20}, []],
]) {
  test(`suppresses subtraction disclosure: ${name}`, () => {
    const state = newShapes(); Object.assign(state.counts,counts);
    state.lengths['4-10']=40; state.distinct.add('PRIVATE_COUNT_CANARY');
    assert.ok(Object.values(state.counts).every(n=>n===0 || (n>=5 && 40-n>=5)));
    assert.equal(shapeReport(state,40,base,40),'suppressed');
  });
}
test('names and contact patterns are found anywhere in bounded cells', () => {
  for (const value of [
    '\u0e14.\u0e0a.\u0e2a\u0e21\u0e21\u0e15\u0e34 \u0e17\u0e14\u0e2a\u0e2d\u0e1a',
    '\u0e14.\u0e0d.\u0e2a\u0e21\u0e21\u0e15\u0e34 \u0e17\u0e14\u0e2a\u0e2d\u0e1a',
    '\u0e40\u0e14\u0e47\u0e01\u0e2b\u0e0d\u0e34\u0e07 \u0e2a\u0e21\u0e21\u0e15\u0e34 \u0e17\u0e14\u0e2a\u0e2d\u0e1a',
    'Student: First Last (synthetic)', 'Tel 081.234.5678', '02-123-4567',
    'Call 0812345678 / 0898765432', 'mail fake@example.invalid please',
  ]) assert.equal(repeated(value).looksPersonal,true,value);
});
test('names in only twenty percent of a column still raise the personal hint', () => {
  assert.equal(report([...Array(5).fill('First Last'),...Array(20).fill('SYNTHETIC')]).columns[0].shapes.looksPersonal,true);
});
test('oversized cells suppress rather than return a false-safe personal flag', () => {
  const state=newShapes(); addShape(state,'a'.repeat(400000)+'@private.invalid');
  for(let i=0;i<9;i++)addShape(state,'SYN-123');
  assert.equal(shapeReport(state,10),'suppressed');
  assert.equal(state.distinct.size,1);
  assert.equal(JSON.stringify(state).includes('private.invalid'),false);
});
