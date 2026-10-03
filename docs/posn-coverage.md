# POSN coverage (P1)

P1 of the POSN plan (PROGRESS, "POSN curriculum and supplied-paper inventory") maps every question in the supplied papers to:
- a stable source ID
- its module (topic)
- prerequisites
- difficulty
- the lesson format it needs
- a review state

Branch `claude/posn-p1`, 2 October 2026.

The ledger is `platform/courses/posn/src/coverage.ts`. The tables at the end are generated from it. To regenerate them, run `pnpm --filter @algorithmics/posn coverage-doc` in `platform`. `coverage.test.ts` fails if they drift.

## How the papers were read

1. **Source:** the 14 PDFs (114 pages) in the course-source folder `ข้อสอบค่าย 1 สอวน.คอม`, read-only, with the Owner's permission (TEAM_CHAT 2 Oct 16:22).
2. **Nothing copied:** none of the papers' content is in git. The ledger holds metadata and our own one-line summaries, never a paper's text, code or answers.
3. **Two independent readings:** each paper was read page by page, then recounted by a second, independent reader. That reader counted the questions before seeing the first list. An adjudicator settled the remaining differences on the page.
4. **Third check for theory:** the 72 questions of the 8 theory files also match Claude's classification of 29 September (pages, marks and counts).
5. **Check pass:**
   - The photographed 2566 file was compared with the English 2566m paper, question by question and token by token.
   - Every near-duplicate across years was compared.
   - The pages the adjudicators could not open were re-read.
