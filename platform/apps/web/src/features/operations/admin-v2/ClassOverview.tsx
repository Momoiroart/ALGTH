/**
 * T1 P4·C class page Overview (target .impeccable/critique/P4C-target/out-en|th "P4C class page", AUTO-APPROVED 20 Nov
 * 12:05): "Pupils and parents" (one row per pupil with its parent part), "Lessons" (course, pay, lessons given) and
 * "Class details" (teacher, room, times, course, each with its own Change button). Claude's class page kit (P4-l
 * SectionCard, P4-m PupilRow, P4-n DetailRow) inside .kit-staff. Every action is a labelled button; the page's own
 * forms (add pupils, teacher, course) come in from ClassesTab, so the writes stay where they were reviewed.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Check, KeyRound, Pencil, Plus, UserPlus, UserRound, X } from 'lucide-react';
import { DetailRow, PupilRow, SectionCard, WizardButton } from '@algorithmics/ui';
import { useAuth } from '../../auth/AuthProvider';
import { getSupabaseClient } from '../../../lib/backend-client';
import { ClassDetailsEditor } from '../ClassDetailsPanel';
import { loadClassDetails } from '../classDetails';
import { weeklyText } from '../classFacts';
import { bahtFormatter } from '../domain';
import { courseNameFor } from '../operationalCourses';
import type { OpsData, Row } from '../useOps';
import { classPay } from './classAttention';
import { classPageEn, classPageTh } from './class-page.i18n';
import { canHaveParent, hasLinkedParent, type SetupPupil } from './classSetupModel';
import { parentLinkEn, parentLinkTh } from './parent-link.i18n';
import type { ClassSetupState } from './ClassSetupBand';

export type AddWay = 'existing' | 'noLogin' | 'accounts';
export type ClassEditor = 'teacher' | 'room' | 'course' | 'settings';

const i = (Icon: typeof Plus) => <Icon size={20} strokeWidth={1.75} aria-hidden="true" />;
// The badge letter: the first letter of the name, past a Thai leading vowel (เ แ โ ใ ไ) so the badge never shows a lone vowel.
export const initialOf = (name: string) => (Array.from(name.trim()).find(ch => !/[เ-ไ]/.test(ch)) ?? '?').toUpperCase();

export interface ClassOverviewProps {
  data: OpsData; row: Row; locale: 'en' | 'th'; today: string;
  algonova: boolean; algonovaNote?: ReactNode;
  state: ClassSetupState | 'loading';
  /** Ids the band's Next focuses: the pupils card and the class details card. */
  pupilsId: string; detailsId: string;
  /** The pupil the band's Next leads to: its row is ringed. */
  highlightPupil?: string;
  /** Ways to add pupils this class allows (no new accounts for an Algonova class), the open one and its form. */
  addWays: readonly AddWay[]; adding: AddWay | null; onAdd: (way: AddWay | null) => void; addForm: ReactNode;
  /** What the add form made that must stay in view (new pupils' one-time login cards), shown under it even after it closes. */
  addResult?: ReactNode;
  canManage: boolean;
  /** Owner #11777 Q6 a: only an admin makes and links parent accounts; a teacher sees the parent state only. */
  canLinkParent?: boolean;
  onNewPassword: (pupil: string, username: string) => void;
  onLinkParent: (pupil: string) => void;
  /** A question asked inside the row (reset password, parent email). */
  askView: (pupil: string) => ReactNode;
  lessons: readonly Row[]; lessonsGiven: number; onGiveLessons?: () => void;
  teacherName: string;
  editing: ClassEditor | null; onEdit: (editor: ClassEditor | null) => void;
  teacherForm: ReactNode; courseForm: ReactNode; settingsForm: ReactNode;
  slotHint?: ReactNode;
  onChangeTimes: () => void;
}

