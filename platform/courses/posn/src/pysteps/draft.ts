// POSN Python E1 (TEAM_CHAT 02:08, the Owner's approval 02:11): the step player's worksheet draft, v2. It keeps where the
// child was (`at`), each step's answer with the recorded run of the child's own pick and the rescue, the programs, the last
// Run of each code step and ONE previous round (Practise again keeps it, the Owner: "keep one"). Every read and every write
// goes through `clean`, a whitelist: a hidden case's input or expected lines, a model ("Show me how") program or a case list
// never reach the draft; a code step's verdict keeps only its pass counts.
import type { StepRescue } from '../PyStepsPlayer.tsx';

export type DraftRun = { out: string; error: string | null };
/** marked (O14): a pick or typed step's answer from "Show me how", marked on screen until the child picks it and Checks. */
export type DraftAnswer = { answer: string; correct: boolean; awarded: number; unchecked?: true; run?: DraftRun; shown?: boolean; marked?: string; rescue?: StepRescue; cases?: { passed: number; total: number } };
/** A code step's last Run (first example's input): how it ended, the screen, Python's error and its line; starter: a fix
 * step's starter as given (shown as "wrong first" again on a visit). */
export type DraftLast = { kind: 'ok' | 'error' | 'stepCap' | 'timeout'; out: string; error: string | null; line: number | null; starter?: boolean };
export type DraftRound = { finishedAt: number; answers: Record<string, DraftAnswer>; code: Record<string, string> };
export type Saved = {
  v: 2; at?: string; savedAt?: number; answers: Record<string, DraftAnswer>; seen: string[]; code: Record<string, string>;
  wrong: Record<string, number>; last: Record<string, DraftLast>; prev?: DraftRound;
};

export const OUT_MAX = 2048; export const ERROR_MAX = 8192; export const DRAFT_MAX = 60000;
const KINDS = ['ok', 'error', 'stepCap', 'timeout'];
export const emptyDraft = (): Saved => ({ v: 2, answers: {}, seen: [], code: {}, wrong: {}, last: {} });

const bytes = (text: string) => new TextEncoder().encode(text).length;
/** At most `max` UTF-8 bytes, never half a character. */
const cut = (text: string, max: number) => {
  const all = new TextEncoder().encode(text);
  return all.length <= max ? text : new TextDecoder().decode(all.slice(0, max)).replace(/�+$/, '');
};
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const str = (value: unknown): value is string => typeof value === 'string';
const count = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;
const map = <T>(value: unknown, each: (item: unknown) => T | undefined): Record<string, T> => record(value)
  ? Object.fromEntries(Object.entries(value).flatMap(([key, item]) => { const kept = each(item); return kept === undefined ? [] : [[key, kept]]; })) : {};

const run = (value: unknown): DraftRun | undefined => record(value) && str(value.out) && (value.error === null || str(value.error))
  ? { out: cut(value.out, OUT_MAX), error: str(value.error) ? cut(value.error, ERROR_MAX) : null } : undefined;
const rescue = (value: unknown): StepRescue | undefined => {
  if (!record(value)) return undefined;
  if (count(value.right) && count(value.missing) && Array.isArray(value.wrongIds)) return { right: value.right, wrongIds: value.wrongIds.filter(str).slice(0, 32), missing: value.missing };
  if ((value.line === null || count(value.line)) && count(value.lines)) return { line: value.line as number | null, lines: value.lines };
  return undefined;
};
const answer = (value: unknown): DraftAnswer | undefined => {
  if (!record(value) || !str(value.answer) || typeof value.correct !== 'boolean') return undefined;
  const kept: DraftAnswer = { answer: value.answer, correct: value.correct, awarded: typeof value.awarded === 'number' && Number.isFinite(value.awarded) ? value.awarded : 0 };
  if (value.unchecked === true) { kept.unchecked = true; kept.correct = false; kept.awarded = 0; return kept; }
  const ran = run(value.run); if (ran) kept.run = ran;
  if (value.shown === true) kept.shown = true;
  if (value.shown === true && str(value.marked)) kept.marked = cut(value.marked, OUT_MAX);
  const rescued = rescue(value.rescue); if (rescued) kept.rescue = rescued;
  if (record(value.cases) && count(value.cases.passed) && count(value.cases.total)) kept.cases = { passed: value.cases.passed, total: value.cases.total };
  return kept;
};
const last = (value: unknown): DraftLast | undefined => record(value) && str(value.kind) && KINDS.includes(value.kind) && str(value.out)
  && (value.error === null || str(value.error)) && (value.line === null || count(value.line))
  ? { kind: value.kind as DraftLast['kind'], out: cut(value.out, OUT_MAX), error: str(value.error) ? cut(value.error, ERROR_MAX) : null, line: value.line as number | null, ...(value.starter === true ? { starter: true } : {}) } : undefined;
