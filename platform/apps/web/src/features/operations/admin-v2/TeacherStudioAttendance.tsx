import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  UserX,
  AlertCircle,
  Star,
  Users,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import type { Row } from '../useOps';
import {
  buildConflictFreeRoster,
  calculateAttendanceSummary,
  formatStoredComment,
  type AttendanceStatus,
  type ConflictFreeStudent,
  type MasteryLevel,
} from './teacherStudioAttendanceModel';
import {
  teacherStudioAttendanceEn,
  teacherStudioAttendanceTh,
} from './teacher-studio-attendance.i18n';
import './teacher-studio-attendance.css';

export interface TeacherStudioAttendanceProps {
  classMembers: readonly Row[];
  profiles: readonly Row[];
  sessionEndsAt: string;
  existingAttendance?: readonly Row[];
  guests?: number;
  disabled?: boolean;
  onChange?: (students: ConflictFreeStudent[]) => void;
}

export function TeacherStudioAttendance({
  classMembers,
  profiles,
  sessionEndsAt,
  existingAttendance = [],
  guests = 0,
  disabled = false,
  onChange,
}: TeacherStudioAttendanceProps) {
  const { locale } = useAuth();
  const t = locale === 'th' ? teacherStudioAttendanceTh : teacherStudioAttendanceEn;
  const headingId = useId();

  // Callers may filter/clone rows on every render. Reset only for changed roster content,
  // not array identity (the onChange callback itself can rerender the parent).
  const rosterKey = JSON.stringify(buildConflictFreeRoster(classMembers, profiles, sessionEndsAt, existingAttendance));
  const initialRoster = useMemo<ConflictFreeStudent[]>(() => JSON.parse(rosterKey), [rosterKey]);

  const [students, setStudents] = useState<ConflictFreeStudent[]>(initialRoster);

  // Sync state if initial roster changes
  useEffect(() => {
    setStudents(initialRoster);
  }, [initialRoster]);

  // Notify parent on student state updates
  const updateStudents = useCallback(
    (updater: (prev: ConflictFreeStudent[]) => ConflictFreeStudent[]) => {
      const next = updater(students);
      setStudents(next);
      // Notify from the event, never from inside a React state updater/render.
      onChange?.(next);
    },
    [students, onChange],
  );

  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    if (disabled) return;
    updateStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, status } : s)),
    );
  };

  const setStudentMastery = (studentId: string, mastery: MasteryLevel) => {
    if (disabled) return;
    updateStudents((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? { ...s, mastery: s.mastery === mastery ? undefined : mastery }
          : s,
      ),
    );
  };

  const setStudentStars = (studentId: string, stars: number) => {
    if (disabled) return;
    updateStudents((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? { ...s, stars: s.stars === stars ? undefined : stars }
          : s,
      ),
    );
  };

  const setStudentComment = (studentId: string, comment: string) => {
    if (disabled) return;
    updateStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, comment: comment.slice(0, 1000) } : s)),
    );
  };

  const appendQuickTag = (studentId: string, tag: string) => {
    if (disabled) return;
    updateStudents((prev) =>
      prev.map((s) => {
        if (s.id !== studentId) return s;
        const current = s.comment.trim();
        const next = current ? `${current}. ${tag}` : tag;
        return { ...s, comment: next.slice(0, 1000) };
      }),
    );
  };

  const markAllPresent = () => {
    if (disabled) return;
    updateStudents((prev) => prev.map((s) => ({ ...s, status: 'present' })));
  };

  const resetAll = () => {
    if (disabled) return;
    setStudents(initialRoster);
    onChange?.(initialRoster);
  };

  const summary = useMemo(
    () => calculateAttendanceSummary(students, guests),
    [students, guests],
  );

  return (
    <section className="teacher-studio-attendance" aria-labelledby={`${headingId}-title`}>
      <header className="teacher-studio-attendance-head">
        <div>
          <h3 id={`${headingId}-title`} className="teacher-studio-attendance-title">
            <Users size={20} aria-hidden="true" />
            <span>{t.title}</span>
          </h3>
          <p className="teacher-studio-attendance-subtitle">{t.subtitle}</p>
        </div>
        <div className="teacher-studio-tools">
          <button
            type="button"
            className="teacher-studio-btn primary"
            disabled={disabled || students.length === 0}
            onClick={markAllPresent}
          >
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>{t.markAllPresent}</span>
          </button>
          <button
            type="button"
            className="teacher-studio-btn"
            disabled={disabled || students.length === 0}
            onClick={resetAll}
          >
            <RotateCcw size={16} aria-hidden="true" />
            <span>{t.resetAll}</span>
          </button>
        </div>
      </header>

      {/* KPI Metric Summary Bar */}
      <dl className="teacher-studio-kpi-bar" aria-label={t.summaryTitle}>
        <div className="teacher-studio-kpi" data-kind="enrolled">
          <dt>{t.enrolled}</dt>
          <dd>{summary.total}</dd>
        </div>
        <div className="teacher-studio-kpi" data-kind="present">
          <dt>{t.present}</dt>
          <dd>{summary.present}</dd>
        </div>
        <div className="teacher-studio-kpi" data-kind="late">
          <dt>{t.late}</dt>
          <dd>{summary.late}</dd>
        </div>
        <div className="teacher-studio-kpi" data-kind="absent">
          <dt>{t.absent}</dt>
          <dd>{summary.absent}</dd>
        </div>
        <div className="teacher-studio-kpi" data-kind="excused">
          <dt>{t.excused}</dt>
          <dd>{summary.excused}</dd>
        </div>
        <div className="teacher-studio-kpi" data-kind="rate">
          <dt>{t.attendanceRate}</dt>
          <dd>{summary.attendanceRate}%</dd>
        </div>
      </dl>

      {!summary.hasAttendance && students.length > 0 && (
        <div className="teacher-studio-warning" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{t.nobodyPresentWarning}</span>
        </div>
      )}

      {students.length === 0 ? (
        <p className="teacher-studio-empty">{t.noStudents}</p>
      ) : (
        <div className="teacher-studio-roster" role="list" aria-label={t.rosterTitle}>
          {students.map((student) => {
            const formattedComment = formatStoredComment(
              student.status,
              student.comment,
              student.mastery,
              student.stars,
            );
            const isPresentChecked = student.status === 'present' || student.status === 'late';

            return (
              <article key={student.id} className="teacher-studio-card" role="listitem">
                {/* Hidden form inputs for 100% backward compatibility with `save_teaching_log` RPC */}
                <input
                  type="checkbox"
                  name="present"
                  value={student.id}
                  checked={isPresentChecked}
                  readOnly
                  hidden
                  aria-hidden="true"
                />
                <input
                  type="hidden"
                  name={`comment-${student.id}`}
                  value={formattedComment}
                />

                <div className="teacher-studio-student-head">
                  <div className="teacher-studio-student-info">
                    <strong className="teacher-studio-student-name">{student.displayName}</strong>
                    {student.username && (
                      <span className="teacher-studio-student-meta">(@{student.username})</span>
                    )}
                  </div>

                  {/* Status Chips Radio Group */}
                  <div
                    className="teacher-studio-status-chips"
                    role="radiogroup"
                    aria-label={t.statusAria(student.displayName, '')}
                  >
                    <button
                      type="button"
                      className="teacher-studio-chip"
                      data-status="present"
                      role="radio"
                      aria-checked={student.status === 'present'}
                      disabled={disabled}
                      onClick={() => setStudentStatus(student.id, 'present')}
                    >
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <span>{t.statuses.present}</span>
                    </button>
                    <button
                      type="button"
                      className="teacher-studio-chip"
                      data-status="late"
                      role="radio"
                      aria-checked={student.status === 'late'}
                      disabled={disabled}
                      onClick={() => setStudentStatus(student.id, 'late')}
                    >
                      <Clock size={16} aria-hidden="true" />
                      <span>{t.statuses.late}</span>
                    </button>
                    <button
                      type="button"
                      className="teacher-studio-chip"
                      data-status="absent"
                      role="radio"
                      aria-checked={student.status === 'absent'}
                      disabled={disabled}
                      onClick={() => setStudentStatus(student.id, 'absent')}
                    >
                      <UserX size={16} aria-hidden="true" />
                      <span>{t.statuses.absent}</span>
                    </button>
                    <button
                      type="button"
                      className="teacher-studio-chip"
                      data-status="excused"
                      role="radio"
                      aria-checked={student.status === 'excused'}
                      disabled={disabled}
                      onClick={() => setStudentStatus(student.id, 'excused')}
                    >
                      <AlertCircle size={16} aria-hidden="true" />
                      <span>{t.statuses.excused}</span>
                    </button>
                  </div>
                </div>

                {/* Comprehension Mastery & Stars Rating */}
                <div className="teacher-studio-grading-row">
                  <div className="teacher-studio-mastery-group" role="group" aria-label={t.masteryTitle}>
                    <span className="teacher-studio-mastery-label">{t.masteryTitle}:</span>
                    <button
                      type="button"
                      className="teacher-studio-mastery-btn"
                      aria-checked={student.mastery === 'mastered'}
                      disabled={disabled}
                      onClick={() => setStudentMastery(student.id, 'mastered')}
                    >
                      <Sparkles size={14} aria-hidden="true" />
                      <span>{t.masteryLevels.mastered}</span>
                    </button>
                    <button
                      type="button"
                      className="teacher-studio-mastery-btn"
                      aria-checked={student.mastery === 'progressing'}
                      disabled={disabled}
                      onClick={() => setStudentMastery(student.id, 'progressing')}
                    >
                      <span>{t.masteryLevels.progressing}</span>
                    </button>
                    <button
                      type="button"
                      className="teacher-studio-mastery-btn"
                      aria-checked={student.mastery === 'needs_support'}
                      disabled={disabled}
                      onClick={() => setStudentMastery(student.id, 'needs_support')}
                    >
                      <span>{t.masteryLevels.needs_support}</span>
                    </button>
                  </div>

                  {/* 1-5 Stars Rating */}
                  <div
                    className="teacher-studio-stars"
                    role="group"
                    aria-label={t.starsAria(student.displayName, student.stars ?? 0)}
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        className={`teacher-studio-star-btn ${(student.stars ?? 0) >= star ? 'active' : ''}`}
                        aria-label={t.starsAria(student.displayName, star)}
                        disabled={disabled}
                        onClick={() => setStudentStars(student.id, (student.stars ?? 0) === star ? 0 : star)}
                      >
                        <Star
                          size={18}
                          fill={(student.stars ?? 0) >= star ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Individual Feedback & Quick Tags */}
                <div className="teacher-studio-feedback-section">
                  <div className="teacher-studio-feedback-head">
                    <label htmlFor={`feedback-${student.id}`}>{t.feedbackLabel}</label>
                    <span className="teacher-studio-feedback-counter">
                      {t.feedbackCharCount(student.comment.length)}
                    </span>
                  </div>
                  <textarea
                    id={`feedback-${student.id}`}
                    className="teacher-studio-textarea"
                    rows={2}
                    maxLength={1000}
                    placeholder={t.feedbackPlaceholder}
                    value={student.comment}
                    disabled={disabled}
                    onChange={(e) => setStudentComment(student.id, e.target.value)}
                  />

                  {/* Quick Tags Pills */}
                  <div className="teacher-studio-quick-tags" role="group" aria-label="Quick feedback tags">
                    {t.quickTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        className="teacher-studio-tag-btn"
                        disabled={disabled || student.comment.includes(tag)}
                        onClick={() => appendQuickTag(student.id, tag)}
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
