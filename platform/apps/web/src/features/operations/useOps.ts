import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { opsEn } from '../../i18n/ops.en';
import { opsTh } from '../../i18n/ops.th';
import { readAllRows } from './pagedRead';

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
      const composite: Partial<Record<typeof tables[number],string[]>> = {student_profiles:['user_id'],user_roles:['user_id','role'],class_courses:['class_id','course_id'],class_members:['class_id','student_id'],class_lesson_access:['class_id','lesson_id'],lesson_progress:['student_id','lesson_id'],attendance:['log_id','student_id']};
      const results = await Promise.all(tables.map(async t => {
        if(t==='audit_log') {const r=await client.from(t).select('*').order('created_at',{ascending:false}).order('id').limit(200);if(r.error)throw new Error('load');return r.data??[];}
        return readAllRows<Row>((from,to)=>{
          let query=client.from(t).select('*');
          for(const column of composite[t]??['id'])query=query.order(column);
          return query.range(from,to);
        });
      }));
      const data = Object.fromEntries(tables.map((t,i)=>[t,results[i]])) as OpsData;
      // Historical reporting metadata is read-only. Current class management
      // still checks teacher_id and is enforced by the unchanged core RLS.
      if (auth.roles.includes('teacher')) {
        const context = await client.rpc('get_teaching_context');
        if (context.error) throw new Error('load');
        for (const table of ['classes','profiles','class_members'] as const) {
          const key = (row:Row) => table === 'class_members' ? `${row.class_id}:${row.student_id}` : row.id;
          const existing = new Set(data[table].map(key));
          for (const row of context.data?.[table] ?? []) if (!existing.has(key(row))) {
            data[table].push(row); existing.add(key(row));
          }
        }
      }
      return data;
    },
  });
}

type Result = { error: { code?: string } | null };

/** Runs one write, shows a friendly status and reloads the data. */
export function useOpsAction(refetch: () => unknown) {
  const copy = useOpsCopy();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function run(fn: () => PromiseLike<Result>, success: string = copy.saved, options: { showFailureMessage?: boolean } = {}) {
    setBusy(true);
    setMessage('');
    try {
      const result = await fn();
      if (result.error) throw result.error;
      setMessage(success);
      await refetch();
      return true;
    } catch (error) {
      // Dialogs with their own accessible error should not leave a second
      // page-level failure behind when they close. Other actions keep it.
      if (options.showFailureMessage !== false)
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
