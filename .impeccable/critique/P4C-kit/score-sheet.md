# P4·C kit pieces — builder self-score (Claude, 20 Nov 2026 ~20:45)

Pieces: P4-k StatusBand · P4-l SectionCard · P4-m PupilRow · P4-n DetailRow · P4-o CourseCard (`platform/packages/ui/src/classPage.tsx/.css`), shown on the kit page (`apps/web/kit.html?lang=en|th`, dev server 5197).
Target ("mock"): GPT's approved target pictures `.impeccable/critique/P4C-target/out-en|out-th/P4C class page *.png` and `P4C wizard step 1 *.png` (from gpt/t1-seed-course-1120 @ f0a4a327).
Live pictures: `.impeccable/critique/P4C-kit/capture/shots/kit-<piece>-<size>-<lang>-k3.png`; sheets `capture/sheets/sheet-<size>-<lang>-k3.png` (1440 sheets opened at k2; the only change k2 -> k3 is a `max-width: 599px` rule, so 1440/768 are identical).
Measured per run (capture/kit.mjs, facts JSON beside the shots): targets >= 44 px, no sideways scroll, no text under 14 px, no text spilling its box, WCAG contrast per text run, no console errors, CourseCard "Set up" button inside its card. All 6 runs: 0 bad, 0 errors.
Kit sizes as for earlier kit handoffs (1440 / 768 / 390, TH + EN). The full viewport list (2K, TV, admin laptops, 110%) applies when GPT's class page uses the pieces (G1).

Round 1 found and fixed (opened by me):
1. Section card title was 18 px (target ~22 px): new token `--type-section` clamp(20-22 px).
2. Pupil name was 16 px (target ~18 px): now `--type-h3`.
3. The missing-parent "Link a parent" button looked like every other outline button (target: soft-filled, ringed): now 2 px primary edge + soft fill.
4. Phone: status band 2×2 broke "Class details" / "รายละเอียดคลาส" into 3 lines and the TH Next button mid-word: phones now one part per row, slimmer padding. Kit copy updated (EN + TH).

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|
| P4·C kit | 1440×900 | EN | P4C-target/out-en/P4C class page EN.png + P4C wizard step 1 EN.png | capture/sheets/sheet-1440x900-en-k2.png | Kit page shows each piece alone in its frame, so the band is wider than in the page (expected). Band step text a touch smaller than the target. Course card shown with 2 courses, target 4 (demo data only). | 93 |
| P4·C kit | 1440×900 | TH | P4C-target/out-th/P4C class page TH.png + P4C wizard step 1 TH.png | capture/sheets/sheet-1440x900-th-k2.png | Same as EN. Thai lines whole, no clipped vowels/tone marks seen. | 92 |
| P4·C kit | 768×1024 | EN | as above (target is 1440 only; tablet judged by the plan rules) | capture/sheets/sheet-768x1024-en-k3.png | Band 2×2 + full-width Next, clean. Pupil B: "Show first password" drops under the name (fine, readable). | 92 |
| P4·C kit | 768×1024 | TH | as above | capture/sheets/sheet-768x1024-th-k3.png | Same as EN; missing-parent line wraps to 2 lines, still beside its button. | 91 |
| P4·C kit | 390×844 | EN | as above (phone judged by the plan rules) | capture/sheets/sheet-390x844-en-k3.png | Band one per row, Next full width. "Make a new pupil account" wraps to 2 lines inside its button (44+ px, readable). | 91 |
| P4·C kit | 390×844 | TH | as above | capture/sheets/sheet-390x844-th-k3.png | Band one per row, Next on one line. Section sub-line "เชื่อมผู้ปกครองแล้ว 1 คน" wraps its last word. | 90 |

Lowest view: 90. Code checks: typecheck 0, 402/402 tests (packages/ui + kit page + i18n). Full `pnpm test` not run for this kit-only change.
