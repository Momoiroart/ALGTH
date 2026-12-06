// Scratch harness (Quest v2, Owner #11777 Q4/Q5): mounts the CK M1/M2 module banner standalone for stills, shots and fps.
import { mountModuleWallpaper } from '../../../apps/web/src/features/student/quest/moduleWallpaper';
(window as unknown as Record<string, unknown>).mountModuleWallpaper = mountModuleWallpaper;
(window as unknown as Record<string, unknown>).harnessReady = true;
