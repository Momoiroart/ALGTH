# Buggy Studio curriculum

## Audience and intended learning

This twelve-lesson sequence is written for ages 8-12, with teacher support for physical robotics. It begins with a meaningful four-line program before asking learners to identify robot parts. Learners move from reading calls and arguments to ordering actions, handling inputs, tracing decisions, reading lists, and counting with a loop. They finish by designing a testable mission and a useful handover.

The reading level is a design target, not a claim of classroom validation. Durations remain the existing estimates. They include discussion and optional physical work; not every learner will need the same time.

## Four-stage method

Every lesson preserves four saved step positions while giving them distinct jobs:

1. **Predict:** a concrete story, a goal, a link to earlier learning, and an answerable prediction. The opening coding lesson includes a coherent four-line welcome rather than an isolated call.
2. **Explore:** a complete worked program or plan with line-level explanations and authored expected traces. Indentation is preserved in nested Python. These are paper expectations, never reported hardware observations.
3. **Build:** a Parsons-style task asks learners to arrange shuffled blocks into an explicitly requested sequence. Three hints progress from the relevant concept, to a structural clue, to a concrete ordering clue. Success explains the program's meaning; retry asks learners to inspect the relevant relationship.
4. **Create:** a changed requirement asks for independent code or a plan. Three observable criteria support self-review, followed by a stretch and a written reflection. The challenge reuses ideas without simply copying the worked example.

The order checker verifies the specified block sequence. It does not parse arbitrary solutions, execute Python, test a robot, or certify mastery. Prompts explicitly state an order when several equivalent programs would work. For example, the counter puzzle requests the sample list before counter initialization, although Python permits those two independent assignments in either order. The task checks following that specification, not whether the other order is invalid Python.

Early block pools use only needed blocks so learners can focus on ordering and keeping branch blocks together. Three later tasks add a meaningful unused block: reading the wrong button, mislabeling the 3001 sentinel, or resetting the counter on every repeat. Their prompts explicitly ask learners to choose four of five blocks, and hints explain the misconception. Deliberately bogus APIs and arbitrary syntax traps are avoided. The independent task is where learners can express other valid designs.

## Progression and evidence matrix

| Lesson | New or retrieved idea | Worked evidence | Guided check | Independent transfer evidence |
| --- | --- | --- | --- | --- |
| 1. Say hello, robot | Calls, parentheses, quoted arguments, sequential and blocking behavior | Trace heart, sound, clear, final Ready message | Clear, welcome text, sound, tick | Quiet square-to-team-name routine; explain final screen |
| 2. Light up your code | Named arguments; separate light and screen outputs | Explain front/green/30 and a Ready message | Working and Finished stages in specified order | Rear blue waiting state plus a separate finishing routine |
| 3. Meet your Buggy | Input, decision, output; model awareness | Trace a sense-decide-act plan | Identify input, read it, decide, display | A button helper with a different input rule and output |
| 4. Ready, set, connect | Model-specific setup and repeatable procedure | Trace trainer Android ID workflow | Model/space, ID, app choice, creative workspace | Handover for another model, naming what must be confirmed |
| 5. Your first moves | Distance versus speed; orientation and finite movement | Two segments and clockwise turn | 10 cm, counterclockwise turn, 30 cm, message | Different segment lengths, drawn endpoint, explicit speeds |
| 6. Buttons & decisions | Assignment, Boolean, if/else, indentation | True/False picture branches with a shared final sound | Button B, heart/cross, shared sound | Quiet Button A square/triangle program and both traces |
| 7. Sense the distance | Units, elif, sentinel, strict boundary | 150, 200, and 3001 select different cases | Missing data first, then below 100 | A 300 mm rule with 250/300/3001 cases |
| 8. Read between the lines | List snapshot, zero-based index, quoted sensor ID | Read seven values and inspect index 3 | Direct sensor 2 check and final message | Index 5, square/circle, two seven-item test lists |
| 9. See through robot eyes | None versus text; camera lifetime | None and color paths both reach camera_off | On, one read, None/word branches, off | None/red/other decision with a shared camera ending |
| 10. Count your discoveries | For loop, nested condition, initialization, accumulation | Counter trace 1,1,1,2,3 over authored data | Below-100 count with boundary and sentinel | Invent five readings with exactly two below-300 matches |
| 11. Design your own mission | Decomposition and evidence-based testing | Define, design, check, compare plan | Requested project workflow | Two stations, separate signals, movement and signal checks |
| 12. Care, reflect, repeat | Output cleanup and reproducible handover | Separate motor, light, screen, message calls | Specified handover ending | New ending plus honest evidence and one next test |

## What can be assessed

