/** Pure history parsing. No database, filesystem, logging or account creation. */
export type Parsed<T> = { value: T | null; problems: string[] };
const ok = <T>(value: T): Parsed<T> => ({ value, problems: [] });
const bad = <T>(code: string): Parsed<T> => ({ value: null, problems: [code] });

function bangkokDate(day: number, month: number, year: number, hour: number, minute: number, second = 0): string | null {
  if (year < 2000 || year > 2099 || month < 1 || month > 12 || day < 1 || hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) return null;
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return new Date(date.getTime() - 7 * 60 * 60 * 1000).toISOString();
}

/** Two-digit years mean 20xx only for the documented historical form. */
export function parseTimestamp(input: string): Parsed<string> {
  const value = input.trim();
  const old = /^(\d{1,2})\/(\d{1,2})\/(\d{2}):(\d{2})(\d{2})$/.exec(value);
  const modern = /^(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  const match = old || modern;
  if (!match) return bad('timestamp_format');
  const year = Number(match[3]) + (old ? 2000 : 0);
  const parsed = bangkokDate(Number(match[1]), Number(match[2]), year, Number(match[4]), Number(match[5]), Number(match[6] || 0));
  return parsed ? ok(parsed) : bad('timestamp_invalid');
}

/** Yearless session dates inherit the form timestamp's Bangkok year, never the machine year. */
export function parseSessionTime(input: string, submittedAt: string): Parsed<string> {
  const full = parseTimestamp(input);
  if (full.value) return full;
  if (full.problems.includes('timestamp_invalid')) return bad('session_time_invalid');
  const match = /^(\d{1,2})\/(\d{1,2}),?\s+(\d{1,2}):(\d{2})$/.exec(input.trim());
  if (!match) return bad('session_time_format');
  const submitted = Date.parse(submittedAt);
  if (!Number.isFinite(submitted)) return bad('submission_required_for_year');
  const year = new Date(submitted + 7 * 60 * 60 * 1000).getUTCFullYear();
  const parsed = bangkokDate(Number(match[1]), Number(match[2]), year, Number(match[3]), Number(match[4]));
  if (!parsed) return bad('session_time_invalid');
  const candidate = Date.parse(parsed);
  // Do not silently move a yearless January session almost a year backwards
  // near New Year, or a December session forwards. A closer adjacent year is
  // evidence of ambiguity, not permission to choose that year automatically.
  const nearerYear = [year - 1, year + 1].some(otherYear => {
    const alternative = bangkokDate(Number(match[1]), Number(match[2]), otherYear, Number(match[3]), Number(match[4]));
    return alternative !== null && Math.abs(Date.parse(alternative) - submitted) < Math.abs(candidate - submitted);
  });
  if (candidate > submitted + 24 * 60 * 60 * 1000 || nearerYear) return bad('session_year_ambiguous');
  return ok(parsed);
}

export function parseDuration(input: string): Parsed<number> {
  const value = input.trim().toLowerCase().replace(/\s+/g, ' ');
  // These are documented form spellings, not general decimal hours.
  if (value === '1.3') return ok(90);
  const clock = /^(\d{1,2}):(\d{2})$/.exec(value);
  const units = /^(?:(\d{1,2})\s*(?:hr|hrs|hour|hours|ชม\.?|ชั่วโมง))?(?:\s*(\d{1,3})\s*(?:min|mins|minute|minutes|นาที))?$/.exec(value);
  let minutes: number;
  if (clock) {
    if (Number(clock[2]) >= 60) return bad('duration_invalid');
    minutes = Number(clock[1]) * 60 + Number(clock[2]);
  } else if (units && (units[1] || units[2])) {
    if (units[1] && Number(units[2] || 0) >= 60) return bad('duration_invalid');
    minutes = Number(units[1] || 0) * 60 + Number(units[2] || 0);
  } else return bad('duration_unrecognized');
  return Number.isSafeInteger(minutes) && minutes > 0 && minutes <= 1440 ? ok(minutes) : bad('duration_invalid');
}

export function parseAttendance(input: string): Parsed<{ present: number; total: number }> {
  // Student names are deliberately not extracted or returned by this field parser.
  const match = /^(\d+)\s*\/{1,2}\s*(\d+)(?:\s*\([^]*\))?$/.exec(input.trim());
  if (!match) return bad('attendance_format');
  const present = Number(match[1]), total = Number(match[2]);
  return Number.isSafeInteger(present) && Number.isSafeInteger(total) && present <= total
    ? ok({ present, total }) : bad('attendance_invalid');
}

export function parseLessons(input: string): Parsed<string[]> {
  const value = input.trim();
  if (!value) return bad('lessons_missing');
  if (!/^M\d+L\d+(?:\s*(?:\+|,)\s*M\d+L\d+)*$/i.test(value)) return bad('lessons_need_mapping');
  const lessons = value.toUpperCase().match(/M\d+L\d+/g)!;
  if (lessons.some(lesson => /^M0+L|L0+$/.test(lesson))) return bad('lessons_invalid');
  return ok([...new Set(lessons)]);
}

export type HistoryFields = {
  timestamp: string; sessionTime: string; duration: string; attendance: string; lessons: string;
};
export function parseHistoryFields(raw: HistoryFields) {
  const submittedAt = parseTimestamp(raw.timestamp);
  const startsAt = parseSessionTime(raw.sessionTime, submittedAt.value || '');
  const duration = parseDuration(raw.duration);
  const attendance = parseAttendance(raw.attendance);
  const lessons = parseLessons(raw.lessons);
  const problems = [...submittedAt.problems, ...startsAt.problems, ...duration.problems, ...attendance.problems, ...lessons.problems];
  return {
    submittedAt: submittedAt.value, startsAt: startsAt.value, durationMinutes: duration.value,
    attendance: attendance.value, lessons: lessons.value,
    // Unrecognized lesson descriptions remain in raw import storage, not guessed IDs.
    status: 'imported' as const, payable: false as const,
    needsReview: problems.length > 0, problems,
  };
}
