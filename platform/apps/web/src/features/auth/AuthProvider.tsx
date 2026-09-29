import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { getSupabaseClient } from '../../lib/backend-client';
import { flushPendingSaves } from '../../lib/pending-saves';
import { changeFirstPassword as submitFirstPassword, changeOwnPassword as submitOwnPassword } from './password';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';

export type Role = 'student' | 'parent' | 'teacher' | 'admin';
// roster_only: a pupil on a class roster with no login (ops-first migration, 20260930010000). Only 'active' may use the app.
export type ProfileStatus = 'active' | 'frozen' | 'roster_only';
// must_change_password (C4, K20): a teacher or admin still has the card password and must choose a new one first.
// Migration 20260930050000 must be applied before this build ships: the profile select below names the column.
export type Profile = { id: string; org_id: string; display_name: string; locale: 'th' | 'en'; status: ProfileStatus; must_change_password: boolean };
// username is NULL until a login is given; a signed-in student always has one.
export type StudentProfile = { user_id: string; org_id: string; username: string | null; must_change_password: boolean; onboarding_complete: boolean; avatar: Record<string, unknown>; theme_color: string; theme_mode: 'light' | 'dark' | 'system'; world_name: string };
export const rolePaths: Record<Role, string> = { student: '/learn', parent: '/family', teacher: '/teach', admin: '/admin' };
/** Teachers and admins are staff: they change the own password on /account/password (C4). */
export const isStaff = (roles: readonly Role[]) => roles.includes('teacher') || roles.includes('admin');
/** Where a member of staff lands: the admin space first, as the shell's home does. */
export const staffHome = (roles: readonly Role[]) => roles.includes('admin') ? '/admin' : '/teach';
/**
 * The staff space a person came from to /account/password: the link passes {from: <path>} as router state. A path in
 * the teaching or admin space that the person may use is kept (so a teacher+admin who came from teaching goes back
 * there); anything else falls back to staffHome.
 */
export function staffReturn(state: unknown, roles: readonly Role[]): string {
  const from = (state as { from?: unknown } | null)?.from;
  if (typeof from === 'string' && /^\/(teach|admin)(\/|$)/.test(from)) {
    if (from.startsWith('/teach') ? roles.includes('teacher') : roles.includes('admin')) return from;
  }
  return staffHome(roles);
}
/** A flagged teacher or admin still has the card password: the forced first change comes before anything else. */
export const needsStaffPassword = (profile: Profile | null, roles: readonly Role[]) => !!profile?.must_change_password && isStaff(roles);
export const STAFF_PASSWORD_PATH = '/account/password';
type State = { session: Session | null; profile: Profile | null; student: StudentProfile | null; roles: Role[]; status: 'loading' | 'ready' | 'error' };
export type AuthState = State;
type AuthContextValue = State & { locale: 'th' | 'en'; refresh: () => Promise<void>; signIn: (kind: 'student' | 'adult', identifier: string, password: string) => Promise<void>; signOut: () => Promise<void>; changeFirstPassword: (password: string) => Promise<void>; changeOwnPassword: (current: string, password: string, retry?: boolean) => Promise<{ othersSignedOut: boolean }> };
const Context = createContext<AuthContextValue | null>(null);
const empty: State = { session: null, profile: null, student: null, roles: [], status: 'loading' };
const validRoles: Role[] = ['student', 'parent', 'teacher', 'admin'];
/**
 * After a failed profile load. A reload of the same signed-in user keeps what is on screen (RLS stays authoritative,
 * and the next focus or sign-in reloads again), so a short outage right after saving never replaces a confirmation
 * with the error view. Only a first load, or another user's, shows the error.
 */
export function afterFailedLoad(current: State, session: Session): State {
  return current.status === 'ready' && current.session?.user.id === session.user.id ? current : { ...empty, session, status: 'error' };
}
/** After change-own-password and a read-back of false: the flag is cleared on screen at once (C4), so a failed reload
 * cannot send the person back to the forced step. */
export function withStaffPasswordChanged(current: State, userId: string): State {
  return current.profile && current.profile.id === userId ? { ...current, profile: { ...current.profile, must_change_password: false } } : current;
}

