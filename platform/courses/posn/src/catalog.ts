// Lightweight course facts for the platform shell (no lesson text, traces or React).
// The database stores the same version string on every POSN lesson (lessons.content_version);
// the course map only offers lessons whose version and slug this build ships.
export const POSN_CONTENT_VERSION = 'posn-2026-09-v1';
export const lessonSlugs: ReadonlySet<string> = new Set([
  'posn-2560-q1', 'posn-2560-q2', 'posn-2560-q3', 'posn-2562-q2', 'posn-2567m-q1', 'posn-2560-q9', 'posn-2566m-q3',
  'posn-2566m-q7', 'posn-2564-q6', 'posn-2566e-q6', 'posn-2566m-q4', 'posn-2566m-q6', 'posn-2567m-q4',
  'posn-2567m-q6', 'posn-2564-q7', 'posn-2567m-q3', 'posn-2564-q1', 'posn-2564-q3', 'posn-2565-q9', 'posn-2561-q5',
  'posn-2562-q3', 'posn-2562-q8', 'posn-2563-q2', 'posn-2564-q4', 'posn-2565-q1', 'posn-2566m-q2', 'posn-2566m-q5',
  'posn-2567m-q5', 'posn-2567m-q7', 'posn-2567m-q9', 'posn-2560-q4', 'posn-2563-q3', 'posn-2565-q2', 'posn-2565-q3',
  'posn-2566m-q1', 'posn-2567m-q8', 'posn-2564-q2',
]);
