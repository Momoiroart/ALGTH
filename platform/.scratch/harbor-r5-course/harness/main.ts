// Scratch harness (Director r5): mounts the Mars / HKICO course wallpaper standalone for stills, clips and tuning.
import { mountCourseWallpaper } from '../../../apps/web/src/features/student/harbor/courseWallpaper';
(window as unknown as Record<string, unknown>).mountCourseWallpaper = mountCourseWallpaper;
(window as unknown as Record<string, unknown>).harnessReady = true;
