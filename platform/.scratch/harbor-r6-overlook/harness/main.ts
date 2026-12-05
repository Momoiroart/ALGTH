// Scratch harness (r6, Owner #11127 concept A): mounts the Coding Knight Overlook banner standalone for stills, clips and tuning.
import { mountCkOverlook } from '../../../apps/web/src/features/student/harbor/ckOverlook';
(window as unknown as Record<string, unknown>).mountCkOverlook = mountCkOverlook;
(window as unknown as Record<string, unknown>).harnessReady = true;
