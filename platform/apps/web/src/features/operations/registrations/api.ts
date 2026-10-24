import { getSupabaseClient } from '../../../lib/backend-client';

// Shapes returned by the rule-38 admin RPCs (supabase/migrations/20261019130000_parent_registrations.sql).
export type RegistrationStatus = 'new' | 'in_review' | 'linked' | 'declined' | 'spam';
export const STATUSES: RegistrationStatus[] = ['new', 'in_review', 'linked', 'declined', 'spam'];
export type RegistrationChild = { position: number; nickname: string; birth_year: number; linked_student_id: string | null };
export type RegistrationRow = {
  id: string; created_at: string; status: RegistrationStatus; email: string; course_id: string | null; course: string | null;
  weekdays: number[]; time_band: 'morning' | 'afternoon' | 'evening' | 'any'; delete_after: string | null; linked_parent_id: string | null;
  known_parent: boolean; children: RegistrationChild[];
};
export type MatchChild = { student_id: string; display_name: string; active: boolean; last_class_ended: string | null };
export type MatchResult = {
  parent: null | { id: string; display_name: string; status: string; returning: boolean; last_class_ended: string | null; children: MatchChild[] };
  children: { position: number; candidates: string[] }[];
  earlier_entries: { id: string; created_at: string; status: RegistrationStatus; same_email: boolean }[];
};
export type InboxError = 'denied' | 'missing' | 'changed' | 'invalid' | 'failed';

export function inboxError(error: unknown): InboxError {
  const code = (error as { code?: string })?.code;
  return code === '42501' ? 'denied' : code === 'P0002' ? 'missing' : code === '40001' ? 'changed' : code === '22023' ? 'invalid' : 'failed';
}

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const client = await getSupabaseClient();
  const { data, error } = await client.rpc(name, args);
  if (error) throw error;
  return data as T;
}

export const registrationApi = {
  list: (status: RegistrationStatus | null) => rpc<RegistrationRow[]>('list_parent_registrations', { p_status: status }).then(rows => rows ?? []),
  reveal: (id: string) => rpc<{ contact_name: string; phone: string }>('reveal_parent_registration_contact', { p_id: id }),
  match: (id: string) => rpc<MatchResult>('match_parent_registration', { p_id: id }),
  setStatus: (id: string, status: Exclude<RegistrationStatus, 'linked'>) => rpc<void>('set_parent_registration_status', { p_id: id, p_status: status }),
  link: (id: string, parent: string, children: { position: number; student_id: string }[]) => rpc<void>('link_parent_registration', { p_id: id, p_parent: parent, p_children: children }),
  remove: (id: string) => rpc<void>('delete_parent_registration', { p_id: id }),
};
