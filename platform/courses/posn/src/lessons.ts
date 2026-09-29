import { posn2560q1, posn2560q2 } from './lessons/theory2560.ts';
import { posn2563q2, posn2563q3 } from './lessons/theory2563.ts';
import { posn2564q2 } from './lessons/theory2564.ts';
import { posn2566mq6, posn2566mq7 } from './lessons/theory2566m.ts';
import type { TraceLesson } from './types.ts';
/**
 * Every shipped POSN lesson, in teaching order (= lessons.sort_order in the seed). Each unit's lessons are contiguous,
 * because the course map and the teacher list sort by unit first. Slugs must be in catalog.ts (test).
 */
export const traceLessons: readonly TraceLesson[] = [posn2560q1, posn2560q2, posn2564q2, posn2566mq7, posn2566mq6, posn2563q2, posn2563q3];
