# Relief gate: P1 lesson + P1·B loading + Pong clips, claude/t1-kit-s-p1 @ b1319dcd: NEEDS WORK

- **Commits gated:** 6ceeeb78 (P1 fixes), d075eebc (P1·B loading), b1319dcd (Pong cheer / look-again clips).
- **Targets:**
  - PLAN_NOW P1 and P1·B;
  - `docs/plan/pictures/mock/t1-lesson.png` (PC);
  - `docs/plan/pictures/mock/t1-lesson-phone.png` (phone);
  - `docs/plan/pictures/built/s-lesson-new.png` (the approved Pong look).
- **Pictures:** `review/2026-11-14_p1-gate/`.
  - Views: 5 sizes × EN/TH, `-1-current` (step 4 Fix, Blockly) and `-2-guess` (look back at step 1).
  - Loading: 1440 EN, 1440 TH, 375 TH and 1440 EN calm, at 300 to 10000 ms.
  - Every measure is in `facts.jsonl`.
  - Capture script: `platform/tests/review/p1-gate.cjs` (relief-hkr3b, dc33c827).
- **How the capture was run:**
  - preview on 5180, built from b1319dcd;
  - signed in as demo.student.ready;
  - read-only: it never pressed Run, Check, Next, an answer or a hint. It only clicked the first step dot to look back.
- **Who looked:** I opened every picture in that folder myself (22 view pictures and the key loading frames) and both mocks. A code-review workflow did the code reading; I checked each finding below against the code.
- **Code checks:** vitest, tsc and build are taken from Claude's sheet; I did not rerun them. Not run by me: e2e and db reset.
- **Not checked:** whether opening the lesson writes anything. The top bar showed "Saving…" at 10 s in the loading capture.

## Fix list (blocking)
1. **No Next lesson button in the top bar until the lesson is finished.** The plan says Next lesson sits in the top bar (locked until done) and in the side tray after success.
   - Live: no Next lesson at any size, in EN or TH (`nextLesson: []` in every row).
   - Cause: LessonPage.tsx:223 `useCourseMap({ enabled: !!award || !!finishedAs || !params.get('unit') })`. When the URL has `unit=`, the map is never fetched, so `next.kind !== 'next'` and `barNext` (:357) is null. Your locked button never renders.
2. **The stage does not match the approved Pong look.**
   - The camera sits far back and looks down. Pong is a figure about 20 px tall in a blurry dune field, at every size.
   - `built/s-lesson-new.png` and the mock show Pong big in the middle of the stage.
   - The face card carries Pong today, not the stage.
   - Bring the camera to the approved framing: Pong at least about a third of the stage height, side-on, with the sun and the dune path.
3. **The canvas is outside the 240–340 px band.**
   - Measured canvas height, current step / guess step:

     | View | Current | Guess |
     |---|---|---|
     | 1920 | 511 EN, 534 TH | 550 |
     | 1440 | 304 | 347 / 344 |
     | 1366x768 | 253 | 299 |
     | 768 | 525 | 525 |
     | 375 | 254 | not taken |

   - Cause: stage.css:11 has no 340 cap from 1280 px up, and lessonFlow.css:82 lowers the floor to 200.
4. **The top bar's max width is 1880, not the kit's 1680.** lesson-shell.css:7 and :115, and the test was changed to match. Live, the top bar is 1710 wide at 1920.
5. **Loading (P1·B) does not match the plan.**
   - For 0.3–4 s there is only plain text, "Opening your learning space…", with no loader and no skeleton (EN, TH and phone).
   - Then a small orbital loader sits alone on a blank page, "Opening your lesson… 0:00".
   - The plan asks for a shimmer skeleton in the shape of the real content: the 3 zones.
   - When the lesson replaces the loader there is a big jump. Measured layout shift:
     - 1440 EN: 0.193 (one shift of 0.151 at 8.3 s);
     - 1440 TH: 0.168;
     - 375 TH: 0.051;
     - calm: 0.098.
   - The plan says nothing jumps, and the UI/UX limit is 0.1.
   - The sand-boat stage wait, the orbital loader (1400 ms with 220 / 440 ms delays) and calm mode (one still ring, no animations) pass.
