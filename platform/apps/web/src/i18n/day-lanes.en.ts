export const dayLanesEn = {
  view:'Day view',list:'List',rooms:'Rooms',teachers:'Teachers',lane:'Lane',unassigned:'Unassigned',otherCourse:'Other course',
  search:'Class code or name, teacher, room or course',zoom:'Time scale',normal:'Standard',wide:'More space',
  roomUnassigned:'Room unassigned',roomUnavailable:'Room unavailable',
  conflicts:(n:number)=>`${n} ${n===1?'meeting with a conflict':'meetings with conflicts'}`,
  help:'Scroll inside the timeline. Short cards expand on focus or hover; very short meetings widen the time scale. On phones, lanes use chronological cards.',
  scope:'Conflicts include other branches and hidden filters in this month’s authorized data. These lanes do not confirm availability; booking still checks the server.',
  roomConflict:'Room overlap',teacherConflict:'Teacher overlap',shared:'Allowed shared room',scheduled:'Scheduled',cancelled:'Cancelled',
  earlier:'From previous day',later:'Into next day',details:'Open meeting',reports:'reports',unknown:'Reports unknown',none:'Not reported',
  absent:'Recorded absent',unrecorded:'Not recorded',reportsLoading:'Checking reports…',reportsFailed:'Report counts unavailable. Open a meeting to retry.',
} as const;
