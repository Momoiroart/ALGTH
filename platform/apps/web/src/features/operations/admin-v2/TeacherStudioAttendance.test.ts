import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import * as auth from '../../auth/AuthProvider';
import { TeacherStudioAttendance } from './TeacherStudioAttendance';
import { teacherStudioAttendanceEn, teacherStudioAttendanceTh } from './teacher-studio-attendance.i18n';

describe('TeacherStudioAttendance component', () => {
  const classMembers = [
    { student_id: 's1', joined_at: '2026-10-01T08:00:00Z' },
    { student_id: 's2', joined_at: '2026-10-02T08:00:00Z' },
    { student_id: 's3', joined_at: '2026-10-25T08:00:00Z' }, // after session end
  ];

  const profiles = [
    { id: 's1', display_name: 'Somchai Learner', username: 'somchai' },
    { id: 's2', display_name: 'Ananda Coder', username: 'ananda' },
    { id: 's3', display_name: 'Future Student', username: 'future' },
  ];

  const sessionEndsAt = '2026-10-10T12:00:00Z';

  for (const locale of ['en', 'th'] as const) {
    const copy = locale === 'en' ? teacherStudioAttendanceEn : teacherStudioAttendanceTh;

    it(`${locale}: renders conflict-free roster, status chips, and bilingual labels`, () => {
      vi.spyOn(auth, 'useAuth').mockReturnValue({ locale, roles: ['teacher'] } as unknown as ReturnType<typeof auth.useAuth>);

      const html = renderToStaticMarkup(
        createElement(TeacherStudioAttendance, {
          classMembers,
          profiles,
          sessionEndsAt,
        }),
      );

      // Verify title & tools
      expect(html).toContain(copy.title.replace('&', '&amp;'));
      expect(html).toContain(copy.markAllPresent);
      expect(html).toContain(copy.resetAll);

      // Verify students (s1, s2 present; s3 filtered out)
      expect(html).toContain('Somchai Learner');
      expect(html).toContain('Ananda Coder');
      expect(html).not.toContain('Future Student');

      // Verify status chips
      expect(html).toContain(copy.statuses.present);
      expect(html).toContain(copy.statuses.late);
      expect(html).toContain(copy.statuses.absent);
      expect(html).toContain(copy.statuses.excused);

      // Verify hidden inputs for RPC compatibility
      expect(html).toContain('name="present"');
      expect(html).toContain('value="s1"');
      expect(html).toContain('value="s2"');
      expect(html).toContain('name="comment-s1"');
      expect(html).toContain('name="comment-s2"');

      // Verify KPI bar counts
      expect(html).toContain(copy.enrolled);
      expect(html).toContain(copy.attendanceRate);
    });
  }

  it('renders warning when nobody is marked present', () => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({ locale: 'en', roles: ['teacher'] } as unknown as ReturnType<typeof auth.useAuth>);

    // All students marked absent in existing attendance
    const existingAttendance = [
      { student_id: 's1', present: false, comment: '' },
      { student_id: 's2', present: false, comment: '' },
    ];

    const html = renderToStaticMarkup(
      createElement(TeacherStudioAttendance, {
        classMembers,
        profiles,
        sessionEndsAt,
        existingAttendance,
      }),
    );

    expect(html).toContain(teacherStudioAttendanceEn.nobodyPresentWarning);
  });
});