export function AuthProvider({ children, locale = 'th' }: { children: ReactNode; locale?: 'th' | 'en' }) {
  const [state, setState] = useState<State>(empty);
  const generation = useRef(0);
  const load = useCallback(async (session: Session | null) => {
    const ticket = ++generation.current;
    if (!session) { setState({ ...empty, status: 'ready' }); return; }
    // Reloading the same signed-in user (after saving settings) keeps the page on screen; only a new
    // or different session starts from a loading state.
    setState(current => (current.status === 'ready' && current.session?.user.id === session.user.id ? { ...current, session } : { ...empty, session, status: 'loading' }));
    try {
      const client = await getSupabaseClient();
      const [profileResult, rolesResult] = await Promise.all([
        client.from('profiles').select('id,org_id,display_name,locale,status,must_change_password').eq('id', session.user.id).maybeSingle(),
        client.from('user_roles').select('role,org_id').eq('user_id', session.user.id),
      ]);
      if (profileResult.error || rolesResult.error) throw new Error('profile');
      const profile = profileResult.data as Profile | null;
      const roles = [...new Set((rolesResult.data || []).filter(row => row.org_id === profile?.org_id && validRoles.includes(row.role as Role)).map(row => row.role as Role))];
      let student: StudentProfile | null = null;
      if (roles.includes('student')) {
        const result = await client.from('student_profiles').select('user_id,org_id,username,must_change_password,onboarding_complete,avatar,theme_color,theme_mode,world_name').eq('user_id', session.user.id).maybeSingle();
        if (result.error) throw new Error('student');
        if (result.data?.org_id === profile?.org_id) student = result.data as StudentProfile;
      }
      if (generation.current === ticket) setState({ session, profile, roles, student, status: 'ready' });
    } catch { if (generation.current === ticket) setState(current => afterFailedLoad(current, session)); }
  }, []);
  const refresh = useCallback(async () => { const client = await getSupabaseClient(); const { data, error } = await client.auth.getSession(); if (error) throw error; await load(data.session); }, [load]);
  useEffect(() => {
    let cancelled = false; let unsubscribe: (() => void) | undefined;
    void getSupabaseClient().then(async client => {
      if (cancelled) return;
      const { data } = client.auth.onAuthStateChange((_event, session) => { if (!cancelled) queueMicrotask(() => { if (!cancelled) void load(session); }); });
      unsubscribe = () => data.subscription.unsubscribe();
      const result = await client.auth.getSession();
      if (!cancelled) { if (result.error) setState({ ...empty, status: 'error' }); else await load(result.data.session); }
    }).catch(() => { if (!cancelled) setState({ ...empty, status: 'error' }); });
    return () => { cancelled = true; generation.current++; unsubscribe?.(); };
  }, [load]);
  // Refresh role/frozen state on return to the app; RLS remains authoritative between refreshes.
  useEffect(() => { const focus = () => { void refresh().catch(() => setState(old => ({ ...old, status: 'error' }))); }; window.addEventListener('focus', focus); return () => window.removeEventListener('focus', focus); }, [refresh]);
  const signIn = async (kind: 'student' | 'adult', identifier: string, password: string) => {
    const normalized = identifier.trim().toLowerCase();
    if (kind === 'student' && !/^[a-z0-9][a-z0-9._-]{2,39}$/.test(normalized)) throw new Error('invalid');
    const email = kind === 'student' ? `${normalized}@students.algorithmics.invalid` : normalized;
    const client = await getSupabaseClient();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    // 429 = too many sign-in tries from this device: not a wrong password, so say so.
    if (error) throw new Error(error.status === 429 ? 'busy' : 'invalid');
    await load(data.session);
  };
  const signOut = async () => { await flushPendingSaves(); const client = await getSupabaseClient(); const { error } = await client.auth.signOut(); if (error) throw new Error('network'); generation.current++; setState({ ...empty, status: 'ready' }); };
  // The password rules (MIN_PASSWORD_LENGTH for every role, 72 UTF-8 bytes, no control characters) run before any
  // network call; GoTrue's weak_password reasons come back as PasswordChangeError problems ('short', 'pwned',
  // 'weak'), anything else as 'passwordPending'.
  const changeFirstPassword = async (password: string) => {
    await submitFirstPassword(getSupabaseClient, state.session?.user.id || '', password);
    await refresh();
  };
  // Staff (C4): the same rules, then change-own-password; the page shows the result, then this reloads the profile.
  // The read-back has confirmed that the flag is false, so the flag is cleared here at once: a failed reload cannot then
  // send the person back to the forced step. `retry`: the same form again after "not confirmed" (see password.ts).
  const changeOwnPassword = async (current: string, password: string, retry = false) => {
    const userId = state.session?.user.id || '';
    const result = await submitOwnPassword(getSupabaseClient, { id: userId, email: state.session?.user.email }, current, password, retry);
    setState(old => withStaffPasswordChanged(old, userId));
    await refresh().catch(() => {});
    return result;
  };
  return <Context.Provider value={{ ...state, locale, refresh, signIn, signOut, changeFirstPassword, changeOwnPassword }}>{children}</Context.Provider>;
}
export function useAuth() { const value = useContext(Context); if (!value) throw new Error('AuthProvider required'); return value; }
export function useAuthCopy() { return useAuth().locale === 'en' ? authEn : authTh; }