6. **Independent review:** Relief checked every entry against the papers (2 October, 17:37, under the Owner's read-only approval). Its one fix (a misprinted sample in practical 2560 Q3) and its 18 notes are in the ledger.

## What the inventory found

1. **The count:** 16 papers in 14 files, with 121 questions and 129 items. A separately answered sub-part is its own item.
   - 13 items repeat another source, which leaves 116 items, each counted once.
   - The Owner left out 9 of them (undefined behaviour; see the decisions below), which leaves **107 items to teach**: at P1, 20 shipped lessons and 87 to build. The generated tables at the end are live: P3 marks each lesson it ships.

2. **The photographed file `2566 posncom66.pdf` holds three papers, not one practical paper.** They are the POSN Bangkok centre's 2566:
   - mid-camp theory paper (pages 2-8)
   - end-of-camp theory paper (pages 9-15)
   - practical paper (pages 16-21)

   The mid-camp paper is the Thai original of `theory2566m`, the English translation that our three 2566m lessons came from.
   - **The shipped lessons stand:** their code matches the Thai original token by token.
   - **Q3:** the translation changes the answer. It gives the line's x-intercept where the Thai original gives its y-intercept.
   - **Q8:** the translation leaves the date ambiguous. The Thai original names Thai National Mother's Day.

3. **What the items ask** (each counted once, including the 9 traces left out later):

   | Kind | Items |
   |---|---|
   | Find-the-output traces | 63 |
   | Trace, then answer about the output (a value, a set or a matrix) | 11 |
   | Find a missing value or loop bound | 4 |
   | Write a program | 31 |
   | Written answer from the learner's own program | 1 |
   | Puzzles with no code | 6 |

4. **Modules (the Owner's module request, 2 Oct):** each item sits in the highest topic it needs. Each module lists the questions that read code, then the tasks that write it, easy to hard.
   - **Module 1** (variables and input/output) and **module 8** (reusable code) have no items.
   - **Modules 2-3** have 4 items between them: one operators trace and three short programs.
   - **Most items to teach** sit in loops (26), nested loops and patterns (27), and arrays and strings (35).
   - **Optional puzzles** (no code) have their own lane after the graded questions, in module 9.
   - **One exception to the highest-topic rule:** theory2564-q10 sits in module 9 as a long trace that mixes every topic, although its highest need is functions (module 7). It reuses Q9's function, so Q9 comes first.
   - **Why:** the papers assume the basics, so they start at loops.

5. **Families and repeats:**
   - **Families:** 16 groups share one template with changed numbers or rules. One example is the 4x4 grid of 2560 Q8, 2561 Q3 and 2562 Q7. Build a family as one batch.
   - **Repeats across years:** two questions repeat the same task with the same data: practical 2560 Q5 = 2564 Q4, and theory 2565 Q10 = 2567m Q10.

6. **No answer keys:** no paper prints its answers. Answers will come from:
   - compiled C, for the traces, as for the shipped lessons
   - a reviewed reference solution with test cases, for each program task

## Owner decisions (2 October, 17:00)

The Owner chose these in Claude's session after the P1 report (TEAM_CHAT OWNER APPROVAL, 17:00).

1. **Undefined behaviour (9 traces): left out.** The items are 2560 Q7, 2561 Q4, 2562 Q4, 2563 Q7, 2565 Q4, 2567m Q2, and end-of-camp 2566 Q3-Q5.
   - **Why:** their printed output depends on the compiler or on memory layout, so there is no single right answer.
   - **Ledger:** they are marked `excluded`. A later "find the bug" extra could use them, but it is not approved.
2. **Puzzles with no code (6): optional practice.** The items are 2564 Q12, 2565 Q10 (= 2567m Q10), 2565 Q11, 2566m Q8, and end-of-camp 2566 Q1-Q2.
   - **Plan:** an optional exam-practice set in module 9, on a simple answer page.
3. **Licences: use all papers.**

   | Papers | What they print |
   |---|---|
   | The photographed 2566 file | A CC BY-NC-ND badge: non-commercial use only, no adapted versions |
   | Official POSN papers: theory 2560, 2562 and 2564; practical 2560 and 2564 | Exam-room rules, but no licence |
   | The other papers | No licence; some name only the POSN project in a title |

   - **Decision:** the Owner chose to build from every paper, including the 2566 file.
4. **2566m Q3: build it from the Thai original.** This was not asked separately. It follows this report's recommendation, which "use all papers" covers, and the lesson's source note will say so.
5. **Next step: P2 (topic modules)**, with Relief reviewing P1 in parallel.

**Still open:** running learners' C (31 tasks). P3 must choose how a learner's program runs and is judged; that needs its own Owner decision.

| Option | Trade-off |
|---|---|
| In the browser | A C interpreter or compiler. No server cost, but either a subset of C or a large download. |
| A judge server | Full C, but hosting and cost. A server or any paid service needs the Owner's approval. |

## Gaps: what the course needs beyond the papers

- **Original teaching lessons:** modules 1-3 (variables and input/output, operators, if/else) and module 8 (reusable code) need them. Each must be labelled as teaching material, not as an exam question.
- **Player work:**

  | Needed | For |
  |---|---|
  | Answer modes: a value, a set, a matrix, a loop bound | Trace-then-answer and find-the-missing items |
  | Array, pointer and 2D-grid views | Module 6 |
  | Call frames | Module 7 |
  | A program judge | The 31 program tasks |
  | A simple answer page | The puzzles |

## Revised estimate for P2-P4

**Assumptions:**
- Days are working days for Claude, the builder.
- The pace of 29 September: batches 1-3b added 19 trace lessons and 8 player extensions between 01:41 and 19:18, reviews included. The remaining work has bigger pieces: the judge, new views and the program tasks.
- One module batch at a time, with Relief's review and the Owner's look in between.
- The judge decision is made before P3.2 starts.

| Step | What | Builder days |
|---|---|---|
| P2 | Topic modules over the stable lesson IDs. The year moves into the source details; class pins, drafts, progress and unlocks are kept. | 2 |
| P3.1 | Modules 4-5, reading: 21 items, using the new answer modes | 2 |
| P3.2 | The program judge (after the Owner's decision), original lessons for modules 1-3, and the 16 program tasks of modules 2-5 | 5-6 |
| P3.3 | Module 6: 18 traces with array, pointer and 2D views; 15 program tasks; one written answer | 4-5 |
| P3.4 | Module 7 (8 traces with call frames); module 8 original lessons; module 9 (the long 2564 Q10 trace and the optional puzzles) | 3 |
| P4 | Coverage audit: every answer and test case rechecked, and old progress checked after the upgrade | 1-2 |
| **Total** | | **17-20** |

**Calendar time:** with review rounds and the Owner's looks, that is about four calendar weeks.

**Biggest unknowns:**
- the judge decision
- the number of review rounds each module takes

## Generated tables

<!-- coverage:start (generated from platform/courses/posn/src/coverage.ts; do not edit by hand) -->

### Totals

| What | Count |
|---|---|
| PDF files | 14 |
| Pages | 114 |
| Papers (the 2566 file holds three) | 16: 10 theory, 6 practical |
| Questions | 121 |
| Items (a separately answered sub-part is its own item) | 129 |
| Items that repeat another source (same) | 13 |
| Items, each counted once | 116 |
| Left out by an Owner decision | 9 |
| Items to teach | 107 |
| Shipped items | 41 |
| Shipped lessons (a question with parts is one lesson) | 37 |
| To do | 66 |
| Waiting for a decision | 0 |

### Items by kind

| Kind | Player | To teach | Shipped | To do | Decision | Left out |
|---|---|---|---|---|---|---|
| trace | trace-player | 54 | 26 | 28 | 0 | 9 |
| trace-answer | trace-player | 11 | 11 | 0 | 0 | 0 |
| find-missing | trace-player | 4 | 4 | 0 | 0 | 0 |
| write-program | program-judge | 31 | 0 | 31 | 0 | 0 |
| program-answer | answer-page | 1 | 0 | 1 | 0 | 0 |
| puzzle | answer-page | 6 | 0 | 6 | 0 | 0 |

### Items by module

| Module | To teach | Read code | Write code | Optional practice | Shipped | To do | Decision | Left out |
|---|---|---|---|---|---|---|---|---|
| 1. Variables and input/output | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 2. Operators and expressions | 3 | 1 | 2 | 0 | 0 | 3 | 0 | 0 |
| 3. if/else | 1 | 0 | 1 | 0 | 0 | 1 | 0 | 0 |
| 4. Loops | 26 | 18 | 8 | 0 | 18 | 8 | 0 | 1 |
| 5. Nested loops and patterns | 27 | 22 | 5 | 0 | 22 | 5 | 0 | 0 |
| 6. Arrays and strings | 35 | 19 | 16 | 0 | 1 | 34 | 0 | 7 |
| 7. Functions | 8 | 8 | 0 | 0 | 0 | 8 | 0 | 1 |
| 8. Reusable code and modules | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 9. Mixed algorithms and exam practice | 7 | 1 | 0 | 6 | 0 | 7 | 0 | 0 |

### Modules, easy to hard

Each module lists the questions that read code first, then the tasks that write it, then any optional puzzles with no code, each easy to hard. A question's parts stay together, at the difficulty of its hardest part. An item repeated in another source is listed once, and the items left out by an Owner decision are listed after the modules.

#### 1. Variables and input/output

No paper item needs only this topic: the module needs original lessons.

#### 2. Operators and expressions

Read code:

| # | Item | Kind | Difficulty | Review | Family | Summary |
|---|---|---|---|---|---|---|
| 1 | theory2563-q1 | trace | 1 | todo |  | Three print statements evaluating mixed arithmetic with precedence and modulo on integers, plus adding an offset to a character. |

Write code:

| # | Item | Kind | Difficulty | Review | Family | Summary |
|---|---|---|---|---|---|---|
| 1 | practical2562-q1 | write-program | 1 | todo | floor-tiles | Tiles repeat ABCD along each row, each row starting one letter later; given a row and column, print that tile's letter. |
| 2 | practical2561-q4 | write-program | 2 | todo | floor-tiles | A floor is tiled with repeating ABCD shifted one letter per row; given a position, print the X of five letters centred there. |

#### 3. if/else

Write code:

| # | Item | Kind | Difficulty | Review | Family | Summary |
|---|---|---|---|---|---|---|
| 1 | practical2566-q4 | write-program | 3 | todo |  | Given month length, weekday of day 1 and a birth date, sum the calendar neighbours above, below, left and right. |

#### 4. Loops

Read code:

| # | Item | Kind | Difficulty | Review | Family | Summary |
|---|---|---|---|---|---|---|
| 1 | theory2560-q1 | trace | 1 | shipped: posn-2560-q1 |  | A single for loop accumulates doubled loop counters into a sum and prints the total; one assignment inside the loop is dead code. |
| 2 | theory2560-q2 | trace | 1 | shipped: posn-2560-q2 |  | A loop whose control variable is a char running through the uppercase alphabet adds a constant to a counter each pass; print the counter. |
| 3 | theory2560-q3 | trace | 1 | shipped: posn-2560-q3 | multiples-of-7 | Sum all multiples of seven within a bounded range using a loop with a modulo test, then print the sum. |
| 4 | theory2562-q2 | trace | 1 | shipped: posn-2562-q2 | multiples-of-7 | Loop over a range adding each multiple of seven to a sum twice, then print the total. |
| 5 | theory2567m-q1 | trace | 1 | shipped: posn-2567m-q1 |  | Trace a for loop that adds the integers from -1 up to 100 into a running sum, then give the printed total. |
| 6 | theory2560-q9 | trace | 2 | shipped: posn-2560-q9 |  | Two char variables move up and down the alphabet when a loop counter hits multiples of two different numbers; print both final letters. |
| 7 | theory2566m-q3 | trace-answer | 2 | shipped: posn-2566m-q3 |  | Write the line described in words (slope and x-intercept) into the loop as y in terms of x, then sum the printed values. |
| 8 | theory2566m-q7 | trace | 2 | shipped: posn-2566m-q7 |  | Trace a loop that adds the numbers below 100 divisible by both 3 and 5, then give the printed sum. |
| 9 | theory2564-q6 | trace | 3 | shipped: posn-2564-q6 | skip-ahead | A loop to 100 that also increments its own counter inside a multiple-of-3-or-5 test, summing the bumped values. |
| 10 | endcamp2566-q6 | trace | 3 | shipped: posn-2566e-q6 |  | Several sequential loops with different steps accumulate into a running sum; print two totals. |
| 11 | theory2566m-q4-a | trace-answer | 3 | shipped: posn-2566m-q4 |  | Two loops print letters offset from 'B' at multiples of 3 and of 5; find the intersection of the two printed letter sets. |
| 12 | theory2566m-q4-b | trace-answer | 3 | shipped: posn-2566m-q4 |  | Using the same two printed letter sets, find the set difference B minus A. |
| 13 | theory2566m-q4-c | trace-answer | 3 | shipped: posn-2566m-q4 |  | Using the same two letter sets, evaluate the union of their intersection with B. |
| 14 | theory2566m-q6 | trace | 3 | shipped: posn-2566m-q6 |  | Trace five loop iterations with an if/else-if chain and global updates, then give the two final printed values. |
| 15 | theory2567m-q4 | find-missing | 3 | shipped: posn-2567m-q4 |  | Find the loop bound that makes a Fibonacci-style loop end with a given final term. |
| 16 | theory2567m-q6 | trace-answer | 3 | shipped: posn-2567m-q6 |  | Two loops print letters stepping up from A and down from Z with even and multiple-of-3 adjustments; find the intersection of the two printed sets. |
| 17 | theory2564-q7 | trace | 4 | shipped: posn-2564-q7 | skip-ahead | Same self-incrementing loop, keeping a running total modulo 24 and printing an offset letter whenever the counter is a multiple of five. |
| 18 | theory2567m-q3 | find-missing | 4 | shipped: posn-2567m-q3 |  | Find the loop upper bound that makes an accumulating loop, whose added value changes when m mod 5 is 1, print a given sum. |

Write code:

| # | Item | Kind | Difficulty | Review | Family | Summary |
|---|---|---|---|---|---|---|
| 1 | practical2564-q1 | write-program | 1 | todo |  | Read n and m up to 1000 and print the sum of integers from n to m that are divisible by 2 or 3. |
| 2 | practical2564-q3 | write-program | 1 | todo |  | Read a decimal number of up to 12 digits and print the sum of its digits. |
| 3 | practical2563-q1 | write-program | 2 | todo |  | Read a binary number of up to 16 bits and print its decimal value. |
| 4 | practical2563-q6 | write-program | 2 | todo |  | Brick stacks of height h use letters rotating by one per stack; given h, n and c, list stack c's letters bottom to top. |
| 5 | practical2564-q2 | write-program | 2 | todo | fibonacci | Read n up to 100 and print the n-th term of the sequence 1, 1, 2, 3, 5, 8 and so on. |
| 6 | practical2560-q5 | write-program | 3 | todo |  | Given a month number and the weekday of that month's first day, output the weekday number of 12 August using the given month-length table. |
| 7 | practical2562-q2 | write-program | 3 | todo |  | Stack k alphabet strips of length x, each shifted right one cell and continuing the alphabet; read the letters vertically at column n. |
| 8 | practical2566-q1 | write-program | 3 | todo |  | Read A, B and position x; print the x-th digit from the left of A times B, or underscore. |

#### 5. Nested loops and patterns

Read code:

| # | Item | Kind | Difficulty | Review | Family | Summary |
|---|---|---|---|---|---|---|
| 1 | theory2564-q1 | trace | 2 | shipped: posn-2564-q1 |  | An outer loop repeats an inner count of multiples of three in a small range and accumulates the counts into a printed sum. |
| 2 | theory2564-q3 | trace | 2 | shipped: posn-2564-q3 | letter-grid | Nested loops print a 5x4 grid of letters, where each letter is a base letter offset by the sum of row and column. |
| 3 | theory2565-q9 | trace | 2 | shipped: posn-2565-q9 |  | Nested loops add both counters to a sum whenever one is a multiple of three and the other a multiple of forty-one. |
| 4 | theory2561-q5 | trace | 3 | shipped: posn-2561-q5 |  | Two nested loops compute a sum and print values or triples when two different modulo conditions on the loop variables hold. |
| 5 | theory2562-q3 | find-missing | 3 | shipped: posn-2562-q3 |  | Choose a starting character and two integers so a nested loop printing a growing triangle of consecutive letters produces the shown pattern. |
| 6 | theory2562-q8 | trace | 3 | shipped: posn-2562-q8 |  | Two nested loops with different steps, one counting down, count pairs whose remainders mod six agree; print the count. |
| 7 | theory2563-q2 | trace | 3 | shipped: posn-2563-q2 | letter-rows | Nested loops print a 6x6 grid of post-incremented letters, resetting the starting letter after each row from the loop counters. |
| 8 | theory2564-q4 | trace | 3 | shipped: posn-2564-q4 | letter-grid | Like the previous grid, but each letter is shifted up or down by one depending on the parity of row plus column. |
| 9 | theory2565-q1 | trace | 3 | shipped: posn-2565-q1 | three-sums | Nested loops update three accumulators, adding an extra amount when the outer counter is a multiple of three; two final values are printed. |
| 10 | theory2566m-q2-a | trace-answer | 3 | shipped: posn-2566m-q2 | grid-determinant | A nested loop prints a 3x3 grid of conditionally reset sums; find the determinant of that matrix. |
| 11 | theory2566m-q2-b | trace-answer | 3 | shipped: posn-2566m-q2 | grid-determinant | Using the same 3x3 printed grid, find the sum of all its entries. |
| 12 | theory2566m-q5 | trace | 3 | shipped: posn-2566m-q5 |  | Trace a nested loop that prints a 5-row by 6-column grid of letters chosen by an index formula wrapped with modulo 26. |
| 13 | theory2567m-q5-a | trace-answer | 3 | shipped: posn-2567m-q5 |  | A nested loop prints a 5x5 letter square with growing increments; name the letter in the centre of the square. |
| 14 | theory2567m-q5-b | trace-answer | 3 | shipped: posn-2567m-q5 |  | Using the same printed letter square, count how many times the letter D appears. |
| 15 | theory2567m-q7 | trace | 3 | shipped: posn-2567m-q7 | remembered-m | Trace a nested loop where a remembered value updates when x plus y is divisible by 7, and both feed a running sum. |
| 16 | theory2567m-q9 | trace-answer | 3 | shipped: posn-2567m-q9 | grid-determinant | A nested loop prints a 3x3 grid of conditionally reduced sums; find the determinant of that matrix. |
| 17 | theory2560-q4 | trace | 4 | shipped: posn-2560-q4 |  | Nested loops update a running sum with a modulo-based decrement; every third outer pass reduces it mod 26 and prints a letter. |
| 18 | theory2563-q3 | trace | 4 | shipped: posn-2563-q3 | letter-rows | Triple nested loops print growing runs of spaces and conditionally print incrementing letters, producing a staircase-shaped letter pattern. |
| 19 | theory2565-q2 | trace | 4 | shipped: posn-2565-q2 | three-sums | Variant of the accumulator trace with a downward inner loop, if/else growth, and a final letter computed from the last loop counters. |
| 20 | theory2565-q3 | trace | 4 | shipped: posn-2565-q3 |  | Nested loops update two letters from opposite ends of the alphabet by comparison, printing them whenever the counters sum to fifty. |
| 21 | theory2566m-q1 | trace-answer | 4 | shipped: posn-2566m-q1 |  | Two nested-loop blocks print 4x4 grids of sums that reset to 0 past a threshold; take them as matrices A and B and compute AB. |
| 22 | theory2567m-q8 | find-missing | 4 | shipped: posn-2567m-q8 | remembered-m | Find the inner-loop upper bound that makes a nested loop with modulo-4 updates print a given sum. |

Write code:

| # | Item | Kind | Difficulty | Review | Family | Summary |
|---|---|---|---|---|---|---|
| 1 | practical2560-q1 | write-program | 2 | todo |  | Read an integer N up to 100 and print every prime number smaller than N, one per line. |
| 2 | practical2562-q5 | write-program | 2 | todo |  | Given N, print a left-aligned letter triangle whose row i has i letters, using exactly N letters from A and wrapping after Z. |
| 3 | practical2563-q3 | write-program | 2 | todo |  | Read N up to 100 and print the first N prime numbers separated by commas. |
| 4 | practical2562-q4 | write-program | 3 | todo |  | Read n up to 20000; if n is the product of two primes print both on separate lines, otherwise print no. |
| 5 | practical2560-q2 | write-program | 4 | todo |  | Given n from 1 to 20, draw an X-shaped pinwheel of letters counting down to A at the centre, beside a matching X of asterisks. |

#### 6. Arrays and strings

Read code:

| # | Item | Kind | Difficulty | Review | Family | Summary |
|---|---|---|---|---|---|---|
| 1 | theory2562-q5 | trace | 2 | todo |  | A counter cycles through a modulo-five reset over many loop passes, then indexes a short string; print the character and counter. |
| 2 | theory2564-q2 | trace | 2 | shipped: posn-2564-q2 |  | A loop cycles a reversed index through a four-letter array and sums each letter's distance from 'A'. |
| 3 | theory2564-q8 | trace | 2 | todo | arrays-a-b | Loop bound comes from a precedence expression; prints pairs from two arrays whose product is divisible by five. |
| 4 | theory2565-q6 | trace | 2 | todo |  | Fills a 5x5 grid with a modulo-ten product formula and prints it as a table of digits. |
| 5 | theory2561-q1 | trace | 3 | todo |  | Nested loops drive a switch whose cases update an index, then print characters picked from a string by that index. |
| 6 | theory2561-q6 | trace | 3 | todo |  | A loop fills an array of structs (a number and a letter), copying some entries from the one before; selected entries are printed. |
| 7 | theory2564-q5 | trace | 3 | todo |  | A character grows by increasing steps; each new value is searched in a string's first sixteen characters and printed per match. |
| 8 | theory2564-q11 | trace | 3 | todo |  | Two char pointers step through a string and a char array, printing pairs. A pointer-plus-offset statement that does nothing is a trap. |
| 9 | theory2565-q5 | trace | 3 | todo |  | A char pointer is reset to an array start and advanced by amounts from an int array, printing the pointed letter each round. |
| 10 | theory2565-q8 | trace | 3 | todo |  | An array is filled from a modulo formula; a pointer steps through it, printing odd-position values and summing even-position ones. |
| 11 | endcamp2566-q7 | trace | 3 | todo |  | Fill a char array by a modulo-25 letter formula, then move a pointer around and print characters. |
| 12 | endcamp2566-q8 | trace | 3 | todo |  | Overwrite characters in a string inside a loop, then print three characters; misleading indentation and shadowed loop variable. |
| 13 | endcamp2566-q9 | trace | 3 | todo |  | Fill an int array by a modulo formula, step a pointer twice per loop, printing some values and summing others. |
| 14 | theory2560-q8 | trace | 4 | todo | fill-4x4-grid | A pointer stepping on a condition fills a 4x4 array from letter differences; a 3x3 part prints by y, 3 down to 1, with offsets. |
| 15 | theory2561-q3 | trace | 4 | todo | fill-4x4-grid | The same 4x4 fill as 2560 Q8 over another letter array; the 3x3 part prints by y, 3 down to 1, with no offset. |
| 16 | theory2562-q7 | trace | 4 | todo | fill-4x4-grid | The same 4x4 fill over a reversed letter list; the 3x3 part prints by y, 3 down to 1, with offsets. |
| 17 | theory2563-q4 | trace | 4 | todo |  | Two nested counting loops filter pairs by modulo and ordering conditions, then print a letter and number chosen from parallel arrays. |
| 18 | theory2560-q5 | trace | 5 | todo | index-steps | Nested loops with a stepping inner loop mutate an index variable through modulo and a bit mask, printing shifted characters from a small char array. |
| 19 | theory2560-q6 | trace | 5 | todo | index-steps | Variant of the previous question with a different char array and an unused pointer: trace the index updates and printed shifted characters. |

Write code:

| # | Item | Kind | Difficulty | Review | Family | Summary |
|---|---|---|---|---|---|---|
| 1 | practical2561-q3 | write-program | 2 | todo |  | Given first and last house numbers between 1 and 3000, count how many of each digit 0-9 are needed for all plates. |
| 2 | practical2564-q6 | write-program | 2 | todo |  | Read a 13-digit barcode and print YES or NO depending on whether its check digit satisfies the weighted-sum rule described. |
| 3 | practical2566-q5 | write-program | 2 | todo |  | Read one word of at most 20 letters and print the alphabetically earliest letter that occurs exactly once. |
| 4 | practical2561-q1 | write-program | 3 | todo |  | Read a positive integer up to one million and print how many primes are less than or equal to it. |
| 5 | practical2561-q2 | write-program | 3 | todo |  | Read a number of thorns and their lengths, then draw each thorn as left-pointing slashes, stacked top to bottom with a shared right edge. |
| 6 | practical2562-q3 | write-program | 3 | todo | base-addition | Read two hexadecimal numbers on separate lines and print their sum in hexadecimal. |
| 7 | practical2563-q2 | write-program | 3 | todo |  | Generate N random numbers 1-99, print them, then print the first half sorted descending and the second half ascending, separated by a bar. |
| 8 | practical2563-q4 | write-program | 3 | todo |  | Encrypt a text by writing it row-wise into a k by k grid with spaces replaced by 7, then reading the grid column by column. |
| 9 | practical2564-q5 | write-program | 3 | todo | dice-faces | Read a three-digit number and draw the three dice faces side by side in star art, or print ERROR for an invalid digit. |
| 10 | practical2566-q2 | write-program | 3 | todo |  | Read a hexadecimal number up to FFFF and print its binary and octal forms on two lines. |
| 11 | practical2560-q3 | write-program | 4 | todo | base-addition | Read a base between 2 and 16 and two numbers written in that base, then print their sum in the same base. |
| 12 | practical2560-q4 | write-program | 4 | todo |  | Read a count of stalactites (up to 20) and each length (up to 15), then draw them side by side with backslash and slash characters. |
| 13 | practical2561-q5 | write-program | 4 | todo |  | Given the weekday of 1 January, a leap-year flag and a month number, print that month's calendar grid under Sun-Sat headings. |
| 14 | practical2566-q3 | write-program | 4 | todo | dice-faces | Read a three-digit number and draw three dice faces side by side as 3x3 dot patterns, underscores for invalid digits. |
| 15 | practical2563-q5-a | write-program | 5 | todo | fibonacci | Read N up to 500 and print Fibonacci terms N-1, N and N+1, counting the sequence from 0 as the first term. |
| 16 | practical2563-q5-b | program-answer | 5 | todo | fibonacci | Run the Q5 program and write two given terms of the sequence into the blanks provided. |

#### 7. Functions

Read code:

| # | Item | Kind | Difficulty | Review | Family | Summary |
|---|---|---|---|---|---|---|
| 1 | theory2562-q1 | trace | 2 | todo |  | Two small functions, one with a local that hides a global; a loop computes an unused sum, and only one composed function call is printed. |
| 2 | theory2563-q5 | trace | 2 | todo |  | A function returns the square of a sum; main prints its result, a simple sum, and a letter offset by a modulo expression. |
| 3 | theory2562-q6 | trace | 3 | todo |  | A helper copies a character through pointer parameters whose local increments have no outside effect; a later loop sums common multiples plus a counter. |
| 4 | theory2563-q6 | trace | 3 | todo |  | A 10x10 array is filled with row plus column, then a function sums the entries strictly below the diagonal and prints the total. |
| 5 | theory2565-q7 | trace | 3 | todo |  | A function maps coordinates to a letter by a modulo formula; a 2D array is filled, then one column is printed. |
| 6 | theory2561-q7 | trace | 4 | todo | two-helpers | Nested loops build a value; whenever it is a multiple of four, print a helper result that combines a global array lookup and a remainder. |
| 7 | theory2564-q9 | trace | 4 | todo | arrays-a-b | A function sums an array while overwriting a global array's tail; main prints the sum it returns on each of five calls. |
| 8 | theory2561-q2 | trace | 5 | todo | two-helpers | Nested loops call two helper functions that read a global array and move a global char pointer; print chosen characters and a final sum. |

#### 8. Reusable code and modules

No paper item needs only this topic: the module needs original lessons.

#### 9. Mixed algorithms and exam practice

Read code:

| # | Item | Kind | Difficulty | Review | Family | Summary |
|---|---|---|---|---|---|---|
| 1 | theory2564-q10 | trace | 5 | todo | arrays-a-b | A long trace: outer and inner loops call a side-effecting sum function, branch on a threshold, mutate arrays and print computed letters. |

Optional practice (no code):

| # | Item | Kind | Difficulty | Review | Family | Summary |
|---|---|---|---|---|---|---|
| 1 | theory2565-q11 | puzzle | 2 | todo |  | No code: work out the total walking distance of a trip with a detour back to a post box, from two given distances. |
| 2 | endcamp2566-q1 | puzzle | 2 | todo |  | No code: count the whole numbers from 1 to 100 that contain neither the digit 3 nor the digit 5. |
| 3 | endcamp2566-q2 | puzzle | 2 | todo |  | No code: four readers report sums of facing page numbers in a book; name the one whose sum is impossible. |
| 4 | theory2564-q12 | puzzle | 3 | todo |  | No code: place the digits 1-9 once in a 3x3 grid that matches given row and column sums, then give the main-diagonal sum. |
| 5 | theory2565-q10 | puzzle | 3 | todo |  | No code: place 1-9 once in nine connected circles so that the corners of each of six squares add up to 20. |
| 6 | theory2566m-q8 | puzzle | 3 | todo |  | No code: in a non-leap year that starts on a Saturday, find the weekday of Mother's Day. |

#### Left out by an Owner decision

| Item | Module | Kind | Why |
|---|---|---|---|
| theory2560-q7 | 6 | trace | Undefined behaviour: the last printed character is read past the end of a string, so it depends on memory layout. Left out of the graded course (Owner, 2 Oct). |
| theory2561-q4 | 6 | trace | Undefined behaviour: the loop reads a fourth row of a 3x3 array. The print looks guarded by the if but is not (indentation trap). Left out of the graded course (Owner, 2 Oct). |
| theory2562-q4 | 6 | trace | Undefined behaviour, twice: before the loop the pointer is set one element before the start of an array, and the loop compares one element past the end of a string. The printed output stays the same in practice, but it is formally undefined. Left out of the graded course (Owner, 2 Oct). |
| theory2563-q7 | 6 | trace | Undefined behaviour: the last two prints read past the end of the 12-letter array. Left out of the graded course (Owner, 2 Oct). |
| theory2565-q4 | 6 | trace | Undefined behaviour: a file-scope char array declared without a size gets one element but is written 20 times. It needs a size before it can be traced. Left out of the graded course (Owner, 2 Oct). |
| theory2567m-q2 | 4 | trace | Undefined behaviour: the sum overflows int partway through the loop, so the printed value depends on the compiler. Left out of the graded course (Owner, 2 Oct). |
| endcamp2566-q3 | 7 | trace | Undefined behaviour: the recursive branch does not return its result, so the value main prints is not defined. Left out of the graded course (Owner, 2 Oct). |
| endcamp2566-q4 | 6 | trace | Undefined behaviour: an array declared with an empty initializer (zero length, a GNU extension) is written at indices 1-10. Left out of the graded course (Owner, 2 Oct). |
| endcamp2566-q5 | 6 | trace | Undefined behaviour: the copy loop writes a sixth row of a 5-row array, which may overwrite the globals after it. Left out of the graded course (Owner, 2 Oct). |

### Papers

#### theory2560

Theory, 2560. File: ข้อสอบทฤษฎี(ไล่โค้ด)/theory2560.pdf, pages 1-9 of 9. Printed on the cover: 9 questions, 31 points, 180 minutes. Questions: 9; printed marks: 31.

Camp 1/2560 theory paper. The cover lists 9 questions (31 marks) and 3 hours. All nine are find-the-output traces; no answer key. The programs use conio.h, getch() and implicit-int main().

| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |
|---|---|---|---|---|---|---|---|
| theory2560-q1 | 2 | 1 | trace | output | 4 | 1 | shipped: posn-2560-q1 |
| theory2560-q2 | 3 | 1 | trace | output | 4 | 1 | shipped: posn-2560-q2 |
| theory2560-q3 | 3 | 1 | trace | output | 4 | 1 | shipped: posn-2560-q3 |
| theory2560-q4 | 4 | 4 | trace | output | 5 | 4 | shipped: posn-2560-q4 |
| theory2560-q5 | 5 | 7 | trace | output | 6 | 5 | todo |
| theory2560-q6 | 6 | 7 | trace | output | 6 | 5 | todo |
| theory2560-q7 | 7 | 5 | trace | output | 6 | 5 | excluded |
| theory2560-q8 | 8 | 3 | trace | output | 6 | 4 | todo |
| theory2560-q9 | 9 | 2 | trace | output | 4 | 2 | shipped: posn-2560-q9 |

#### theory2561

Theory, 2561. File: ข้อสอบทฤษฎี(ไล่โค้ด)/theory2561.pdf, pages 1-7 of 7. Printed on the cover: none. Questions: 7; printed marks: 30.

Camp 1/2561 theory paper with no cover: 7 questions, one per page, whose printed marks add up to 30; no time is stated. All are find-the-output traces; no answer key.

| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |
|---|---|---|---|---|---|---|---|
| theory2561-q1 | 1 | 3 | trace | output | 6 | 3 | todo |
| theory2561-q2 | 2 | 4 | trace | output | 7 | 5 | todo |
| theory2561-q3 | 3 | 6 | trace | output | 6 | 4 | todo |
| theory2561-q4 | 4 | 4 | trace | output | 6 | 4 | excluded |
| theory2561-q5 | 5 | 6 | trace | output | 5 | 3 | shipped: posn-2561-q5 |
| theory2561-q6 | 6 | 4 | trace | output | 6 | 3 | todo |
| theory2561-q7 | 7 | 3 | trace | output | 7 | 4 | todo |

#### theory2562

Theory, 2562. File: ข้อสอบทฤษฎี(ไล่โค้ด)/theory2562.pdf, pages 1-9 of 9. Printed on the cover: 8 questions, 30 points, 180 minutes. Questions: 8; printed marks: 30.

Camp 1/2562 theory paper. The cover lists 8 questions (30 marks) and 3 hours (09.00-12.00). Seven find-the-output traces and one fill-in question (Q3); no answer key.

| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |
|---|---|---|---|---|---|---|---|
| theory2562-q1 | 2 | 4 | trace | output | 7 | 2 | todo |
| theory2562-q2 | 3 | 4 | trace | output | 4 | 1 | shipped: posn-2562-q2 |
| theory2562-q3 | 4 | 6 | find-missing | values | 5 | 3 | shipped: posn-2562-q3 |
| theory2562-q4 | 5 | 5 | trace | output | 6 | 5 | excluded |
| theory2562-q5 | 6 | 2 | trace | output | 6 | 2 | todo |
| theory2562-q6 | 7 | 4 | trace | output | 7 | 3 | todo |
| theory2562-q7 | 8 | 3 | trace | output | 6 | 4 | todo |
| theory2562-q8 | 9 | 2 | trace | output | 5 | 3 | shipped: posn-2562-q8 |

#### theory2563

Theory, 2563. File: ข้อสอบทฤษฎี(ไล่โค้ด)/theory2563.pdf, pages 1-7 of 7. Printed on the cover: 7 questions, 42 points. Questions: 7; printed marks: 42.

Camp 1/2563 theory paper (part 1; the practical paper is part 2). Page 1 gives 7 questions and 42 marks; no time is stated. All are find-the-output traces; no answer key.

| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |
|---|---|---|---|---|---|---|---|
| theory2563-q1 | 1 | 3 | trace | output | 2 | 1 | todo |
| theory2563-q2 | 2 | 6 | trace | output | 5 | 3 | shipped: posn-2563-q2 |
| theory2563-q3 | 3 | 6 | trace | output | 5 | 4 | shipped: posn-2563-q3 |
| theory2563-q4 | 4 | 10 | trace | output | 6 | 4 | todo |
| theory2563-q5 | 5 | 3 | trace | output | 7 | 2 | todo |
| theory2563-q6 | 6 | 6 | trace | output | 7 | 3 | todo |
| theory2563-q7 | 7 | 8 | trace | output | 6 | 4 | excluded |

#### theory2564

Theory, 2564. File: ข้อสอบทฤษฎี(ไล่โค้ด)/theory2564.pdf, pages 1-10 of 10. Printed on the cover: 12 questions, 25 points, 180 minutes. Questions: 12; printed marks: 50.

Camp 1/2564 theory paper. The cover says 12 questions, 25 points and 3 hours; page 2 says the printed marks (50) count as 25 beside a 50-point practical. Eleven traces and one digit-grid puzzle (Q12); no answer key.

| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |
|---|---|---|---|---|---|---|---|
| theory2564-q1 | 2 | 2 | trace | output | 5 | 2 | shipped: posn-2564-q1 |
| theory2564-q2 | 3 | 2 | trace | output | 6 | 2 | shipped: posn-2564-q2 |
| theory2564-q3 | 3 | 5 | trace | output | 5 | 2 | shipped: posn-2564-q3 |
| theory2564-q4 | 4 | 5 | trace | output | 5 | 3 | shipped: posn-2564-q4 |
| theory2564-q5 | 4 | 6 | trace | output | 6 | 3 | todo |
| theory2564-q6 | 5 | 3 | trace | output | 4 | 3 | shipped: posn-2564-q6 |
| theory2564-q7 | 5 | 3 | trace | output | 4 | 4 | shipped: posn-2564-q7 |
| theory2564-q8 | 6 | 4 | trace | output | 6 | 2 | todo |
| theory2564-q9 | 7 | 5 | trace | output | 7 | 4 | todo |
| theory2564-q10 | 8 | 5 | trace | output | 9 | 5 | todo |
| theory2564-q11 | 9 | 5 | trace | output | 6 | 3 | todo |
| theory2564-q12 | 10 | 5 | puzzle | value | 9 | 3 | todo |

#### theory2565

Theory, 2565. File: ข้อสอบทฤษฎี(ไล่โค้ด)/theory2565.pdf, pages 1-6 of 6. Printed on the cover: none. Questions: 11; printed marks: 30.

Headed "POSN Theory Practice (AY2022)" and printed in English; treated as the official 2565 paper (Owner, 29 Sep 2026). No cover data; the printed marks add up to 30, with half marks. Nine traces (Q1-Q9) and two puzzles without code (Q10, Q11); no answer key.

| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |
|---|---|---|---|---|---|---|---|
| theory2565-q1 | 1 | 2 | trace | output | 5 | 3 | shipped: posn-2565-q1 |
| theory2565-q2 | 1 | 3 | trace | output | 5 | 4 | shipped: posn-2565-q2 |
| theory2565-q3 | 2 | 3.5 | trace | output | 5 | 4 | shipped: posn-2565-q3 |
| theory2565-q4 | 2 | 3 | trace | output | 6 | 3 | excluded |
| theory2565-q5 | 3 | 5 | trace | output | 6 | 3 | todo |
| theory2565-q6 | 3 | 5 | trace | output | 6 | 2 | todo |
| theory2565-q7 | 4 | 2.5 | trace | output | 7 | 3 | todo |
| theory2565-q8 | 4 | 3 | trace | output | 6 | 3 | todo |
| theory2565-q9 | 5 | 1 | trace | output | 5 | 2 | shipped: posn-2565-q9 |
| theory2565-q10 | 5 | 1 | puzzle | placement | 9 | 3 | todo |
| theory2565-q11 | 6 | 1 | puzzle | value | 9 | 2 | todo |

#### theory2566m

Theory, 2566. File: ข้อสอบทฤษฎี(ไล่โค้ด)/theory2566m-unofficial.pdf, pages 1-8 of 8. Printed on the cover: none. Questions: 8; printed marks: 30.

An unofficial English translation of the Bangkok-centre camp 1/2566 mid-camp theory paper, whose Thai original is midcamp2566 (the same 8 questions, checked one by one). Page 1 is a cover note; the marks add up to 30. Two questions differ from the Thai original: Q3 (a translation error that changes the answer) and Q8 (the date is ambiguous in English).

| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |
|---|---|---|---|---|---|---|---|
| theory2566m-q1 | 2 | 5 | trace-answer | matrix | 5 | 4 | shipped: posn-2566m-q1 |
| theory2566m-q2-a (2.1) | 3 | (4 shared) | trace-answer | value | 5 | 3 | shipped: posn-2566m-q2 |
| theory2566m-q2-b (2.2) | 3 | (4 shared) | trace-answer | value | 5 | 2 | shipped: posn-2566m-q2 |
| theory2566m-q3 | 4 | 3 | trace-answer | value | 4 | 2 | shipped: posn-2566m-q3 |
| theory2566m-q4-a (4.1) | 5 | (3 shared) | trace-answer | set | 4 | 3 | shipped: posn-2566m-q4 |
| theory2566m-q4-b (4.2) | 5 | (3 shared) | trace-answer | set | 4 | 2 | shipped: posn-2566m-q4 |
| theory2566m-q4-c (4.3) | 5 | (3 shared) | trace-answer | set | 4 | 2 | shipped: posn-2566m-q4 |
| theory2566m-q5 | 6 | 5 | trace | output | 5 | 3 | shipped: posn-2566m-q5 |
| theory2566m-q6 | 7 | 4 | trace | output | 4 | 3 | shipped: posn-2566m-q6 |
| theory2566m-q7 | 8 | 2 | trace | output | 4 | 2 | shipped: posn-2566m-q7 |
| theory2566m-q8 | 8 | 4 | puzzle | value | 9 | 3 | todo |

#### theory2567m

Theory, 2567. File: ข้อสอบทฤษฎี(ไล่โค้ด)/theory2567m.pdf, pages 1-9 of 9. Printed on the cover: none. Questions: 10; printed marks: 20.

A Thai camp 1 practice theory paper from 2567 with no cover, setter or time limit; the marks add up to 20. The code on every page is an editor screenshot numbered from line 7 or 8, with no text layer. Q3, Q4 and Q8 ask for a missing loop bound.

| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |
|---|---|---|---|---|---|---|---|
| theory2567m-q1 | 1 | 1 | trace | output | 4 | 1 | shipped: posn-2567m-q1 |
| theory2567m-q2 | 1 | 1 | trace | output | 4 | 3 | excluded |
| theory2567m-q3 | 2 | 2 | find-missing | value | 4 | 4 | shipped: posn-2567m-q3 |
| theory2567m-q4 | 3 | 2 | find-missing | value | 4 | 3 | shipped: posn-2567m-q4 |
| theory2567m-q5-a | 4 | (2 shared) | trace-answer | value | 5 | 3 | shipped: posn-2567m-q5 |
| theory2567m-q5-b | 4 | (2 shared) | trace-answer | value | 5 | 3 | shipped: posn-2567m-q5 |
| theory2567m-q6 | 5 | 3 | trace-answer | set | 4 | 3 | shipped: posn-2567m-q6 |
| theory2567m-q7 | 6 | 2 | trace | output | 5 | 3 | shipped: posn-2567m-q7 |
| theory2567m-q8 | 7 | 2 | find-missing | value | 5 | 4 | shipped: posn-2567m-q8 |
| theory2567m-q9 | 8 | 3 | trace-answer | value | 5 | 3 | shipped: posn-2567m-q9 |
| theory2567m-q10 | 9 | 2 | puzzle | placement | 9 | 3 | same as theory2565-q10 |

#### midcamp2566

Theory, 2566. File: ข้อสอบปฏิบัติ/2566 posncom66.pdf, pages 2-8 of 21 (photographs). Printed on the cover: none. Questions: 8; printed marks: 30.

Pages 2-8 of posncom66.pdf: 21 phone photographs with no text layer that bundle the 2566 mid-camp and end-of-camp theory papers and the practical paper of the POSN Bangkok centre (four schools). The cover (page 1) prints the academic year and a CC BY-NC-ND licence badge, but no camp number, time or totals. The mid-camp paper: 8 questions, 30 marks. It is the Thai original of theory2566m, so each item is counted once, under theory2566m. No answer key.

| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |
|---|---|---|---|---|---|---|---|
| midcamp2566-q1 | 2 | 5 | trace-answer | matrix | 5 | 4 | same as theory2566m-q1 |
| midcamp2566-q2-a | 3 | (4 shared) | trace-answer | value | 5 | 3 | same as theory2566m-q2-a |
| midcamp2566-q2-b | 3 | (4 shared) | trace-answer | value | 5 | 2 | same as theory2566m-q2-b |
| midcamp2566-q3 | 4 | 3 | trace-answer | value | 4 | 2 | same as theory2566m-q3 |
| midcamp2566-q4-a | 5 | (3 shared) | trace-answer | set | 4 | 3 | same as theory2566m-q4-a |
| midcamp2566-q4-b | 5 | (3 shared) | trace-answer | set | 4 | 2 | same as theory2566m-q4-b |
| midcamp2566-q4-c | 5 | (3 shared) | trace-answer | set | 4 | 2 | same as theory2566m-q4-c |
| midcamp2566-q5 | 6 | 5 | trace | output | 5 | 3 | same as theory2566m-q5 |
| midcamp2566-q6 | 7 | 4 | trace | output | 4 | 3 | same as theory2566m-q6 |
| midcamp2566-q7 | 8 | 2 | trace | output | 4 | 2 | same as theory2566m-q7 |
| midcamp2566-q8 | 8 | 4 | puzzle | value | 9 | 3 | same as theory2566m-q8 |

#### endcamp2566

Theory, 2566. File: ข้อสอบปฏิบัติ/2566 posncom66.pdf, pages 9-15 of 21 (photographs). Printed on the cover: none. Questions: 9; printed marks: 30.

Pages 9-15 of posncom66.pdf: the end-of-camp theory paper, 9 questions, 30 marks. Q1 and Q2 have no code, and Q3-Q5 rely on undefined behaviour. No answer key.

| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |
|---|---|---|---|---|---|---|---|
| endcamp2566-q1 | 9 | 2 | puzzle | value | 9 | 2 | todo |
| endcamp2566-q2 | 9 | 2 | puzzle | choice | 9 | 2 | todo |
| endcamp2566-q3 | 9 | 5 | trace | output | 7 | 4 | excluded |
| endcamp2566-q4 | 10 | 5 | trace | output | 6 | 4 | excluded |
| endcamp2566-q5 | 11 | 4 | trace | output | 6 | 4 | excluded |
| endcamp2566-q6 | 12 | 4 | trace | output | 4 | 3 | shipped: posn-2566e-q6 |
| endcamp2566-q7 | 13 | 2 | trace | output | 6 | 3 | todo |
| endcamp2566-q8 | 14 | 3 | trace | output | 6 | 3 | todo |
| endcamp2566-q9 | 15 | 3 | trace | output | 6 | 3 | todo |

#### practical2560

Practical, 2560. File: ข้อสอบปฏิบัติ/2560 ข้อสอบค่าย1 คัดไปค่าย2_ภาคปฏิบัติ.pdf, pages 1-5 of 5. Printed on the cover: 5 questions, 40 points, 180 minutes. Questions: 5; printed marks: 40.

Camp 1/2560 practical paper. The cover lists 5 tasks of 8 marks each (40) and 3 hours (09.00-12.00); programs are judged on their output. Sample inputs and outputs only; no answer key.

| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |
|---|---|---|---|---|---|---|---|
| practical2560-q1 | 2 | 8 | write-program | program | 5 | 2 | todo |
| practical2560-q2 | 3 | 8 | write-program | program | 5 | 4 | todo |
| practical2560-q3 | 4 | 8 | write-program | program | 6 | 4 | todo |
| practical2560-q4 | 4 | 8 | write-program | program | 6 | 4 | todo |
| practical2560-q5 | 5 | 8 | write-program | program | 4 | 3 | todo |

#### practical2561

Practical, 2561. File: ข้อสอบปฏิบัติ/2561 ข้อสอบคัดค่าย1 ไปค่าย2_สอวน คอมพิวเตอร์_ปฏิบัติ.pdf, pages 1-6 of 6. Printed on the cover: none. Questions: 5; printed marks: none.

Camp 1/2561 practical paper: 5 titled tasks (Q2 runs over two pages); no cover, marks or time. Sample inputs and outputs only.

| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |
|---|---|---|---|---|---|---|---|
| practical2561-q1 | 1 | – | write-program | program | 6 | 3 | todo |
| practical2561-q2 | 2, 3 | – | write-program | program | 6 | 3 | todo |
| practical2561-q3 | 4 | – | write-program | program | 6 | 2 | todo |
| practical2561-q4 | 5 | – | write-program | program | 2 | 2 | todo |
| practical2561-q5 | 6 | – | write-program | program | 6 | 4 | todo |

#### practical2562

Practical, 2562. File: ข้อสอบปฏิบัติ/2562 ข้อสอบค่าย1 ไปค่าย2 สอวน_คอมพิวเตอร์_ปฏิบัติ.pdf, pages 1-5 of 5. Printed on the cover: none. Questions: 5; printed marks: none.

Camp 1/2562 practical paper: 5 tasks, one per page; no cover, marks or time. Sample inputs and outputs only.

| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |
|---|---|---|---|---|---|---|---|
| practical2562-q1 | 1 | – | write-program | program | 2 | 1 | todo |
| practical2562-q2 | 2 | – | write-program | program | 4 | 3 | todo |
| practical2562-q3 | 3 | – | write-program | program | 6 | 3 | todo |
| practical2562-q4 | 4 | – | write-program | program | 5 | 3 | todo |
| practical2562-q5 | 5 | – | write-program | program | 5 | 2 | todo |

#### practical2563

Practical, 2563. File: ข้อสอบปฏิบัติ/2563 ค่าย1ไปค่าย2 สอวน_ปฏิบัติ.pdf, pages 1-6 of 6. Printed on the cover: none. Questions: 6; printed marks: none.

Camp 1/2563 practical paper (part 2; the theory paper is part 1): 6 tasks, one per page; no cover, marks or time. Q5 also asks for two values written in blanks (item b). Sample inputs and outputs only.

| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |
|---|---|---|---|---|---|---|---|
| practical2563-q1 | 1 | – | write-program | program | 4 | 2 | todo |
| practical2563-q2 | 2 | – | write-program | program | 6 | 3 | todo |
| practical2563-q3 | 3 | – | write-program | program | 5 | 2 | todo |
| practical2563-q4 | 4 | – | write-program | program | 6 | 3 | todo |
| practical2563-q5-a | 5 | – | write-program | program | 6 | 5 | todo |
| practical2563-q5-b | 5 | – | program-answer | values | 6 | 3 | todo |
| practical2563-q6 | 6 | – | write-program | program | 4 | 2 | todo |

#### practical2564

Practical, 2564. File: ข้อสอบปฏิบัติ/2564 ข้อสอบค่าย1คัดไปค่าย2-ภาคปฏิบัติ-6ข้อ.pdf, pages 1-6 of 6. Printed on the cover: 6 questions, 50 points, 180 minutes. Questions: 6; printed marks: 50.

Camp 1/2564 practical paper. The cover lists 6 tasks (50 marks: 5, 5, 10, 10, 10, 10) and 3 hours, and allows only stdio.h, math.h and string.h. Sample inputs and outputs only.

| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |
|---|---|---|---|---|---|---|---|
| practical2564-q1 | 2 | 5 | write-program | program | 4 | 1 | todo |
| practical2564-q2 | 3 | 5 | write-program | program | 4 | 2 | todo |
| practical2564-q3 | 3 | 10 | write-program | program | 4 | 1 | todo |
| practical2564-q4 | 4 | 10 | write-program | program | 4 | 3 | same as practical2560-q5 |
| practical2564-q5 | 5 | 10 | write-program | program | 6 | 3 | todo |
| practical2564-q6 | 6 | 10 | write-program | program | 6 | 2 | todo |

#### practical2566

Practical, 2566. File: ข้อสอบปฏิบัติ/2566 posncom66.pdf, pages 16-21 of 21 (photographs). Printed on the cover: none. Questions: 5; printed marks: none.

Pages 16-21 of posncom66.pdf: the practical paper, 5 tasks; no marks or time are printed. Sample inputs and outputs only.

| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |
|---|---|---|---|---|---|---|---|
| practical2566-q1 | 16 | – | write-program | program | 4 | 3 | todo |
| practical2566-q2 | 17 | – | write-program | program | 6 | 3 | todo |
| practical2566-q3 | 18 | – | write-program | program | 6 | 4 | todo |
| practical2566-q4 | 19, 20 | – | write-program | program | 3 | 3 | todo |
| practical2566-q5 | 21 | – | write-program | program | 6 | 2 | todo |

### Notes

| Item | Review | Note |
|---|---|---|
| theory2560-q5 | todo | Trap: the inner for has only the unbraced if as its body, so the later increment belongs to the outer loop despite its indentation. |
| theory2560-q6 | todo | A variant of Q5 with another array; an unused pointer is a distractor. |
| theory2560-q7 | excluded | Undefined behaviour: the last printed character is read past the end of a string, so it depends on memory layout. Left out of the graded course (Owner, 2 Oct). |
| theory2561-q1 | todo | Trap: most values match no case label and there is no default, so the switch does nothing for them; only the last label ever matches, once. |
| theory2561-q2 | todo | A local int in main shadows the global array that the helpers use. |
| theory2561-q4 | excluded | Undefined behaviour: the loop reads a fourth row of a 3x3 array. The print looks guarded by the if but is not (indentation trap). Left out of the graded course (Owner, 2 Oct). |
| theory2561-q5 | shipped | Misprint: both ifs print the equality operator as "= =", which does not compile. The intent (==) is clear: shown as printed, declared as a misprint (E18) and read as ==. |
| theory2561-q6 | todo | The only paper question that needs a struct; an unused char is a distractor. |
| theory2561-q7 | todo | Shares the helper template of Q2; a local int shadows the global array. |
| theory2562-q1 | todo | The local x in f_x hides the global x, and the loop's sum is never printed (distractors). |
| theory2562-q3 | shipped | Many answers are right (only the difference of the two integers matters), so two rules read from the run mark it: the first letter, and the step. A pair that is right only because a char wraps around at 256 is not yet, with a note, and the replay hides the three values until the answer is right or shown (Owner, 3 Oct). |
| theory2562-q4 | excluded | Undefined behaviour, twice: before the loop the pointer is set one element before the start of an array, and the loop compares one element past the end of a string. The printed output stays the same in practice, but it is formally undefined. Left out of the graded course (Owner, 2 Oct). |
| theory2562-q6 | todo | The helper increments its pointer parameters locally, which has no effect outside (a trap). |
| theory2563-q1 | todo | No loop or if: the only paper trace for the operators module. |
| theory2563-q7 | excluded | Undefined behaviour: the last two prints read past the end of the 12-letter array. Left out of the graded course (Owner, 2 Oct). |
| theory2564-q3 | shipped | A file-scope variable is declared without a type: pre-standard C (GCC gnu89 warns, MSVC accepts it at /W3; newer GCC and Clang refuse it). The lesson shows it as printed, compiles it as an int, and says so. |
| theory2564-q4 | shipped | A file-scope variable is declared without a type: pre-standard C (GCC gnu89 warns, MSVC accepts it at /W3; newer GCC and Clang refuse it). The lesson shows it as printed, compiles it as an int, and says so. |
| theory2564-q9 | todo | The function is called before it is declared (implicit declaration, C89 only); modern compilers reject it, so the lesson must say so. The function also writes into the global array it is given. |
| theory2564-q10 | todo | It reuses Q9's function, so Q9 comes first. It sits in module 9 as a long trace that mixes every topic, although its highest need is functions (module 7). The function is called before it is declared (implicit declaration, C89 only); modern compilers reject it, so the lesson must say so. |
| theory2564-q11 | todo | A statement p1+x; does nothing (a trap). |
| theory2564-q12 | todo | Not C: optional exam practice in module 9 (Owner, 2 Oct). |
| theory2565-q4 | excluded | Undefined behaviour: a file-scope char array declared without a size gets one element but is written 20 times. It needs a size before it can be traced. Left out of the graded course (Owner, 2 Oct). |
| theory2565-q10 | todo | Not C: optional exam practice in module 9 (Owner, 2 Oct). Several arrangements are right, so it needs a rule check; theory2567m Q10 is the same puzzle. |
| theory2565-q11 | todo | Not C: optional exam practice in module 9 (Owner, 2 Oct). The lesson should state that the route is one straight road (the paper implies it). |
| theory2566m-q1 | shipped | The answer is the product of the two printed 4x4 grids taken as matrices: it needs a matrix answer and matrix multiplication. |
| theory2566m-q2-a | shipped | The 4 marks cover 2.1 and 2.2 together. Needs a 3x3 determinant. |
| theory2566m-q2-b | shipped | The 4 marks cover 2.1 and 2.2 together. |
| theory2566m-q3 | shipped | Translation error: the English paper gives the line's x-intercept where the Thai original (midcamp2566 Q3) gives its y-intercept, so the answers differ. Built from the Thai original (Owner, 2 Oct: use all papers): its words, its code with the box, and its data. |
| theory2566m-q4-a | shipped | The 3 marks cover 4.1-4.3 together; the answers are sets of letters. |
| theory2566m-q4-b | shipped | The 3 marks cover 4.1-4.3 together. |
| theory2566m-q4-c | shipped | The 3 marks cover 4.1-4.3 together. |
| theory2566m-q8 | todo | Not C: optional exam practice in module 9 (Owner, 2 Oct). The English says only "Mother's Day"; the Thai original names Thai National Mother's Day (12 August, not printed), so the lesson must state the date. |
| theory2567m-q2 | excluded | Undefined behaviour: the sum overflows int partway through the loop, so the printed value depends on the compiler. Left out of the graded course (Owner, 2 Oct). |
| theory2567m-q3 | shipped | Exactly one loop bound gives the stated sum (MSVC builds of the bounds next to it print other sums). The traps are the order of the lines (the sum adds the old value before the if changes it) and the bound being one more than the last m; m mod 5 of a negative m is never 1 in C or in maths, so it changes nothing here. |
| theory2567m-q4 | shipped | Exactly one loop bound gives the stated term (MSVC builds of the bounds next to it print other terms): the bound counts the passes from x = 0, one more than the last x. |
| theory2567m-q5-a | shipped | The 2 marks cover both blanks, which have no printed labels. |
| theory2567m-q5-b | shipped | The 2 marks cover both blanks, which have no printed labels. |
| theory2567m-q7 | shipped | The outer for has no braces; m starts at its global value 5, which is added until the first update (traps). |
| theory2567m-q8 | shipped | Exactly one inner-loop bound gives the stated sum (MSVC builds of 11 and 13 print 153 and 183). The bound ends every inner loop, so the replay stops where hint 2 reaches, row 4 (x = 0, y = 5), before anything the box changes: the same step for every bound from 5 up. |
| theory2567m-q9 | shipped | A variant of theory2566m Q2 (each cell is one more). Needs a 3x3 determinant. |
| midcamp2566-q3 | same | The Thai original: its data differ from the English translation (theory2566m Q3), and these are the ones to build from. |
| midcamp2566-q8 | same | The Thai paper names the day but does not print its date (12 August). |
| endcamp2566-q1 | todo | Not C: optional exam practice in module 9 (Owner, 2 Oct). The wording could also be read as "not both digits"; the lesson must say which. |
| endcamp2566-q2 | todo | Not C: optional exam practice in module 9 (Owner, 2 Oct). |
| endcamp2566-q3 | excluded | Undefined behaviour: the recursive branch does not return its result, so the value main prints is not defined. Left out of the graded course (Owner, 2 Oct). |
| endcamp2566-q4 | excluded | Undefined behaviour: an array declared with an empty initializer (zero length, a GNU extension) is written at indices 1-10. Left out of the graded course (Owner, 2 Oct). |
| endcamp2566-q5 | excluded | Undefined behaviour: the copy loop writes a sixth row of a 5-row array, which may overwrite the globals after it. Left out of the graded course (Owner, 2 Oct). |
| endcamp2566-q7 | todo | Precedence trap: *p+1 adds one to the letter instead of moving the pointer. |
| endcamp2566-q8 | todo | Traps: misleading indentation and a shadowed loop variable. |
| practical2560-q2 | todo | The gap between the two drawings is not defined; the judge needs a fixed contract or whitespace-tolerant checking. |
| practical2560-q3 | todo | Misprint: the base-5 sample prints a sum with the digit 6, which base 5 does not have (the correct sum is 111). Never use that sample as a test or a lesson example; the hex sample is right. The input and output labels and the case of digits above 9 are not specified. |
| practical2560-q4 | todo | Spacing is shown only by two hard-to-read samples. |
| practical2560-q5 | todo | The paper does not say how to count for months after August; February is fixed at 28 days. |
| practical2561-q1 | todo | N goes up to one million, and trial division up to the square root is fast enough: the judge must not set a time limit that refuses it. Module 6 (a sieve array) is a teaching choice. |
| practical2561-q2 | todo | The text says the thorns share a right edge, but only the drawings show which column it is in. |
| practical2561-q4 | todo | The samples match only if the given point is the centre of the X, not its start as the text says. |
| practical2561-q5 | todo | The calendar layout is shown by one sample only. |
| practical2562-q2 | todo | When a shifted strip no longer covers the column it is skipped, which only an example shows. |
| practical2562-q3 | todo | No maximum length is given; if the values fit in an int, scanf %x and printf %X solve it in a few lines. |
| practical2562-q4 | todo | The order of the two primes and the case of a prime squared are not addressed. |
| practical2563-q1 | todo | Sixteen binary digits fit a long long read as a decimal integer; reading a string also works. A 4-bit table is printed. |
| practical2563-q2 | todo | The numbers are random, so the judge must check the sorted halves against the printed list. |
| practical2563-q3 | todo | The spacing after the commas is not specified. |
| practical2563-q4 | todo | The worked text has one letter more than the sample, and text longer than k x k cells is not covered. |
| practical2563-q5-a | todo | Terms up to N = 500 exceed 64-bit integers: big-number addition with digit arrays. |
| practical2563-q5-b | todo | No marks are printed. The 50th term fits a long long; only the 100th needs big-number addition. |
| practical2563-q6 | todo | Letters cycle within the first h letters, but only 15 letters exist while h may be 16; n is not needed. |
| practical2564-q2 | todo | Terms beyond n = 92 overflow a signed long long (n = 93 fits only unsigned), so the tests must cap n at 92 or the task needs big numbers. |
| practical2564-q3 | todo | Twelve digits exceed an int: use long long or read a string. |
| practical2564-q5 | todo | Face widths and spacing are not defined, and the printed samples are misaligned. |
| practical2564-q6 | todo | The barcode picture and the stated digit grouping disagree. |
| practical2566-q1 | todo | The product of inputs up to 100000 overflows an int (use long long). The text uses x for both the product and the position, and the input labels are unclear. |
| practical2566-q2 | todo | A base table for 0-33 is printed; the case of hex input letters is not stated. |
| practical2566-q3 | todo | The text says the faces are drawn with asterisks but the photographed samples show dots, and the row of an invalid digit's underscores is not stated: settle both in the test contract. |
| practical2566-q4 | todo | Left and right neighbours stop at the edge of the week, which only the samples show. |
| practical2566-q5 | todo | The output for a word with no letter that occurs once is not specified. |

### Families (one template, changed numbers or rules)

| Family | Items |
|---|---|
| multiples-of-7 | theory2560-q3, theory2562-q2 |
| index-steps | theory2560-q5, theory2560-q6 |
| pointer-walk | theory2560-q7, theory2562-q4 |
| fill-4x4-grid | theory2560-q8, theory2561-q3, theory2562-q7 |
| two-helpers | theory2561-q2, theory2561-q7 |
| letter-rows | theory2563-q2, theory2563-q3 |
| letter-grid | theory2564-q3, theory2564-q4 |
| skip-ahead | theory2564-q6, theory2564-q7 |
| arrays-a-b | theory2564-q8, theory2564-q9, theory2564-q10 |
| three-sums | theory2565-q1, theory2565-q2 |
| grid-determinant | theory2566m-q2-a, theory2566m-q2-b, theory2567m-q9, midcamp2566-q2-a, midcamp2566-q2-b |
| remembered-m | theory2567m-q7, theory2567m-q8 |
| base-addition | practical2560-q3, practical2562-q3 |
| floor-tiles | practical2561-q4, practical2562-q1 |
| fibonacci | practical2563-q5-a, practical2563-q5-b, practical2564-q2 |
| dice-faces | practical2564-q5, practical2566-q3 |

<!-- coverage:end -->
