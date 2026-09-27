import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { opsEn } from '../../i18n/ops.en';
import { opsTh } from '../../i18n/ops.th';

// Every read goes through RLS with the signed-in user's session; there is no
// privileged client here. Rows are loosely typed because they come straight
// from PostgREST.
export type Row = Record<string, any>;
const tables = [
  'classes', 'profiles', 'user_roles', 'class_members', 'student_profiles', 'courses', 'course_versions', 'lessons',
  'modules', 'class_courses', 'class_lesson_access', 'lesson_progress', 'rooms', 'sessions', 'teaching_logs', 'attendance', 'pay_rates', 'payouts', 'audit_log',
] as const;
export type OpsData = Record<(typeof tables)[number], Row[]>;

export function useOpsCopy() {
  return useAuth().locale === 'en' ? opsEn : opsTh;
}

export function useOpsData() {
  const auth = useAuth();
  return useQuery({
    queryKey: ['operations', auth.session?.user.id],
    enabled: !!auth.profile,
    queryFn: async () => {
      const client = await getSupabaseClient();
      const results = await Promise.all(
        tables.map((t) => (t === 'audit_log' ? client.from(t).select('*').order('created_at', { ascending: false }).limit(200) : client.from(t).select('*'))),
      );
      for (const r of results) if (r.error) throw new Error('load');
      return Object.fromEntries(tables.map((t, i) => [t, results[i].data ?? []])) as OpsData;
    },
  });
}

type Result = { error: { code?: string } | null };

/** Runs one write, shows a friendly status and reloads the data. */
export function useOpsAction(refetch: () => unknown) {
  const copy = useOpsCopy();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function run(fn: () => PromiseLike<Result>, success: string = copy.saved) {
    setBusy(true);
    setMessage('');
    try {
      const result = await fn();
      if (result.error) throw result.error;
      setMessage(success);
      await refetch();
      return true;
    } catch (error) {
      setMessage((error as { code?: string })?.code === '23P01' ? copy.conflict : copy.saveError);
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, message, run };
}

export async function rpc(name: string, args: Record<string, unknown>) {
  const client = await getSupabaseClient();
  return client.rpc(name, args);
}

export async function edge(name: string, body: Record<string, unknown>) {
  const client = await getSupabaseClient();
  const r = await client.functions.invoke(name, { body });
  if (r.error || !r.data?.ok) throw new Error('account');
  return r.data;
}

export const localized = (value: Row | undefined, locale: 'th' | 'en') => value?.[locale] || value?.en || '';
