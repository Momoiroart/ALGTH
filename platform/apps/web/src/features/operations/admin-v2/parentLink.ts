/**
 * Owner #10775 / #11777 (Admin Q1-Q7): the admin makes a parent account and links it to one pupil in one step (Edge
 * `link-parent`). Pure helpers: the request body, the reply check, the "Copy for LINE" message and the error text.
 */
export type ParentCard = { user_id: string; email: string; temporary_password: string };
export type LinkParentReply = { ok: true; created: boolean; already_linked: boolean; parent_id: string; display_name?: string; card: ParentCard | null };
export type LinkParentForm = { email: string; name: string; phone: string; line_id: string; consent: boolean };
export const EMPTY_LINK_FORM: LinkParentForm = { email: '', name: '', phone: '', line_id: '', consent: false };

/** The Edge body. The request id stays the same while the admin retries one form, so a lost reply never makes two accounts. */
export function linkParentBody(requestId: string, studentId: string, form: LinkParentForm) {
  const optional = (value: string) => value.trim() || undefined;
  return { request_id: requestId, student_id: studentId, email: form.email.trim(), consent: form.consent,
    name: optional(form.name), phone: optional(form.phone), line_id: optional(form.line_id) };
}

export function isLinkParentReply(value: unknown): value is LinkParentReply {
  const r = value as Partial<LinkParentReply> | null;
  if (!r || r.ok !== true || typeof r.parent_id !== 'string' || !r.parent_id || typeof r.created !== 'boolean' || typeof r.already_linked !== 'boolean') return false;
  if (r.card === null) return true;
  const c = r.card as Partial<ParentCard> | undefined;
  return !!c && typeof c.user_id === 'string' && typeof c.email === 'string' && typeof c.temporary_password === 'string';
}

/** Input checks before the call, the same rules the server uses; null = fine, else the field that is wrong. */
export function linkParentProblem(form: LinkParentForm): 'email' | 'phone' | 'line' | 'consent' | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return 'email';
  if (form.phone.trim() && !/^[0-9+() -]{6,30}$/.test(form.phone.trim())) return 'phone';
  if (form.line_id.trim() && !/^[A-Za-z0-9._@-]{1,50}$/.test(form.line_id.trim())) return 'line';
  if (!form.consent) return 'consent';
  return null;
}

/** The message the admin pastes into LINE (Q4 b): where to sign in, the email and the password, in the page's language. */
export function lineMessage(card: ParentCard, child: string, signInUrl: string, locale: 'en' | 'th') {
  return locale === 'th'
    ? `บัญชีผู้ปกครองของ ${child} ที่ Algorithmics\nเข้าสู่ระบบ: ${signInUrl}\nเลือก "ผู้ปกครอง ครู หรือผู้ดูแล"\nอีเมล: ${card.email}\nรหัสผ่าน: ${card.temporary_password}`
    : `Parent account for ${child} at Algorithmics\nSign in: ${signInUrl}\nChoose "Parent, teacher or admin"\nEmail: ${card.email}\nPassword: ${card.temporary_password}`;
}
