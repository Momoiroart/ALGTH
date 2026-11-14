import type { Row } from '../useOps';

/** One pupil's leave from a class lesson (15c, card 2), as list_class_replacements reports it. */
export interface PupilLeave {
  id: string; student_id: string; display_name: string | null; original_id: string; host_id: string | null;
  state: 'pending' | 'booked' | 'closed' | 'superseded'; marked_present: boolean;
}

/** list_class_replacements' answer: the class's replacement links (with the owed flag), its closed lessons and its pupils' leaves. */
export interface ClassReplacements { links: { original_id: string; successor_id: string; owed: boolean }[]; closures: string[]; leaves: PupilLeave[] }

export type ReplacementState =
  | { kind: 'pending'; candidates: Row[] }
  | { kind: 'linked'; successor: Row | undefined; successorId: string; owed: boolean }
  | { kind: 'closed' };

/**
 * Card 1a (Owner): a cancelled timetabled lesson of a class round waits for its replacement date. The calendar shows
 * the Replacement section only for a lesson link_replacement and close_replacement accept as an original: cancelled,
 * timetabled, not a make-up or catch-up, in a class round, and not itself a replacement of another lesson.
 */
export function canHaveReplacement(session: Row | undefined, replacements?: ClassReplacements): boolean {
  if (!session || session.status !== 'cancelled' || session.unscheduled === true || ['makeup', 'catchup'].includes(session.kind)) return false;
  if (typeof session.class_id !== 'string' || !session.class_id || !Number.isInteger(session.round_number)) return false;
  return !replacements?.links.some(link => link.successor_id === session.id);
}

/**
 * The meetings link_replacement would accept for this lesson (migration 20261110010000, link_replacement): booked in the
 * same class and round, timetabled, the same type or a make-up, not already in a link either way, and booked at or after
 * the cancellation. A lesson with no readable cancellation time offers none, as the server refuses them all.
 * The fee checks (already charged, confirmed as a separate paid class) are the server's: their refusal is worded.
 */
export function replacementCandidates(original: Row, sessions: Row[], replacements: ClassReplacements): Row[] {
  const cancelledAt = typeof original.cancelled_at === 'string' ? Date.parse(original.cancelled_at) : Number.NaN;
  if (!Number.isFinite(cancelledAt)) return [];
  const taken = new Set(replacements.links.flatMap(link => [link.successor_id, link.original_id]));
  return sessions.filter(s => s.id !== original.id && s.class_id === original.class_id && s.round_number === original.round_number
    && s.status === 'scheduled' && s.unscheduled !== true && (s.kind === original.kind || s.kind === 'makeup') && !taken.has(s.id)
    && Number.isFinite(Date.parse(s.created_at)) && Date.parse(s.created_at) >= cancelledAt)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at) || String(a.id).localeCompare(String(b.id)));
}

/** Where the lesson stands: linked to its replacement (owed when that was cancelled after the round was charged), closed, or pending. */
export function replacementState(original: Row, sessions: Row[], replacements: ClassReplacements): ReplacementState {
  const link = replacements.links.find(l => l.original_id === original.id);
  if (link) return { kind: 'linked', successor: sessions.find(s => s.id === link.successor_id), successorId: link.successor_id, owed: link.owed === true };
  if (replacements.closures.includes(String(original.id))) return { kind: 'closed' };
  return { kind: 'pending', candidates: replacementCandidates(original, sessions, replacements) };
}

const leaveStates: readonly PupilLeave['state'][] = ['pending', 'booked', 'closed', 'superseded'];

/** A tolerant read of the RPC's JSON: anything unexpected is treated as no links, no closures and no leaves. */
export function readReplacements(value: unknown): ClassReplacements {
  const v = (value ?? {}) as { links?: unknown; closures?: unknown; leaves?: unknown };
  const links = Array.isArray(v.links) ? v.links.filter((l): l is ClassReplacements['links'][number] =>
    !!l && typeof l.original_id === 'string' && typeof l.successor_id === 'string').map(l => ({ ...l, owed: l.owed === true })) : [];
  const closures = Array.isArray(v.closures) ? v.closures.filter((c): c is string => typeof c === 'string') : [];
  const leaves = Array.isArray(v.leaves) ? v.leaves.filter((l): l is PupilLeave => !!l && typeof l.id === 'string'
    && typeof l.student_id === 'string' && typeof l.original_id === 'string' && leaveStates.includes(l.state))
    .map(l => ({ id: l.id, student_id: l.student_id, display_name: typeof l.display_name === 'string' ? l.display_name : null,
      original_id: l.original_id, host_id: typeof l.host_id === 'string' ? l.host_id : null, state: l.state, marked_present: l.marked_present === true })) : [];
  return { links, closures, leaves };
}

export const replacementErrors = {
  'A lesson cannot replace itself': 'self',
  'The replacement must be in the same class and round': 'sameRound',
  'Only a cancelled lesson can be replaced': 'notOriginal',
  'This lesson was closed without a replacement. Reopen it first.': 'closedFirst',
  'This lesson already has a replacement. Unlink it first.': 'hasReplacement',
  'The replacement must be a booked meeting of the same type, or a make-up': 'wrongKind',
  'This meeting already replaces another lesson. Unlink it first.': 'alreadyReplaces',
  'Already charged as a separate meeting': 'charged',
  'Confirmed as a separate paid class. Withdraw that first.': 'decided',
  'The replacement must be booked after the lesson was cancelled': 'bookedBefore',
  'This lesson is already closed': 'alreadyClosed',
  'This lesson is not closed': 'notClosed',
  'Round already charged': 'roundCharged',
  'A pupil\'s make-up is booked in this meeting. Unbook it first.': 'visitorBooked',
  'Not found': 'changed',
  'Session unavailable': 'changed',
} as const;
export type ReplacementErrorKey = (typeof replacementErrors)[keyof typeof replacementErrors];

/** The refusal's key by the server's message (its text is never shown); undefined falls back to friendlyError. */
export function replacementErrorKey(error: unknown): ReplacementErrorKey | undefined {
  const message = (error as { message?: unknown } | null)?.message;
  return typeof message === 'string' && Object.hasOwn(replacementErrors, message) ? replacementErrors[message as keyof typeof replacementErrors] : undefined;
}
