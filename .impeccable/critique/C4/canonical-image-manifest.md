# C4 canonical image manifest

Candidate branch `claude/c4-ck-module1`, source baseline `f0c38667`. These files are candidate kit crops, not authenticated LessonPage shell screenshots. The manifest identifies one stored image per applicable design-gate view; none is a gate PASS until Relief opens each selected image and its approved target, records issue-first score, and checks code.

## L4/L5 candidate matrix

| Lesson | Locale | Plan viewport | Selected image | Opened by builder | Status |
|---|---|---:|---|---|---|
| L4 | EN | 1920×1080 | `shots/c4cd/ck-l4-en-1920x1080.png` | No | kit crop; not scored |
| L4 | EN | 1440×900 | `shots/c4cd/ck-l4-en-1440x900-warm-final.png` | Yes | kit crop; not scored |
| L4 | EN | 1366×768 | `shots/c4cd/ck-l4-en-1366x768.png` | No | kit crop; not scored |
| L4 | EN | 768×1024 | `shots/c4cd/ck-l4-en-768x1024.png` | No | kit crop; not scored |
| L4 | EN | 375×812 | `shots/c4cd/ck-l4-en-375x812-warm-final.png` | No | kit crop; not scored |
| L4 | TH | 1920×1080 | `shots/c4cd/ck-l4-th-1920x1080.png` | No | kit crop; not scored |
| L4 | TH | 1440×900 | `shots/c4cd/ck-l4-th-1440x900.png` | No | kit crop; not scored |
| L4 | TH | 1366×768 | `shots/c4cd/ck-l4-th-1366x768.png` | No | kit crop; not scored |
| L4 | TH | 768×1024 | `shots/c4cd/ck-l4-th-768x1024.png` | No | kit crop; not scored |
| L4 | TH | 375×812 | `shots/c4cd/ck-l4-th-375x812-warm-final.png` | No | kit crop; not scored |
| L5 | EN | 1920×1080 | `shots/c4cd/ck-l5-en-1920x1080.png` | No | kit crop; not scored |
| L5 | EN | 1440×900 | `shots/c4cd/ck-l5-en-1440x900-warm-final.png` | No | kit crop; not scored |
| L5 | EN | 1366×768 | `shots/c4cd/ck-l5-en-1366x768.png` | No | kit crop; not scored |
| L5 | EN | 768×1024 | `shots/c4cd/ck-l5-en-768x1024.png` | No | kit crop; not scored |
| L5 | EN | 375×812 | `shots/c4cd/ck-l5-en-375x812.png` | No | kit crop; not scored |
| L5 | TH | 1920×1080 | `shots/c4cd/ck-l5-th-1920x1080.png` | No | kit crop; not scored |
| L5 | TH | 1440×900 | `shots/c4cd/ck-l5-th-1440x900.png` | No | kit crop; not scored |
| L5 | TH | 1366×768 | `shots/c4cd/ck-l5-th-1366x768.png` | No | kit crop; not scored |
| L5 | TH | 768×1024 | `shots/c4cd/ck-l5-th-768x1024.png` | No | kit crop; not scored |
| L5 | TH | 375×812 | `shots/c4cd/ck-l5-th-375x812-warm-final.png` | No | kit crop; not scored |

This selection is made from stored candidate images only, not fresh captures. Target screenshots and whole authenticated shell are separate requirements; no screenshot here substitutes for either.

## L1–L3 representative interaction images

| Lesson / state | Locale × viewport | Selected image | Opened by builder | Status |
|---|---|---|---|---|
| L1 initial | EN × 1440×900 | `shots/c4-l1-l3/c4l1-en-1440-initial-final.png` | Yes | no-save player crop |
| L1 lantern contact | EN × 1440×900 | `shots/c4-l1-l3/c4l1-en-1440-stage6-on-lantern-before-light.png` | No | no-save player crop |
| L1 lantern lit | EN × 1440×900 | `shots/c4-l1-l3/c4l1-en-1440-stage6-lantern-success.png` | No | no-save player crop |
| L1 finale | TH × 390×844 | `shots/c4-l1-l3/c4l1-th-390-stage12-finale-win.png` | Yes | no-save player crop |
| L2 plant success | EN × 1440×900 | `shots/c4-l1-l3/c4a-en-1440-success-final.png` | No | no-save player crop |
| L2 wrong recovery | TH × 390×844 | `shots/c4-l1-l3/c4a-th-390-wrong-final.png` | No | no-save player crop |
| L3 torch success | TH × 390×844 | `shots/c4-l1-l3/c4b-th-390-success-final.png` | No | no-save player crop |
| L3 wrong recovery | EN × 1440×900 | `shots/c4-l1-l3/c4b-en-1440-wrong-final.png` | No | no-save player crop |

The machine-readable route summaries are `shots/c4-l1-l3/l1-final-report.json` (4 viewport/language rows, 12 actual stages per row) and `shots/c4-l1-l3/final-report.json` (8 L2/L3 lesson × locale × viewport rows). Summaries are not personal visual inspection.

## Personal open count and remaining image work

- Builder personally opened 4 candidate PNGs: 3 intended L1 images and 1 L4 EN 1440 warm crop. Other images, including every L2/L3 image and all but that L4 crop, remain unopened by the builder.
- `shots/c4cd/`: 102 PNGs, 44 initial-view report rows plus 12 action rows. This manifest selects 20 required L4/L5 viewport×locale initial views; 19 of these selected images remain unopened by the builder. The report rows/captures do not replace image inspection.
- `shots/c4-l1-l3/`: 177 PNGs overall, including earlier exploratory/retry frames. 52 PNGs have `c4l1-` filenames, of which 12 are obsolete earlier-retry captures and 40 belong to the latest runner (10 per view row). Only 3 intended L1 views were personally opened. L2/L3 remain unopened by builder.
- Relief must open each selected final image and its approved target itself, then assign per-view score and issue-first differences. The five L4/L5 picture renders in the handoff are crops and cannot establish whole-shell visual compliance. No gate PASS is claimed.
