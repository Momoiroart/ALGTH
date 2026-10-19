// Rule 38b: these fields and no others. No free text.
export const CONSENT_VERSION = 'draft-2026-10-19';
export const MAX_CHILDREN = 4;
export type TimeBand = 'morning' | 'afternoon' | 'evening' | 'any';
export type ChildDraft = { nickname: string; birth_year: string };
export type RegistrationDraft = {
  email: string; contact_name: string; phone: string; children: ChildDraft[];
  course_id: string; weekdays: number[]; time_band: TimeBand; consent: boolean;
};
export type FieldError = 'email' | 'contact_name' | 'phone' | 'nickname' | 'birth_year' | 'consent' | 'token';
export type Outcome = 'thanks' | 'invalid' | 'closed' | 'unavailable';

export const emptyDraft = (): RegistrationDraft => ({ email: '', contact_name: '', phone: '', children: [{ nickname: '', birth_year: '' }], course_id: '', weekdays: [], time_band: 'any', consent: false });

/** Birth years for ages 2 to 20, newest first. */
export const birthYears = (now = new Date()) => Array.from({ length: 19 }, (_, i) => now.getFullYear() - 2 - i);

// Thai numbers: 0 and 8-9 more digits, or +66 and 8-9 digits; spaces and dashes allowed while typing.
export const phoneOk = (value: string) => /^(0\d{8,9}|\+66\d{8,9})$/.test(value.replace(/[\s-]/g, ''));
const emailOk = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) && value.trim().length <= 254;

/** Field errors: keys like 'email' or 'children.1.nickname'. */
export function draftErrors(draft: RegistrationDraft, token: string, now = new Date()): Record<string, FieldError> {
  const errors: Record<string, FieldError> = {};
  if (!emailOk(draft.email)) errors.email = 'email';
  if (!draft.contact_name.trim()) errors.contact_name = 'contact_name';
  if (!phoneOk(draft.phone)) errors.phone = 'phone';
  const years = birthYears(now);
  draft.children.forEach((child, i) => {
    if (!child.nickname.trim()) errors[`children.${i}.nickname`] = 'nickname';
    if (!years.includes(Number(child.birth_year))) errors[`children.${i}.birth_year`] = 'birth_year';
  });
  if (!draft.consent) errors.consent = 'consent';
  if (!token) errors.token = 'token';
  return errors;
}

export function submitBody(draft: RegistrationDraft, token: string) {
  return {
    email: draft.email.trim().toLowerCase(), contact_name: draft.contact_name.trim(), phone: draft.phone.trim(),
    children: draft.children.slice(0, MAX_CHILDREN).map(child => ({ nickname: child.nickname.trim(), birth_year: Number(child.birth_year) })),
    course_id: draft.course_id || null, weekdays: [...draft.weekdays].sort((a, b) => a - b), time_band: draft.time_band,
    consent_version: CONSENT_VERSION, turnstile_token: token,
  };
}

/** The edge function's replies (403 origin_not_allowed reads as unavailable): the same thank-you whether or not the email is known (38f). */
export function outcomeFor(status: number): Outcome {
  return status === 202 || status === 200 ? 'thanks' : [400, 413, 415].includes(status) ? 'invalid' : status === 503 ? 'closed' : 'unavailable';
}

export type RegistrationInfo = { open: boolean; site_key?: string; courses: { id: string; name: string }[] };
export function readInfo(value: unknown): RegistrationInfo {
  const v = value as { open?: unknown; site_key?: unknown; courses?: unknown };
  if (!v || typeof v.open !== 'boolean') throw new Error('unavailable');
  const courses = Array.isArray(v.courses) ? v.courses.filter((c): c is { id: string; name: string } => typeof c?.id === 'string' && typeof c?.name === 'string') : [];
  return { open: v.open && typeof v.site_key === 'string' && !!v.site_key, site_key: typeof v.site_key === 'string' ? v.site_key : undefined, courses };
}
