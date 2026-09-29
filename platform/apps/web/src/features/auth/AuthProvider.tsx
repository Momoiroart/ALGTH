import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { getSupabaseClient } from '../../lib/backend-client';
import { flushPendingSaves } from '../../lib/pending-saves';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';

export type Role = 'student' | 'parent' | 'teacher' | 'admin';
// roster_only: a pupil on a class roster with no login (ops-first migration, 20260930010000). Only 'active' may use the app.
export type ProfileStatus = 'active' | 'frozen' | 'roster_only';
export type Profile = { id: string; org_id: string; display_name: string; locale: 'th' | 'en'; status: ProfileStatus };
// username is NULL until a login is given; a signed-in student always has one.
export type StudentProfile = { user_id: string; org_id: string; username: string | null; must_change_password: boolean; onboarding_complete: boolean; avatar: Record<string, unknown>; theme_color: string; theme_mode: 'light' | 'dark' | 'system'; world_name: string };
export const rolePaths: Record<Role, string> = { student: '/learn', parent: '/family', teacher: '/teach', admin: '/admin' };
type State = { session: Session | null; profile: Profile | null; student: StudentProfile | null; roles: Role[]; status: 'loading' | 'ready' | 'error' };
type AuthContextValue = State & { locale: 'th' | 'en'; refresh: () => Promise<void>; signIn: (kind: 'student' | 'adult', identifier: string, password: string) => Promise<void>; signOut: () => Promise<void>; changeFirstPassword: (password: string) => Promise<void> };
const Context = createContext<AuthContextValue | null>(null);
const empty: State = { session: null, profile: null, student: null, roles: [], status: 'loading' };
const validRoles: Role[] = ['student', 'parent', 'teacher', 'admin'];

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
        client.from('profiles').select('id,org_id,display_name,locale,status').eq('id', session.user.id).maybeSingle(),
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
    } catch { if (generation.current === ticket) setState({ ...empty, session, status: 'error' }); }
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
  const changeFirstPassword = async (password: string) => {
    if (password.length < 6) throw new Error('short');
    const client = await getSupabaseClient();
    const { data, error } = await client.functions.invoke('change-student-password', { body: { password } });
    if (error || data?.ok !== true) throw new Error('passwordPending');
    const verified = await client.from('student_profiles').select('must_change_password').eq('user_id', state.session?.user.id || '').maybeSingle();
    if (verified.error || verified.data?.must_change_password !== false) throw new Error('passwordPending');
    await refresh();
  };
  return <Context.Provider value={{ ...state, locale, refresh, signIn, signOut, changeFirstPassword }}>{children}</Context.Provider>;
}
export function useAuth() { const value = useContext(Context); if (!value) throw new Error('AuthProvider required'); return value; }
export function useAuthCopy() { return useAuth().locale === 'en' ? authEn : authTh; }
