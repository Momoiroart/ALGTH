// Fixed labels only. No examples, inferred field names, or source-derived keys.
const clock = '(?:[01]?\\d|2[0-3]):[0-5]\\d';
const weekday = /^(?:mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?|(?:วัน)?(?:จันทร์|อังคาร|พุธ|พฤหัสบดี|ศุกร์|เสาร์|อาทิตย์))$/i;
const patterns = {
  dateLike: /^(?:\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2})$/,
  excelSerialLike: /^(?:[2-7]\d{4})(?:\.\d+)?$/,
  timeLike: new RegExp(`^${clock}$`),
  timeRangeLike: new RegExp(`^${clock}\\s*[-–—]\\s*${clock}$`),
  weekdayNameLike: weekday,
  emailLike: /[^\s@]+@[^\s@]+\.[^\s@]+/,
  phoneLike: /(?:^|[^\d])(?:0[2-9](?:[ .()-]*\d){7,8}|\+66[2-9](?:[ .()-]*\d){7,8})(?!\d)/,
  urlLike: /(?:https?:\/\/|www\.)\S+/i,
  lineIdLike: /(?:line\s*[:=]\s*|@)[a-z0-9._-]{4,20}/i,
  codeLike: /^(?=[a-z0-9/_-]*[a-z])(?=[a-z0-9/_-]*\d)[a-z0-9/_-]+$/i,
  integer: /^[+-]?\d+$/,
  decimal: /^[+-]?\d+\.\d+$/,
  moneyLike: /^(?:฿\s*[+-]?\d+(?:,\d{3})*(?:\.\d{1,2})?|[+-]?\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?)$/,
  boolean: /^(?:true|false|yes|no|ใช่|ไม่ใช่)$/i,
  latinNameLike: /(?:^|[^A-Za-z])[A-Z][a-z]+[ \t]+[A-Z][a-z]+(?:$|[^A-Za-z])/,
  thaiTwoWordNameLike: /[\u0E01-\u0E3A\u0E40-\u0E4E]{2,}\s+[\u0E01-\u0E3A\u0E40-\u0E4E]{2,}/,
};
export function newShapes() {
  return {
    counts: Object.fromEntries([...Object.keys(patterns), 'thaiText', 'latinText', 'mixedText'].map(key => [key, 0])),
    lengths: { '1-3': 0, '4-10': 0, '11-30': 0, '31+': 0 },
    distinct: new Set(),
    oversized: false,
  };
}
export function addShape(state, value) {
  if (value.length > 320) { state.oversized = true; return; }
  for (const [key, pattern] of Object.entries(patterns)) {
    if (pattern.test(value)) state.counts[key]++;
  }
  const thai = /[\u0E01-\u0E3A\u0E40-\u0E4E]/.test(value);
  const latin = /[a-z]/i.test(value);
  if (thai && latin) state.counts.mixedText++;
  else if (thai) state.counts.thaiText++;
  else if (latin) state.counts.latinText++;
  const length = [...value].length;
  state.lengths[length <= 3 ? '1-3' : length <= 10 ? '4-10' : length <= 30 ? '11-30' : '31+']++;
  // Only enough distinct values to establish the final bucket; never serialize.
  if (state.distinct.size <= 100) state.distinct.add(value);
}
export function shapeReport(state, filled, basePrintedCounts = [], rows = filled) {
  const scriptComplement = filled - state.counts.thaiText - state.counts.latinText - state.counts.mixedText;
  const printed = [0, rows, filled, ...basePrintedCounts, ...Object.values(state.counts), ...Object.values(state.lengths), scriptComplement];
  // Published aggregates can disclose rare populations through subtraction.
  if (state.oversized || filled < 5 || printed.some((a, index) => printed.slice(index + 1).some(b => {
    const difference = Math.abs(a - b);
    return difference > 0 && difference < 5;
  }))) return 'suppressed';
  const n = state.distinct.size;
  return {
    counts: state.counts,
    lengths: state.lengths,
    distinctBucket: n === 1 ? '1' : n <= 5 ? '2-5' : n <= 20 ? '6-20' : n <= 100 ? '21-100' : '100+',
    looksPersonal: ['emailLike', 'phoneLike', 'urlLike', 'lineIdLike', 'thaiTwoWordNameLike', 'latinNameLike'].some(key => state.counts[key] >= 5),
  };
}