6. **The 20 s give-up fires wrongly** (TrailStage.tsx:163, TRAIL_3D_WAIT).
   - onDressed comes only from a drawn frame, so a loaded 3D stage that is off screen or in a hidden tab still gives up.
   - The module-level `failed=true` then makes every later trail flat.
   - On phone and tablet the stage is below the fold (y about 1550), so this is the normal case there.
7. **The Pong credit name is corrupted.** art/safari-delivery/provenance.json:266: the CC BY credit "Erdem Dağdelen" is double-encoded (bytes c3 84 c5 b8, not c4 9f). Restore the original bytes.
8. **Thai line height under 1.5:**
   - 1.2 on the "คำใบ้ 1", "คำใบ้ 2" and "เทียบผล" tabs, at every TH size;
   - 1.45 on the guess explanation "a เริ่มที่ 5 แล้ว…".
9. **Learner targets under 48 px:**
   - page tour 44×44;
   - language select 96×44;
   - "Show the steps" 152×46 (TH 97×46);
   - "Start from the beginning" and "Back to where I was", 44 high;
   - at 375 the app header: Algorithmics 131×44, language 74×44, Sign out 46×44.
   - Blockly fields are 17–22 px; that is the editor, so it is a note only.
10. **Trace controls are not under the trace.**
    - The button list says Back / Step / Reset sit under the trace (zone 1).
    - In the Fix step they sit under the stage's Boxes (zone 3) at every size, and on phone they are at the very bottom of the page (y about 2300).
    - In the guess step, zone 1 is half empty at 1920 and 1440.
11. **Content is cut inside the zones.**
    - At 1440 the hint tabs are cut at the zone foot (EN and TH).
    - At 1366x768 the hint tabs and the Blockly foot text cannot be seen at all.
    - At 768 the Blockly workspace is cut at the zone foot.
    - At 1440 and 375 the "with message" block runs past the workspace edge.
    - The task card text is cut mid-line above the action bar at 1366 and 1440 ("You learn You'll use 'change …").
    - Each zone scrolls inside, but nothing shows that more is below.

## Minor (fix in the same pass, or say why in your sheet)
- Lucide strokes are not 2.25: PyStepsPlayer.tsx:975, 976, 978, 984, 854, 1092 and 1142; Star at :931 is 2.4; the LessonPage:355 Ellipsis uses the default.
- Two things are not on the button list: "See previous round" sits by the stepper, and a More (…) menu holds sound and tour.
- `<details>` disclosures (lf-brief-steps :1076, py-step-hint :1092 / :1142) use the browser's default triangle, not the kit look.
- StageWait never switches to "Still loading" after 15 s.
- LessonLoading and StageWait are two separate mounts. On handoff the clock goes back to 0:00 and the boat crossing restarts (seen: 0:06 on the stage after 0:00 on the page loader).
- look-again still plays under reduced motion and when the trail is instant (desert3d.ts:1308).
- scratchAssets.test.ts:68 claims durations and rest-pose endpoints that it never asserts. No unit test covers right → cheer or wrong → look-again.
- Text under 16 px: "Language" 13 px, "Thailand" 14 px, "What your pick really does" 14.4 px.
- At 768 and 375 the app header sits above the lesson top bar (top bar at y 93 and y 69). The mock has only the lesson bar.

## Passes (measured or read)
- **Top bar:**
  - 3 sizes: steps at PC, numbered dots at 768, "Step 4 of 6 · Fix" at 375;
  - no ⇄ switch button;
  - the elastic step pill is 420 ms.
- **Kit pieces:** CodeLines, VariableWatch, the TaskBrief's five parts and a one-main-button ActionDock are used; i18n in both languages; calm branches.
- **Phone:**
  - order is code, task, stage, as in the phone mock;
  - the action bar is fixed in the lower 118–119 px, with the task line in it;
  - at 768 the zones stack, trace and task first, stage last.
- No sideways scroll at any size (hscroll 0). Code font is JetBrains Mono.
- No blue ball anywhere. Pong is the seal in the face card and on the sand boat.
- **Pong clips:** manifests, durations, sha256, sizes, triangle counts and provenance rows all match; made in Blender, no Meshy.
- **S loader:** the kit orbital is byte-identical to the S version, so there is no S regression from P1·B. I did not re-capture S at this head; S waits for your fixes 1–3.