- Prediction and reflection responses provide writing to discuss; merely saving text is not proof of understanding.
- Worked traces make a misconception visible during conversation. Ask a learner to explain a skipped branch, a changed orientation, or a counter update.
- The block-order check provides narrow evidence that the learner assembled the requested sequence, potentially with hints. It is not code-execution evidence.
- The existing three-option quiz checks a related concept. Quiz correctness alone does not establish that a physical activity or independent challenge was completed.
- Independent criteria are a self-review or teacher-review guide. The app does not automatically grade open code or plans.
- Hardware evidence requires actual teacher-supervised observations recorded separately from predictions. No such trials were conducted in authoring this curriculum.

Recap wording names what a mission combines instead of asserting that the learner completed every optional activity. Completion state must not be labeled as hardware mastery.

## Teacher scaffolding

For a first encounter, read the story aloud and ask learners to point to a function name, argument, and expected output. Use paper arrows for movement and a finger or token to trace a list. Let pairs alternate reader and tracer roles.

Before revealing hints, ask what information the next line needs. The first hint directs attention, the second exposes a structural relationship, and the third gives a concrete route through the task. A learner who uses the final hint can still explain the assembled program and try the changed requirement.

For branches, trace contrasting cases before adding more code. For distance, include an exact threshold and 3001. For camera results, include None. For loops, keep a small table with current reading and counter; do not rely only on the final answer. If zero-based indexing is new, label all seven positions before choosing one.

Without a robot, all predictions, worked traces, ordering tasks, and independent plans remain usable. With hardware, confirm the model and configured environment, use a clear space, start with stationary sensing, and distinguish one-time readings from ongoing behavior. Keep physical testing and classroom storage teacher-guided.

Faster learners should attempt the stretch by changing a meaningful requirement, not by adding more unrelated commands. Learners needing support can explain or dictate a plan before typing Python.

## Source and method provenance

The supplied `Buggy_Ultra_Python_API_Manual_Fixed.pdf` is the authority for robot functions, arguments, bounds, and returns. `Train The Trainer - AlphaPi Buggy.pdf` supplies classroom context, setup, progression, map guidance, and care. Per-lesson source page ranges were expanded when new examples use additional documented functions. Page references are 1-based PDF pages.

Stories, sample readings, trace predictions, ordering puzzles, criteria, and transfer tasks are original teaching adaptations. General Python explanations such as indexing and for-loop behavior are instructional additions, not quotations attributed to a robot manual.

Read-only inspection of `D:\LuauGame - Copy\src\lessons.ts`, `src\types.ts`, and the previously inspected lesson UI informed the method: concrete mission, focused concept, progressive hints, explainable checks, recap, and a changed-goal adaptation. Its executable Luau environment and independent-mastery claims were not copied into this robotics reader. Reference files were not modified; no credentials were read.

The sources describe different robot models. Trainer AlphaPi has five line sensors and a dot-matrix display; Ultra has seven line readings and a larger screen. Trainer setup is labeled as such. Ultra examples use explicit speeds, stay within unambiguous argument bounds, and avoid the manual's conflicting `turn_around` modes. No unsupported imports or timing functions were invented.

The course preserves key limits: 3001 means out of range, None means no camera detection, stored readings are snapshots, single checks are not continuous protection, and counts of readings are not counts of distinct objects. Onboard and external camera interfaces are distinguished. Physical behavior is never inferred from matching a block sequence.

## Data and compatibility

All twelve IDs, current coding-first order, units, durations, four-step positions, and quiz answer indices remain stable. Step titles and examples intentionally changed to support the new pedagogy, so UI tests should locate the current phase and content rather than old teaching copy. Written responses use the application's v2 storage so revised prompts start with fresh response boxes; original v1 responses remain available in read-only Earlier saved response disclosures. Guided-practice storage uses its separate v1 key. A prior response is not silently presented as an answer to a changed prompt.

Each lesson adds `mission { story, goal, connection }`. Steps use `phase`. Worked steps carry `language`, `code`, and `walkthrough { title, language, lines: [{ code, explanation, result }] }`; joined line code exactly matches the full example. Guided steps carry `practice { title, prompt, language, blocks, solution, hints, success, retry, explanation }`. Create steps carry `language` and `challenge { title, prompt, starter, criteria, stretch }`, with the existing reflection response for writing. Python starters are scaffolds, not complete solutions; plan starters are explicitly labeled.

## Authoring validation

Validation checks all twelve structures, four phases, at least three worked lines, three progressive hints, three independent criteria, unique block IDs and texts, and solutions of three to six blocks from pools of no more than seven. Full Python worked examples and assembled Python solutions are parsed with `ast.parse`; they are not executed against robot APIs. Nine lessons use Python worked examples and puzzles; three use explicit plans.

Source-grounding review verifies documented function names and conservative arguments. Trace review checks the authored sample inputs against selected branches, loop counts, screen replacement, and immediate output effects. Application rendering and interaction checks belong to the separate UI QA suite.