export function ClassOverview(p: ClassOverviewProps) {
  const pc = p.locale === 'en' ? classPageEn : classPageTh, o = pc.overview;
  const pupils = p.state === 'loading' ? null : p.state.pupils;
  const linked = pupils?.filter(x => canHaveParent(x) && hasLinkedParent(x)).length ?? 0;
  return <div className="admin-class-overview kit-staff">
    <div id={p.pupilsId} tabIndex={-1} className="admin-class-overview-main">
      <SectionCard level={3} title={o.pupilsTitle} sub={pupils ? (pupils.length ? o.pupilsSub(pupils.length, linked) : o.noPupils) : o.loading}
        actions={p.canManage ? <>
          {p.addWays.includes('existing') && <WizardButton variant="outline" icon={i(Plus)} onClick={() => p.onAdd('existing')}>{o.addExisting}</WizardButton>}
          {p.addWays.includes('accounts') && <WizardButton variant="outline" icon={i(UserPlus)} onClick={() => p.onAdd('accounts')}>{o.newAccounts}</WizardButton>}
          {p.addWays.includes('noLogin') && <WizardButton variant="quiet" icon={i(UserRound)} onClick={() => p.onAdd('noLogin')}>{o.addNoLogin}</WizardButton>}
        </> : undefined}>
        {p.adding && <AddPanel title={p.adding === 'existing' ? o.addExisting : p.adding === 'accounts' ? o.newAccounts : o.addNoLogin}
          close={o.closeAdd} onClose={() => p.onAdd(null)}>{p.addForm}</AddPanel>}
        {p.addResult}
        {pupils && <div className="admin-class-pupils">{pupils.map(pupil => <div key={pupil.id} id={`pupil-${pupil.id}`} tabIndex={-1} className="admin-class-pupil-slot">
          <PupilRowFor pupil={pupil} {...p} />
          {p.askView(pupil.id)}
        </div>)}</div>}
      </SectionCard>
    </div>
    <div className="admin-class-overview-side">
      <LessonsCard {...p} />
      <DetailsCard {...p} />
    </div>
  </div>;
}

function AddPanel({ title, close, onClose, children }: { title: string; close: string; onClose: () => void; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, [title]);
  return <section className="admin-class-panel-box" aria-label={title}>
    <h4 ref={heading} tabIndex={-1}>{title}</h4>
    {children}
    <WizardButton variant="quiet" icon={i(X)} onClick={onClose}>{close}</WizardButton>
  </section>;
}

function PupilRowFor({ pupil, locale, canManage, canLinkParent, onNewPassword, onLinkParent, highlightPupil }: ClassOverviewProps & { pupil: SetupPupil }) {
  const o = (locale === 'en' ? classPageEn : classPageTh).overview, l = locale === 'en' ? parentLinkEn : parentLinkTh;
  const tone = pupil.login === 'firstPassword' || pupil.login === 'paused' ? 'todo' as const : 'fits' as const;
  const action = canManage && pupil.login === 'firstPassword' && pupil.username
    ? <WizardButton variant="outline" icon={i(KeyRound)} onClick={() => onNewPassword(pupil.id, pupil.username!)}>{o.newPassword}</WizardButton> : undefined;
  // Owner #10775 / #11777: one button makes and links the parent account (admin only, Q6 a); no invite code (Q3 a). An
  // old invite still open is ignored here: it simply runs out. A teacher sees the state and who to ask.
  const link = canManage && canLinkParent;
  const parent = !canHaveParent(pupil)
    ? { label: `${o.parent} · ${pupil.login === 'paused' ? o.noParentPaused : o.noParentNoLogin}` }
    : hasLinkedParent(pupil)
      ? { label: o.parent, linked: { name: pupil.parents.join(', ') || l.linkedPending, chipLabel: o.linked },
        button: link ? <WizardButton variant="outline" icon={i(Plus)} onClick={() => onLinkParent(pupil.id)}>{l.openAnother}</WizardButton> : undefined }
      : { label: o.parent, missing: { text: o.noParent, hint: link ? l.noParentHint : l.teacherNote },
        button: link ? <WizardButton variant="outline" icon={i(UserPlus)} onClick={() => onLinkParent(pupil.id)}>{l.open}</WizardButton> : undefined };
  return <PupilRow initial={initialOf(pupil.name)} name={pupil.name}
    usernameLabel={pupil.username ? o.usernameLabel : o.noLoginLabel} username={pupil.username ?? ''}
    state={{ label: o.state[pupil.login], tone }} action={action} parent={parent} highlight={pupil.id === highlightPupil} />;
}

