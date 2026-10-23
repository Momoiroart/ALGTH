import { useQuery } from '@tanstack/react-query';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';

type Text = Record<string, string>;
/** learnedAt: when each lesson's XP was earned (one xp_ledger row per finished lesson), for the lobby's week. */
export type Highlights = { xp: number; badges: { id?: string; name: Text; awardedAt: string }[]; compliments: Text[]; learnedAt?: string[] };

// PLAN: level every 200 XP (the same rule complete_lesson uses to report the level).
export const XP_PER_LEVEL = 200;
export const levelFor = (xp: number) => Math.floor(xp / XP_PER_LEVEL) + 1;

/** This week on the device's calendar, Monday first: the days with a finished lesson, which day is today, and how many. */
export function lessonWeek(learnedAt: string[] = [], now = new Date()) {
  const today = (now.getDay() + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - today).getTime();
  const on = Array<boolean>(7).fill(false);
  for (const at of learnedAt) {
    const when = new Date(at);
    // Rounded, so a daylight-saving hour cannot move a lesson to the day before.
    const day = Math.round((new Date(when.getFullYear(), when.getMonth(), when.getDate()).getTime() - monday) / 86_400_000);
    if (day >= 0 && day < 7) on[day] = true;
  }
  return { on, today, count: on.filter(Boolean).length };
}

/** The student's own XP, badges and the kind-words catalog; nothing about other children. */
export function useHighlights() {
  const auth = useAuth();
  return useQuery({ queryKey: ['student-highlights', auth.session?.user.id], enabled: !!auth.profile,
    queryFn: async (): Promise<Highlights> => {
      const client = await getSupabaseClient(); const me = auth.session!.user.id;
      const [ledger, earned, catalog, compliments] = await Promise.all([
        client.from('xp_ledger').select('amount,created_at').eq('student_id', me),
        client.from('student_achievements').select('achievement_id,awarded_at').eq('student_id', me).order('awarded_at', { ascending: false }),
        client.from('achievements').select('id,name'),
        client.from('compliments').select('id,message').order('id'),
      ]);
      if (ledger.error || earned.error || catalog.error || compliments.error) throw new Error('load');
      const names = new Map(catalog.data.map(item => [item.id, item.name as Text]));
      return {
        xp: ledger.data.reduce((sum, row) => sum + row.amount, 0),
        badges: earned.data.flatMap(row => names.has(row.achievement_id) ? [{ id: row.achievement_id, name: names.get(row.achievement_id)!, awardedAt: row.awarded_at }] : []),
        compliments: compliments.data.map(row => row.message as Text),
        learnedAt: ledger.data.map(row => row.created_at),
      };
    },
  });
}