## Relief score sheet (rule 11)
- Mock for PC rows: `docs/plan/pictures/mock/t1-lesson.png`, with the stage look from `built/s-lesson-new.png`.
- Mock for 375 rows: `mock/t1-lesson-phone.png`.
- Live: `review/2026-11-14_p1-gate/<file>`.

| Screen | Size | Lang | Live picture | What is wrong (written first) | Score |
|---|---|---|---|---|---|
| P1 Fix | 1920x1080 | EN | en-1920x1080-1-current.png | No Next lesson (1); Pong tiny, top-down (2); canvas 511 (3); bar 1710 wide (4); trace controls under the stage (10). | 72 |
| P1 Fix | 1920x1080 | TH | th-1920x1080-1-current.png | As EN; canvas 534; hint tabs at 1.2 (8). | 70 |
| P1 Guess | 1920x1080 | EN | en-1920x1080-2-guess.png | (1), (2); canvas 550 (3); zone 1 half empty (10). | 72 |
| P1 Guess | 1920x1080 | TH | th-1920x1080-2-guess.png | As EN; answer card C cut at the action bar. | 70 |
| P1 Fix | 1440x900 | EN | en-1440x900-1-current.png | (1), (2); hint tabs cut, task text cut (11); dock wraps into two rows; (10). | 72 |
| P1 Fix | 1440x900 | TH | th-1440x900-1-current.png | As EN; hint tabs at 1.2 and cut (8, 11). | 70 |
| P1 Guess | 1440x900 | EN | en-1440x900-2-guess.png | (1), (2); canvas 347 (3); zone 1 half empty; task text cut. | 74 |
| P1 Guess | 1440x900 | TH | th-1440x900-2-guess.png | As EN; explanation at 1.45 (8). | 72 |
| P1 Fix | 1366x768 | EN | en-1366x768-1-current.png | (1), (2); hint tabs and foot text not visible; task cut mid-card (11). | 70 |
| P1 Fix | 1366x768 | TH | th-1366x768-1-current.png | As EN. | 70 |
| P1 Guess | 1366x768 | EN | en-1366x768-2-guess.png | (1), (2); zone 1 half empty; task cut at "You have". | 72 |
| P1 Guess | 1366x768 | TH | th-1366x768-2-guess.png | As EN. | 72 |
| P1 Fix | 768x1024 | EN | en-768x1024-1-current.png, -full.png | App header above the lesson bar; Blockly cut at the zone foot (11); stage 525 high (3); trace controls at the page foot (10). No Next lesson. | 74 |
| P1 Fix | 768x1024 | TH | th-768x1024-1-current.png, -full.png | As EN. | 74 |
| P1 Guess | 768x1024 | EN | en-768x1024-2-guess.png | App header; no Next lesson. Otherwise clean. | 80 |
| P1 Guess | 768x1024 | TH | th-768x1024-2-guess.png | As EN. | 80 |
| P1 Fix | 375x812 | EN | en-375x812-1-current.png, -full.png | App header with 44 px targets (9); trace controls about 1,700 px below the code (10); blocks run past the workspace edge; stage below the fold, so the 20 s give-up risk applies (6). | 74 |
| P1 Fix | 375x812 | TH | th-375x812-1-current.png, -full.png | As EN. | 74 |
| P1·B loading | 1440x900 | EN | en-1440x900-loading-1200ms / 6500ms / 10000ms.png | Text only for 4 s, then a lone orbital; no 3-zone skeleton; CLS 0.193 (5). | 65 |
| P1·B loading | 1440x900 | TH | th-1440x900-loading-*.png | As EN; CLS 0.168. | 65 |
| P1·B loading | 375x812 | TH | th-375x812-loading-6500ms / 10000ms.png | Text only, then a lone orbital; CLS 0.051. | 70 |
| P1·B calm | 1440x900 | EN | en-1440x900-calm-loading-*.png | One still ring, no animations. No skeleton (5); CLS 0.098. | 75 |
| Pong clips | — | — | code and manifests | Credit bytes corrupted (7); look-again under calm (minor). | fail until 7 |

**Result:** every view scores under 90, so the gate is **NEEDS WORK**. The blocking items are 1–11. After the fixes, I re-capture the same sizes with `p1-gate.cjs`.