function LessonsCard({ data, row, locale, today, algonova, algonovaNote, lessons, lessonsGiven, onGiveLessons }: ClassOverviewProps) {
  const pc = locale === 'en' ? classPageEn : classPageTh, o = pc.overview;
  const course = courseNameFor(data, row.id, locale);
  const pay = classPay(data, row.id, today);
  const total = lessons.length;
  return <SectionCard level={3} title={o.lessonsTitle}>
    <dl className="admin-class-lessons">
      <dt>{o.courseLabel}</dt>
      <dd className="admin-class-lessons-course">{course || pc.problems.course}</dd>
    </dl>
    {pay?.rate ? <p className="admin-class-pay" data-tone="fits">{i(Check)}{o.pay(bahtFormatter(locale).format(Number(pay.rate.amount)), Number(pay.rate.per_minutes))}</p>
      : pay ? <p className="admin-class-pay" data-tone="todo">{pc.problems.pay}</p> : null}
    {algonova ? algonovaNote : total > 0 ? <>
      {/* Same rule as the band's Lessons part: any lesson given = done (pine); none given = to do (amber). */}
      <p className="admin-class-given" data-done={lessonsGiven > 0 || undefined}>{o.given(lessonsGiven, total)}</p>
      <span className="admin-class-meter" aria-hidden="true"><span style={{ inlineSize: `${Math.round(lessonsGiven / total * 100)}%` }} /></span>
      {onGiveLessons && <WizardButton variant="outline" icon={i(BookOpen)} onClick={onGiveLessons}>{o.giveOrChange}</WizardButton>}
    </> : <p className="admin-class-note">{o.noLessons}</p>}
  </SectionCard>;
}

function DetailsCard({ data, row, locale, detailsId, teacherName, canManage, editing, onEdit, teacherForm, courseForm, settingsForm, slotHint, onChangeTimes }: ClassOverviewProps) {
  const auth = useAuth(), client = useQueryClient(), pc = locale === 'en' ? classPageEn : classPageTh, o = pc.overview;
  // The same read and cache key as ClassDetailsPanel, so the room shown here and there is one value.
  const key = ['class-details', auth.profile?.org_id, auth.session?.user.id, row.id];
  const details = useQuery({ queryKey: key, enabled: !!auth.session?.user.id, retry: false,
    queryFn: async () => loadClassDetails(await getSupabaseClient(), row.id) });
  const roomId = details.data?.available ? details.data.details?.default_room_id : null;
  const room = roomId ? data.rooms.find(r => r.id === roomId) : undefined;
  const change = (label: string, editor: ClassEditor | 'times') => canManage
    ? <WizardButton variant="outline" icon={i(Pencil)} onClick={() => editor === 'times' ? onChangeTimes() : onEdit(editor)}>{label}</WizardButton> : undefined;
  const title = editing === 'teacher' ? o.editTeacher : editing === 'room' ? o.editRoom : editing === 'course' ? o.editCourse : o.editSettings;
  return <div id={detailsId} tabIndex={-1}>
    <SectionCard level={3} title={o.detailsTitle}>
      <div className="admin-class-details">
        <DetailRow label={o.teacher} value={teacherName || o.noTeacher} button={change(o.changeTeacher, 'teacher')} />
        <DetailRow label={o.room} value={room ? `${room.name} · ${room.branch}` : o.noRoom}
          button={details.data?.available ? change(o.changeRoom, 'room') : undefined} />
        <DetailRow label={o.times} value={weeklyText(row.weekly_pattern, locale) || o.noTimes} button={change(o.changeTimes, 'times')} />
        <DetailRow label={o.course} value={courseNameFor(data, row.id, locale) || pc.problems.course}
          button={change(o.changeCourse, 'course')} />
      </div>
      {slotHint}
      {canManage && editing !== 'settings' && <div className="admin-class-details-more">
        <WizardButton variant="quiet" icon={i(Pencil)} onClick={() => onEdit('settings')}>{o.editSettings}</WizardButton>
      </div>}
      {editing && <EditorBox title={title} close={o.close} onClose={() => onEdit(null)}>
        {editing === 'teacher' ? teacherForm : editing === 'course' ? courseForm : editing === 'settings' ? settingsForm
          : <ClassDetailsEditor key={row.id} classId={row.id} details={details.data?.details ?? null} rooms={data.rooms} onClose={() => onEdit(null)}
            onSaved={value => { client.setQueryData(key, { available: true, details: value }); onEdit(null); }}
            onReload={async () => { const fresh = await details.refetch(); if (fresh.isError || !fresh.data?.available) throw new Error('reload'); return fresh.data.details; }} />}
      </EditorBox>}
    </SectionCard>
  </div>;
}

function EditorBox({ title, close, onClose, children }: { title: string; close: string; onClose: () => void; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, [title]);
  return <section className="admin-class-panel-box" aria-label={title}>
    <h4 ref={heading} tabIndex={-1}>{title}</h4>
    {children}
    <WizardButton variant="quiet" icon={i(X)} onClick={onClose}>{close}</WizardButton>
  </section>;
}
