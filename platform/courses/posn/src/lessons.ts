import { posn2560q1, posn2560q2, posn2560q3, posn2560q9 } from './lessons/theory2560.ts';
import { posn2562q2 } from './lessons/theory2562.ts';
import { posn2563q2, posn2563q3 } from './lessons/theory2563.ts';
import { posn2564q2, posn2564q6 } from './lessons/theory2564.ts';
import { posn2566mq6, posn2566mq7 } from './lessons/theory2566m.ts';
import { posn2567mq1, posn2567mq7 } from './lessons/theory2567m.ts';
import type { TraceLesson } from './types.ts';
/**
 * Every shipped POSN lesson, in teaching order (= lessons.sort_order in the seed). Each unit's lessons are contiguous,
 * because the course map and the teacher list sort by unit first. Slugs must be in catalog.ts (test).
 * Batch 2 (29 Sep 2026) keeps both batches' orders: 2560 Q1-Q3-Q9, then the new units 2562 and 2567m, then 2564
 * (Q2, Q6), 2566m and 2563 as before.
 */
export const traceLessons: readonly TraceLesson[] = [
  posn2560q1, posn2560q2, posn2560q3, posn2560q9, posn2562q2, posn2567mq1, posn2567mq7, posn2564q2, posn2564q6,
  posn2566mq7, posn2566mq6, posn2563q2, posn2563q3,
];
