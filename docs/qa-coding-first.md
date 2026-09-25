# Coding-first QA - 25 September 2026

## Result

`npx playwright test --workers=4`: **52 passed (44.1 seconds)** in Chromium. No open findings in the audited scope.

## Verified

- A fresh classroom hero and the first learning-path entry open Say hello, robot (`hello-robot`). The first teaching step shows `display("heart")`, a prediction activity, and an explicit explanation that connecting a robot is unnecessary to begin.
- Completing its sequential steps and quiz unlocks Light up your code. Wrong answers remain retryable. Later connection setup and the second lesson remain locked when their prerequisite has not been completed.
- Existing completed Meet your Buggy records remain accessible, including legacy records without a started flag. Started Ready, set, connect records resume at the saved step.
- Seeded legacy progress, notes, and written responses remain byte-equivalent in meaning after browsing the reordered curriculum. Newly promoted lessons are not automatically completed.
- Existing all-12-lesson mobile/code/quiz checks, teacher-preview isolation, persistence, four-theme axe checks, keyboard checks, PDF resource checks, and admin workflows remain green.
- Visually inspected the new first teaching screen at desktop and 375px mobile: explanation, code, prediction field, hints, and progression controls remain legible without clipping. Screenshots are generated at test-results/lesson-activity-desktop.png and lesson-activity-mobile.png.

## Scope and limits

Tests were updated for the new first lesson without removing prior behavior coverage, and two regression tests were added for fresh entry and legacy state. This audit covers browser learning flow, not physical robot execution, educational effectiveness, or a full accessibility certification. Root separately reports the pre-change ZIP/Git bundle backup and successful production build; this QA agent did not verify backup restoration.
