import { posn2560q1, posn2560q2, posn2560q3, posn2560q4, posn2560q9 } from './lessons/theory2560.ts';
import { posn2561q5 } from './lessons/theory2561.ts';
import { posn2562q2, posn2562q3, posn2562q8 } from './lessons/theory2562.ts';
import { posn2563q2, posn2563q3 } from './lessons/theory2563.ts';
import { posn2564q1, posn2564q2, posn2564q3, posn2564q4, posn2564q6, posn2564q7 } from './lessons/theory2564.ts';
import { posn2565q1, posn2565q2, posn2565q3, posn2565q9 } from './lessons/theory2565.ts';
import { posn2566eq6 } from './lessons/theory2566e.ts';
import { posn2566mq1, posn2566mq2, posn2566mq3, posn2566mq4, posn2566mq5, posn2566mq6, posn2566mq7 } from './lessons/theory2566m.ts';
import { posn2567mq1, posn2567mq3, posn2567mq4, posn2567mq5, posn2567mq6, posn2567mq7, posn2567mq8, posn2567mq9 } from './lessons/theory2567m.ts';
import { posn168q33 } from './lessons/fastx2568.ts';
import type { TraceLesson } from './types.ts';
/**
 * Every shipped POSN lesson, in teaching order (= lessons.sort_order in the seed). Each module's lessons are contiguous,
 * because the course map and the teacher list sort by module first. Slugs must be in catalog.ts (test).
 * P2 (2 Oct 2026): the units are topic modules (modules.ts), not papers. The order is the P1 ledger's module lineup
 * (coverage-doc.ts moduleItems: easy to hard within each module), so modules.test.ts derives it from coverage.ts:
 * Loops 1-16, Nested loops and patterns 17-36, Arrays and strings 37 (P3.1 stage 3d).
 */
export const traceLessons: readonly TraceLesson[] = [
  posn2560q1, posn2560q2, posn2560q3, posn2562q2, posn2567mq1, posn2560q9, posn2566mq3, posn2566mq7, posn2564q6,
  posn2566eq6, posn2566mq4, posn2566mq6, posn2567mq4, posn2567mq6, posn2564q7, posn2567mq3, posn2564q1, posn2564q3,
  posn2565q9, posn2561q5, posn2562q3, posn2562q8, posn2563q2, posn2564q4, posn2565q1, posn2566mq2, posn2566mq5,
  posn2567mq5, posn2567mq7, posn2567mq9, posn2560q4, posn2563q3, posn2565q2, posn2565q3, posn2566mq1, posn2567mq8,
  posn2564q2,
  // The fastxpson Python section (the Owner 12 Oct), after the C modules.
  posn168q33,
];
