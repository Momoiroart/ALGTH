import { lessons } from './lessons';

// Lightweight course facts for the platform shell (no runtime, editor or 3D code).
// CONTENT_VERSION names the lesson content this app build ships; the database stores
// the same string on each lesson, so the shell only offers lessons it can actually play.
export const CONTENT_VERSION = 'luau-2026-09-v1';
export const lessonSlugs: ReadonlySet<string> = new Set(lessons.map(lesson => lesson.id));