const text = (value: unknown) => (str(value) ? value : undefined);

/** Only the fields above, each of its own type (v1 and v2 both read); anything else is dropped. */
export function clean(value: unknown): Saved {
  if (!record(value) || (value.v !== 1 && value.v !== 2) || !record(value.answers)) return emptyDraft();
  const draft: Saved = {
    v: 2, answers: map(value.answers, answer), seen: Array.isArray(value.seen) ? value.seen.filter(str) : [], code: map(value.code, text),
    wrong: map(value.wrong, n => (count(n) && n > 0 ? n : undefined)), last: map(value.last, last),
  };
  if (str(value.at)) draft.at = value.at;
  if (typeof value.savedAt === 'number' && Number.isFinite(value.savedAt)) draft.savedAt = value.savedAt;
  const prev = value.prev;
  if (record(prev) && typeof prev.finishedAt === 'number' && Number.isFinite(prev.finishedAt)) draft.prev = { finishedAt: prev.finishedAt, answers: map(prev.answers, answer), code: map(prev.code, text) };
  return draft;
}
export const readDraft = (code: string): Saved => { try { return clean(JSON.parse(code)); } catch { return emptyDraft(); } };

/** The draft as saved: cleaned, stamped, and under DRAFT_MAX bytes by dropping the previous round (its programs too), then
 * the last Runs' screens, then the answers' runs, then cutting the longest programs and typed answers. */
export function serializeDraft(saved: Saved, now = Date.now()): string {
  const draft = clean({ ...saved, savedAt: now });
  let json = JSON.stringify(draft);
  const over = () => bytes(json = JSON.stringify(draft)) > DRAFT_MAX;
  if (bytes(json) > DRAFT_MAX) delete draft.prev;
  if (over()) for (const each of Object.values(draft.last)) each.out = '';
  if (over()) for (const each of Object.values(draft.answers)) delete each.run;
  // Last the programs, then typed answers: the longest text is cut by the excess until the draft fits (JSON never spends
  // fewer bytes than the text, so cutting k bytes saves at least k). A draft never goes over the cap (E1 review P3).
  const texts: [Record<string, string>, string][] = [...Object.keys(draft.code).map(key => [draft.code, key] as [Record<string, string>, string]),
    ...Object.values(draft.answers).map(each => [each as unknown as Record<string, string>, 'answer'] as [Record<string, string>, string])];
  while (over()) {
    const longest = texts.reduce<[Record<string, string>, string] | undefined>((best, each) => (!best || bytes(each[0][each[1]]) > bytes(best[0][best[1]]) ? each : best), undefined);
    const size = longest ? bytes(longest[0][longest[1]]) : 0;
    // shortcut: nothing left to cut (thousands of steps) saves an empty round rather than fail the column's check; none of our lessons comes near.
    if (!longest || !size) return JSON.stringify({ ...emptyDraft(), at: draft.at, savedAt: draft.savedAt });
    longest[0][longest[1]] = cut(longest[0][longest[1]], Math.max(0, size - (bytes(json) - DRAFT_MAX)));
  }
  return json;
}

/** Where a visit opens: the saved step, unless it is past the furthest step the child may open (every step before it
 * right, as Next allows, or a step right in the last round, which the child may go straight to: Relief 11:18); otherwise,
 * and with no saved step, that furthest step. */
export function resumeAt(steps: readonly { id: string }[], saved: Saved) {
  const open = steps.findIndex(step => !saved.answers[step.id]?.correct);
  const furthest = open < 0 ? steps.length - 1 : open;
  const wanted = saved.at === undefined ? -1 : steps.findIndex(step => step.id === saved.at);
  return wanted >= 0 && (wanted <= furthest || !!saved.prev?.answers[saved.at!]?.correct) ? wanted : furthest;
}
