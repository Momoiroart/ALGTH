# Lesson revision for ages 8-12

## What changed

All 12 lessons now use shorter explanations, concrete examples, and a predict/try/reflect rhythm. Technical terms are explained where needed: Boolean means a yes-or-no value, luminance means brightness, and threshold means a chosen cut-off. Paragraph breaks separate an idea from its example or hardware context.

Every step has a purposeful hint. Each lesson includes an on-screen prediction that can be answered without a robot, plus a try or reflection activity. Paper tracing and planning exercises remain available without hardware. Instructions for physical tests explicitly involve a teacher and the appropriate robot.

Quiz wording is simpler and includes a hint. Each lesson has a recap that names what was practiced, states the main idea, and proposes one small next experiment. These recaps describe the learning activity, not verified hardware performance.

## Reference patterns

Read-only inspection of `D:\LuauGame - Copy\src\App.tsx`, `src\types.ts`, and lesson data informed these patterns: mission targets, predict-first prompts, disclosed hints, concrete feedback, recap, and changing one thing for a follow-up challenge. The reference's executable Luau checks and mastery claims were not transferred to this robotics reader.

Optional activity answers are comparison explanations, not automatic grading. Open-ended reflections intentionally have no single answer. The application may save written responses locally, but writing a response does not verify a robot action. Quizzes remain the automatically checked work.

## Additive data fields

- `steps[].hint`: a short clue, suitable for disclosure on request.
- `steps[].activity`: `type` (`predict`, `try`, or `reflect`), `prompt`, and optional `answer` for comparing the learner's thinking.
- `quiz.hint`: a clue that supports reasoning without selecting an option for the learner.
- `recap`: `did`, `bigIdea`, and `tryNext` strings.

All existing IDs, lesson titles, units, durations, four-step counts, step titles, source objects, quiz answer indices, and Python code snippets are preserved. The first quiz's option labels are also preserved for the existing UI checks.

## Source and accuracy safeguards

The two original PDFs remain the content authorities. Model differences between trainer AlphaPi and Ultra remain visible. The lessons retain the seven-sensor Ultra numbering, quoted sensor identifiers, 3001 out-of-range behavior, camera None behavior, and onboard-versus-external camera distinction. They preserve one-time-check limits and the difference between counting readings and counting distinct objects.

The immediate `light_off()` example now explicitly says that it turns the lights off immediately; it does not promise a visible timed glow. The movement example likewise explains that immediate start/stop calls are not a timed route. No imports, timing functions, or hardware APIs were invented. Existing ambiguous API defaults are avoided by retaining explicit speeds.

## Validation

The revision script compares the original and revised data for all preserved fields and code, validates every quiz answer index, confirms one prediction and one try/reflection per lesson, checks all new fields, and parses every Python snippet with `ast.parse`. This is syntax and content-structure validation, not execution against physical hardware.

Validation result: 12 lessons, 48 step hints, 12 quiz hints, 12 recaps, and 45 activities. All preservation and Python syntax checks passed. UI behavior and rendering are validated separately by the application QA suite.
