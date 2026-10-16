export const historyEn = {
  title: 'Recorded changes', help: 'Filter all saved events. Times are shown in Bangkok time (UTC+7).',
  action: 'Change type', all: 'All changes', actor: 'Changed by', everyone: 'Everyone', from: 'From date', to: 'Through date',
  apply: 'Apply filters', clear: 'Clear filters', loading: 'Loading history…', error: 'History could not be loaded. Try again.', retry: 'Try again',
  empty: 'No distinct changes on this page. Try another page or clear the filters.', previous: 'Previous', next: 'Next', page: (n: number) => `Page ${n}`,
  meeting: 'History for this meeting', invalid: 'The meeting link or date range is invalid. Clear the filters and try again.',
  when: 'When', who: 'Changed by', what: 'Change', system: 'System', unknown: 'Not recorded', reason: 'Reason',
  before: 'Before', after: 'After', details: 'Recorded technical details', legacy: 'No reason was recorded.',
  fields: { starts_at: 'Start', ends_at: 'End', teacher_id: 'Teacher', room_id: 'Room', status: 'Status', room_share_requested: 'Share room for this meeting', teacher_overlap_ok: 'Teacher overlap allowed', mixed_pay_mode: 'Mixed-class pay' },
  yes: 'Yes', no: 'No', statuses: { scheduled: 'Scheduled', cancelled: 'Cancelled', completed: 'Completed' },
  modes: { highest: 'Highest meeting once', separate: 'Pay separately' },
  actions: { 'session.edited': 'Meeting changed', 'session.rescheduled': 'Meeting moved', 'session.cancelled': 'Meeting cancelled', 'session.created': 'Meeting booked', 'class.updated': 'Class changed', 'class.created': 'Class created', 'room.updated': 'Room changed', 'teaching_log.approved': 'Report approved', 'teaching_log.rejected': 'Report returned' },
};
