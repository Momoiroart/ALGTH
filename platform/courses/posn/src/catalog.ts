// Lightweight course facts for the platform shell (no lesson text, traces or React).
// The database stores the same version string on every POSN lesson (lessons.content_version);
// the course map only offers lessons whose version and slug this build ships.
export const POSN_CONTENT_VERSION = 'posn-2026-09-v1';
export const lessonSlugs: ReadonlySet<string> = new Set(['posn-2560-q1']);
