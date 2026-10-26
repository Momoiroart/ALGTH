export const meetingReportsEn = {
  title: 'Attendance & reports', loading: 'Checking reports…', unavailable: 'Reports unavailable. Attendance is unknown.',
  retry: 'Check again', refresh: 'Refresh reports', none: 'Not reported', open: 'Open report', report: 'Report',
  statuses: { draft: 'Draft', submitted: 'Submitted', approved: 'Approved', rejected: 'Returned', imported: 'Imported history' },
  draft: 'Draft — attendance is not confirmed.', unknown: 'Attendance not confirmed.', returned: 'Returned for changes; these are the last recorded counts.',
  present: 'Recorded present', absent: 'Recorded absent', unrecorded: 'Not recorded', guests: 'Guests',
  separate: 'Separate reports. Do not add their counts together.', author: 'Reported by', pupil: 'Pupil',
  private: 'Named attendance and comments are for authorized staff only.', missing: 'This report is unavailable. Refresh or return to the report list.',
  back: 'All submitted reports', selected: 'Selected report', history: 'Cancelled meeting — report history only.',
  note: 'Note for the school', parentFeedback: 'Feedback for parents',
} as const;
