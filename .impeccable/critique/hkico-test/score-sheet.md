# HKICO full test (Set 6/7 shape): Claude self-score after D1-D5

**Synthetic, not live.** Every picture comes from Claude's capture-only harness (`capture/harness/`), which renders the
real `PyStepsPlayer`, `LessonTopBar` and `RestrictedTestPlayer` with 20 invented questions in the restricted
payload's shape. No login, backend, save or exam text. Relief's re-gate on 5176 is the live check.

- Fixes: Relief REVIEW 18 Nov 11:27 (D1-D5) and OWNER APPROVAL 11:33 (fix first, then push; hide the source label).
- Mock (pass mark): `docs/plan/pictures/mock/t1-lesson.png` (desktop/tablet) and `docs/plan/pictures/mock/t1-lesson-phone.png` (phone).
- Live (synthetic): `.impeccable/critique/hkico-test/capture/shots/<view>.png`; numbers in `capture/shots/measure.json`.
- Scorer: Claude. I opened both pictures for every row myself (18 Nov, 12:10-12:35).

## Measured on every view (capture.mjs)

| View | scrollW = vw | Stepper over bar items | Step nodes | Prompt in view (px) | Dock h / share | Thai line font, line height |
|---|---|---|---|---|---|---|
| 1920x1080 TH / EN | 1920 = 1920 | 0 / 0 | 6 + "..." + 20 | 151 of 151 | 108 / 107 px, 10% | Nunito stack (Thai glyphs fall to Sarabun), 30.6 px = 1.7 |
| 1440x900 TH / EN | 1440 = 1440 | 0 / 0 | 6 | 179 of 179 | 108 / 107 px, 12% | same |
| 1366x768 TH / EN | 1366 = 1366 | 0 / 0 | 6 | 179 of 179 (was 0 of 258) | 108 / 107 px, 14% | same |
| 768x1024 TH / EN | 768 = 768 | 0 / 0 | 4 | 0 of 151 above the fold (task zone sits under the picture, mock phone order) | 100 / 99 px, 10% | same |
| 375x812 TH / EN | 375 = 375 | 0 / 0 | 0 (count "1 of 20") | 0 of 265 above the fold (same order) | 62 / 91 px, 8% / 11% | same |
| 390x844 TH / EN | 390 = 390 | 0 / 0 | 0 (count) | 0 of 265 above the fold | 62 / 62 px, 7% | same |
| Closed card 1440x900, 375x812 TH / EN | yes (all 4) | n/a | n/a | card present, Back button 48 px high, no "Saved" | n/a | n/a |

Small targets: the 5 items under 44 px on every view are the native 13x13 radio dots inside the choice labels; each
label is the target (about 58 px tall in the 1920 TH picture; read off the picture, not measured by the script).

## Score sheet (one row per view; what is wrong first, then the score)

| # | View | Mock picture | Live picture (synthetic) | What is wrong | Score |
|---|---|---|---|---|---|
| 1 | 1920x1080 TH | t1-lesson.png | shots/1920x1080-th.png | Choices start just above "More below" (only choice A shows whole); the mock shows two choices in view. Stage zone ends at about 610 px with empty space under it. | 91 |
| 2 | 1920x1080 EN | t1-lesson.png | shots/1920x1080-en.png | Same as row 1, and the long EN held note takes 2 lines, so choice A is cut by the fade. | 90 |
| 3 | 1440x900 TH | t1-lesson.png | shots/1440x900-th.png | Question and Thai line fully in view; HAVE / DONE-WHEN / CHECK / LEARN and the choices are below "More below" (scroll in the task zone). | 90 |
| 4 | 1440x900 EN | t1-lesson.png | shots/1440x900-en.png | Same as row 3. | 90 |
| 5 | 1366x768 TH | t1-lesson.png | shots/1366x768-th.png | Question + Thai line fully in view (was not shown at all); the four task labels and choices need a scroll. | 90 |
| 6 | 1366x768 EN | t1-lesson.png | shots/1366x768-en.png | Same as row 5. | 90 |
| 7 | 768x1024 TH | t1-lesson-phone.png | shots/768x1024-th.png | Stacked like the phone mock: picture first, question under it, so the question is below the fold on first view. Stepper shows 1, 2, 3 ... 20 with no overlap. | 90 |
| 8 | 768x1024 EN | t1-lesson-phone.png | shots/768x1024-en.png | Same as row 7. | 90 |
| 9 | 375x812 TH | t1-lesson-phone.png | shots/375x812-th.png | Dock note wraps to 2 lines and the second line starts with "·". Question below the picture (mock order). | 90 |
| 10 | 375x812 EN | t1-lesson-phone.png | shots/375x812-en.png | Dock note stacks above a full-width Next (91 px, 11%); 390 EN keeps it beside Next, so the two phone widths differ. | 90 |
| 11 | 390x844 TH | t1-lesson-phone.png | shots/390x844-th.png | Same order as the mock; dock note 2 lines beside Next (was a 6-8 line column). | 91 |
| 12 | 390x844 EN | t1-lesson-phone.png | shots/390x844-en.png | Dock note 2 lines beside Next. | 91 |
| 13 | Closed 1440x900 TH | t1-lesson.png (card on paper) | shots/1440x900-th-closed.png | Card sits high with a large empty page under it; no "Saved", Back to class present. | 92 |
| 14 | Closed 1440x900 EN | same | shots/1440x900-en-closed.png | Same as row 13. | 92 |
| 15 | Closed 375x812 TH | t1-lesson-phone.png | shots/375x812-th-closed.png | Thai body line breaks inside "บทเรียน" (browser word break). | 90 |
| 16 | Closed 375x812 EN | same | shots/375x812-en-closed.png | Nothing material. | 93 |

No row is under 90. Code checks: typecheck 0 errors; focused vitest all pass; build and the chunk check pass (see HANDOFF).

## Still open (honest)
- Synthetic only: real Set 6/7 pictures, real option pictures and real prompt lengths are not checked here; Relief's 5176 re-gate is the live check.
- Tablet and phone show the picture before the question (the approved phone mock order); Relief's D4 named desktop only.
- Thai glyph font is Sarabun by fallback; the computed first family on the Thai line is Nunito (the shared stack).
