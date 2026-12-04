// Scratch harness (HARBOR-10328): mounts the banner standalone so a read-only Playwright script can picture both modes.
import { mountBanner } from '../../../apps/web/src/features/student/harbor/bannerScene';
(window as unknown as Record<string, unknown>).mountBanner = mountBanner;
(window as unknown as Record<string, unknown>).harnessReady = true;
