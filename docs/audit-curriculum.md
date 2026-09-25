# Curriculum source audit

Status: source and pedagogy review passes after corrections. Browser QA is owned by the QA agent and must be reported separately; this document does not claim a live hardware test.

## Intent and simpler alternative

The revision turns twelve short lessons into a coherent, age 8-12 coding curriculum: predict, inspect a complete worked example, assemble a requested sequence, and create a different solution. More paragraphs alone would not provide practice or transfer. One reusable block-order checker is a proportionate scaffold; a browser Python or robot simulator would add an unvalidated execution model beyond this local prototype.

## Verified content

- Read all twelve missions, worked traces, accepted block sequences, independent challenges, quizzes and recaps in src/data/lessons.json. Concepts progress from output calls and order to hardware inputs, motion, conditions, sensor sentinels, lists, loops and project evidence. The initial screen-only tasks precede hardware setup deliberately; physical trials still require teacher setup.
- Each mission has four phases, a complete worked program or explicitly labeled plan, three graduated practice hints, and a different creation task with three observable criteria. Early ordering exercises use all blocks; button, distance and counter practices introduce meaningful bug distractors. Their prompts explicitly require four of five blocks and state the required order, so the checker does not claim to recognize all equivalent programs.
- Python control-flow audit parsed and executed the nine worked programs and nine accepted practice programs with recording API stubs across 40 scenarios. Checked both button and line branches; distances 50, 99, 100, 150, 199, 200, 3000 and 3001; camera None, red and blue; counter totals 3 and 2; output and motion call order. These are authored-code checks with mocked inputs, not evidence of physical robot behavior. Accepted programs were unchanged by the final distractor pass.
- Cross-checked API calls against tmp/pdfs/Buggy_Ultra_Python_API_Manual_Fixed.txt: valid display/sound names, explicit movement speeds, centimeter distances, clockwise positive turns, seven line sensors, string sensor IDs, 50-3000 mm plus 3001 sentinel, camera None and supported colors, and separate motor/light/screen controls. Trainer-derived model/setup/map/care material remains distinguished from Ultra APIs.
- All lesson IDs, order and quizzes are preserved against HEAD. Source document names remain intact; page ranges now also cite display APIs used by expanded examples. Quizzes retain valid answer indices. Quiz completion remains a knowledge check, not proof of a practical challenge or hardware success.
- Final corrections verified: camera alternate trace consistently uses blue; distance trace excludes the 3001 sentinel from valid readings; handover starter uses valid Python comments; every recap describes the mission without claiming optional activities were performed.

## Verified interaction and persistence

- src/GuidedPractice.jsx sanitizes malformed saved arrays, duplicate/unknown block IDs, counters and checked state. Any edit invalidates previous feedback; definition changes invalidate saved checks. A viewed solution stays distinguished from an independent arrangement. Save failures are visible.
- src/App.jsx keys LessonPlayer by lesson ID and preview/learner mode. src/LessonPlayer.jsx keys practice and trace components by their definitions. This fixes same-lesson SPA preview drafts leaking into learner writes and stale component state after content changes.
- Current written responses use momoiro.responses.v2. Earlier momoiro.responses.v1 responses remain untouched in a labeled, read-only archive on nonquiz steps, including steps without a current activity. Preview hides the archive and writes neither response version. Notes and progress keep their existing stores.
- Code blocks are described by their actual contents for assistive technology; worked lines have a group role and pressed state. Ordering uses ordinary add, move and remove buttons, with focus returned to the removed block in the bank. Lesson-step changes focus the heading. Browser keyboard/accessibility verification remains the QA agent's responsibility.
- Worked traces explicitly describe expected results; practice checks only sequence; creation criteria require learner/teacher comparison. Plan labels and copy feedback do not tell users to execute prose as Python.

## Limits and verdict

This is a locally saved learning prototype. It does not execute Python, observe hardware, automatically grade free-form creations, or establish mastery from a quiz star. The supplied PDFs ground hardware facts; the new stories, programs and teaching sequence are authored adaptations. Human classroom review remains useful for pacing and vocabulary across the broad 8-12 age range.

Verdict: source review passes; ship when the separately owned final browser regression suite passes. No unresolved source-audit blocker.

Final integration note: browser QA separately passed 74/74 tests in 53.8 seconds; see [curriculum QA](qa-curriculum.md). The production build passed. This adds browser evidence without changing the source-audit or hardware limits above.
