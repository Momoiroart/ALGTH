# BeBetter deep study: student side (docs only, no build)

- Date: 9 November 2026. Author: Relief research helper, working in the `relief-sleep1109` worktree. Not committed.
- Authority: TEAM_CHAT 23:31 (commit 2123801d), "OWNER APPROVAL: BeBetter ideas go into the after-tonight phase (student all 10, teacher top 5), researched in depth with REA + Replica". The Owner's words: student side "3 and use full rea and replica on it".
- Not included: no build tonight. Tonight's HKICO order does not change. Building any slice below needs the Owner's go on this plan.
- Builds on Claude's first study, `docs/proposals/2026-11-09-bebetter-study-student.md` (M1 to M10 are defined there). This doc goes deeper on how each one works and what our own version would be.

## 1. Sources and method

### 1.1 What was visited (public pages only)

| Page | What I looked at | Login wall? |
|---|---|---|
| https://bebetter.education/ (home) | hero demo (M1), answer states inside the demo (M5), highlighted heading words (M10), the pause and skip controls, the first-load notice | no |
| https://bebetter.education/about-diagnostic | "start here first" framing and honesty notes (M9), highlighter timing (M10) | no |
| https://bebetter.education/practice | loader and reward CSS read in memory (M2, M8); the page itself builds in the browser | partly (screens need an account) |
| https://bebetter.education/quiz | redirects to /login; I stopped there | yes |

- Not done: login, sign-up, trial, forms, paid steps, typing into any field.
- Nothing of theirs was saved to disk: no scripts, bundles, CSS, images or fonts. Screenshots went to a temp folder outside the repo, for my own eyes only, and are not in this doc.
- For the screens behind the login wall (M3, M4, M6, M7, M8, M9 in full) I used the review pack (`BetterBeREviewPack`: slides, `DESIGN.md`, `README.txt`). The pack was made in one signed-in desktop session at 1400 px. Where a section relies on the pack, it says so. No names, schools, prices or account details from the pack appear here.

### 1.2 Tools

- **REA MCP.** `capture_web_screenshot`, `inspect_web_page` (accessibility tree and DOM), `inspect_web_event_listeners` (on the hero figure: no direct listeners, so React's delegated events), and the REA browser connect tools on a headless Edge on 127.0.0.1. `capture_browser_scenario` failed twice to launch its own browser, so I started headless Edge myself and attached REA to it.
- **A small CDP helper** (temp folder) to sample the page every few hundred ms: which step is current, which scene is on, `getAnimations()` names and timings, and emulated `prefers-reduced-motion: reduce`.
- **Replica recon method** (scope, sources, screen inventory, flows, components, cannot-clone list, size). Its usual output files were not written; the recon lives in this section and in section 2.
- **UI/UX Pro Max** rules for our versions: `reduced-motion`, `auto-rotation-controls`, `color-not-only`, `contextual-live-badge-updates`, `loading-states`, `multi-step-progress`, `confirmation-dialogs`, `primary-action`, `opacity-threshold`, `interruptible`, `no-blocking-animation`, `exit-faster-than-enter`, `touch-target-size`, `form-autosave`.

### 1.3 Widths and modes checked

- Desktop 1440 x 900 and phone 390 x 844 (home page). No horizontal scroll at 390 (page width stayed 390).
- Reduced motion on and off (emulated).
- Tab visible and hidden. In headless mode the tab first reported "hidden" and the demo did not move. It only started after the page was brought to the front. This confirms the demo pauses when the tab is hidden.

### 1.4 Recon in short (Replica steps)

- **Scope.** Student-facing motion, flow and feedback only. Not their content, mascot, 3D world, pricing or accounts.
- **Screen inventory.** S01 home hero demo; S02 first-load notice; S03 science section with pause and skip; S04 diagnostic explainer; S05 loader (practice); S06 quiz question, S07 review grid, S08 confirm, S09 round trophy, S10 results (S06 to S10 from the pack only).
- **Flows.** F01 visitor watches the demo, then takes over (S01). F02 child takes the quiz: question, skip, review grid, confirm, round trophy, next round, results (S06 to S10, pack).
- **Components.** Step chip with progress underline; pause/restart/play-again button; "try it yourself" button; answer row with letter tile and three states; saved chip; round stepper with trophy end; tally line; numbered review tile (filled, dashed, outlined); confirm dialog; trophy card; topic row with four squares.
- **Stack seen.** Next.js, React, CSS Modules. No animation library: CSS keyframes plus IntersectionObserver and requestAnimationFrame. About 205 reduced-motion blocks and 263 keyframes on /practice.
- **Cannot clone (and will not).** Their content, questions, mascot, art, wording, fonts, colours, brand, 3D scenes and data.
- **Size for us.** S to M per idea; the whole set is about two weeks of builder time across Claude and GPT.

### 1.5 Their motion values (for comparison, not to copy)

They use one structural ease (`cubic-bezier(.2,0,0,1)`), a soft ease (`.2,.8,.2,1`), a spring with overshoot (`.34,1.4,.5,1`) and three durations: 0.12 s, 0.2 s, 0.32 s. Ours already work the same way: `--fb-quick 180ms`, `--fb-step 220ms`, `--fb-pop 320ms`, `--fb-ease cubic-bezier(.16,1,.3,1)`, `--fb-spring cubic-bezier(.3,1.4,.5,1)` in `platform/courses/posn/src/components/reaction.css`. Their motion is gated by `prefers-reduced-motion: no-preference`; ours is gated the same way, plus our calm mode and Lite mode. **Every new motion below uses our `--fb-*` values and our gate.** No new motion values are needed.

## 2. The ten ideas

Shared rules for all ten:

- Motion only under `@media (prefers-reduced-motion: no-preference)` and `html:not([data-motion=calm]):not([data-lite])`, like `reaction.css`.
- Colour is never the only cue: always an icon, a shape or a word too.
- Body text 16 px or more; 4.5:1 contrast; touch targets 44 px.
- EN and TH wording follows the lesson-wording rule: plain, kind, local. The TH lines below are drafts for Claude to check with the lesson copy owner.
- Nothing that tells a step's answer.

### M1. Watch, then take over

**(a) What it does.** The learner first watches the steps in order, then does them. It is a worked example that hands over to practice. The step chips say where the tour is, so nobody feels lost.

**(b) How it works on their page.**
- A `figure` holds a fake app window, four step buttons (`aria-label` "step N ...", `aria-current="step"` on the current one, `data-done` on finished ones), a pause button, a restart button and a "try it yourself" button. A caption under it says a sample is playing and you can take over.
- Timeline (replayed live at 1440): step 1 about 0 to 2.9 s, step 2 about 2.9 to 10.3 s (two scenes), step 3 about 10.3 to 16.2 s (answer states shown), step 4 from about 16.2 s. It ends at about 20.7 s and **does not loop**. Pause then turns into "play the sample again".
- Each scene is 3 to 6 s. Scenes swap by a cross-fade: opacity 0.25 s and a 10 px rise over 0.45 s, both with the soft ease, switched by a `data-scene-on` attribute. A fake pointer fades in over 0.4 s. Each chip has a thin underline that fills while its step plays.
- It plays only while mostly on screen (at 390 px wide the figure starts 570 px down and stayed on step 1 until scrolled to). It pauses when the tab is hidden.
- With reduced motion it does not autoplay: it shows step 1 and a "play sample" button, and no animation runs.

**(c) Our version.**
- Where: island first lesson, and the first Predict step of a new idea. New file `platform/courses/posn/src/components/WatchFirst.tsx` with `watch-first.css`. It reuses our replay engine and the line runner already used in `platform/courses/posn/src/PyStepsPlayer.tsx` (scene, SceneBeat) and `pysteps/HkicoStage.tsx`. A lesson opts in by a `watch` block in its data (no change to other lessons).
- Look: a small framed "logbook page" in our desert and sea palette, not an app window. Three chips: read the code, watch the boxes, see the output. The printed line arrives in our output panel the way it already does.
- Wording:
  - Caption EN: "This is a short example playing. You can pause it or try it yourself at any time." TH: "นี่คือตัวอย่างสั้น ๆ ที่กำลังเล่นอยู่ หยุดดูหรือลองทำเองได้ทุกเมื่อ"
  - Chips EN: "1 Read the code", "2 Watch the boxes", "3 See the output". TH: "1 อ่านโค้ด", "2 ดูกล่องเปลี่ยน", "3 ดูผลลัพธ์"
  - Buttons EN: "Pause", "Play", "Play again", "Try it yourself". TH: "หยุด", "เล่น", "เล่นอีกครั้ง", "ลองทำเอง"
- States:
  - Empty: a lesson without a `watch` block shows nothing (no empty frame).
  - Loading: the first frame shows still while Python or the trace loads; the Play button waits with the loader line from M2.
  - Error: if the trace cannot be built, show the first frame and "This example could not play. You can still try it yourself." / "ตัวอย่างนี้เล่นไม่ได้ แต่ยังลองทำเองได้"
  - Done: stops on the last frame; Pause becomes "Play again". No loop.
- Reduced motion, calm and Lite: no autoplay. First frame plus a Play button. When played, frames change with no fade (cut), at the same pace.
- Accessibility: chips are buttons with `aria-current="step"`; a polite live line says "Step 2 of 3: watch the boxes". It stops at once on any focus inside it (except its own Play and Pause button), any key other than on that button, or a pointer down (`auto-rotation-controls`, `interruptible`). Plays only while at least 40 % visible and the tab is visible. "Try it yourself" moves focus to the first control of the real step.

**(d) Effort and risks.** M to L. Risks: it could show an answer the next step tests (the example must use a different program from the step); extra weight on phones (lazy-load only when near the screen); a tour that runs too long (keep under 20 s).

**(e) Do not copy.** Their app-window frame, pointer art, scenes, wording, four-step route, and the dark button style.

### M2. A loader that teaches while you wait

**(a) What it does.** The wait is real (first Python start), so a short tip is actually read. Motion says "working"; the tip removes a worry.

**(b) How it works on their page.** Read from the /practice CSS in memory; not seen live.
- The wrapper starts at opacity 0 and fades in over 0.45 s after a **0.2 s delay**, so a fast load never flashes it:

  ```css
  ._4Cn-9G_wrap{opacity:0;animation:_4Cn-9G_show .45s .2s var(--lab-ease) forwards}
  ```
  (from a CSS chunk loaded by https://bebetter.education/practice, read in memory, not saved)
- A mascot flies a loop on a CSS `offset-path` (3.6 s, linear, infinite) and flaps every 0.32 s. Without `offset-path` support it bobs instead (2.4 s).
- Dots pulse in opacity 0.2 to 1 over 1.2 s. The bar is an **indeterminate** 2.6 s fill-and-fade loop, not real progress. Tips rotate every 3.2 s: fade in rising 6 px, hold, fade out rising 6 px more.
- Reduced motion: everything still; only the first tip shows.

**(c) Our version.**
- Where: replaces the plain loading lines. `platform/courses/posn/src/pysteps/copy.ts:49` (`loading`, EN) and `:150` (TH); the Suspense fallbacks in `platform/courses/posn/src/PyStepsPlayer.tsx` around lines 928 (`islandCopy[locale].loading`) and 950 (`t.loadingTask`); `pycode/CodeTask.tsx` lines 475, 635 and 647 keep their button text but can show the same tip line under the button. New file `platform/courses/posn/src/components/WaitTip.tsx` with `wait-tip.css`.
- Look: the lighthouse beam turns slowly over a small island line drawing (our art, SVG, rotate only). A thin sand bar that is plainly "busy", not a fake percent.
- Wording:
  - Status EN: "Getting Python ready… (only the first time)". TH: "กำลังเตรียม Python… (ครั้งแรกเท่านั้น)"
  - Tips EN (one at a time): "Your work saves by itself. You can stop and come back later." / "Press Run as often as you like. Trying is how we learn." / "Stuck? \"Show me how\" is always there." TH: "งานของเราบันทึกเองอัตโนมัติ หยุดแล้วกลับมาทำต่อได้" / "กด รัน กี่ครั้งก็ได้ ลองทำคือการเรียนรู้" / "ติดอยู่ใช่ไหม กด \"ดูเฉลยพร้อมวิธีคิด\" ได้เสมอ"
  - The button names in the tips must match our real labels in `copy.ts` (`runCode` "Run" / "รัน", `showMe` "Show me how" / "ดูเฉลยพร้อมวิธีคิด"). Do not call "Show me how" free: it gives only half the practice points.
- States:
  - Loading: hidden for the first 200 ms, then fades in (`--fb-step`). Tip changes every 4 s (slower than theirs, for young readers). It shows each tip once, then stays on the last one (no endless loop), and it holds still while the pointer or focus is on it.
  - Slow: after 15 s, add "Still working. A slow connection can take up to a minute." / "ยังทำงานอยู่ ถ้าเน็ตช้าอาจใช้เวลาถึงหนึ่งนาที"
  - Error: keep our existing error text, plus a "Try again" button that reloads only the runner.
  - Done: fades out in about 120 ms (exit faster than enter) and the step appears.
- Reduced motion, calm and Lite: beam still, bar still and labelled "busy", first tip only.
- Accessibility: one `role="status"` with the status line only. Tips are `aria-hidden` while rotating so the screen reader is not spammed; the first tip is part of the status text. The beam is decorative (`aria-hidden`).

**(d) Effort and risks.** S. Risks: a tip that hints at an answer (tips are about the app only); a loader that flashes on fast machines (the 200 ms delay fixes it).

**(e) Do not copy.** Their mascot, flight path, three dots, tip wording, "did you know" tag.

### M3. Saved time chip

**(a) What it does.** The child and parent can see that work is safe, so leaving and coming back feels safe.

**(b) How it works on their page.** Behind the login wall; from the pack only. A small chip with a tick and "saved" plus the time sits at the top of each quiz screen and updates after each answer. Colour plus tick plus word.

**(c) Our version.**
- Where: `platform/courses/posn/src/pysteps/draft.ts` already stamps `savedAt` in `serializeDraft` (never shown). The chip reads it and sits next to the task count `py-tasknav-count` in `PyStepsPlayer.tsx` (around lines 1021 to 1034), replacing the plain `t.saving` line at line 1017. New file `platform/courses/posn/src/components/SavedChip.tsx`; strings in `pysteps/copy.ts`.
- Look: small sand chip, dark ink, Check icon from lucide-react.
- Wording: EN "Saved 21:04" / "Saving…" / "Not saved yet. We will try again." TH "บันทึกแล้ว 21:04" / "กำลังบันทึก…" / "ยังบันทึกไม่ได้ จะลองอีกครั้ง". Time in the child's locale, 24-hour, tabular figures.
- States:
  - Empty: before the first save, no chip.
  - Loading: "Saving…" only if a save takes longer than 400 ms (no flicker).
  - Error: reuse the existing `saveError` (`role="alert"`, line 1018); the chip shows the not-saved text with a different icon, not only a different colour.
  - Done: tick plus time.
- Reduced motion: the tick swaps with no pop. With motion: the tick pops once over `--fb-pop` with `--fb-spring`.
- Accessibility: announce politely only on the first save and after an error clears ("Your work is saved"), not after every answer, to avoid noise (`contextual-live-badge-updates`). The chip is text, not a button.

**(d) Effort and risks.** S. Risk: a shown time that is not the server's save time (show it only after the save resolves).

**(e) Do not copy.** Their green chip style and wording.

### M4. Stepper with a goal at the end, plus a tally

**(a) What it does.** The child sees how far they are and what they walk toward. State shows by shape and fill, not only colour.

**(b) How it works on their page.** From the pack only: round nodes on a track, done ones filled with a tick, the current one highlighted, later ones outlined, a trophy at the end; under it, a line with answered and skipped counts. On the home demo, step chips use `aria-current="step"` and `data-done`.

**(c) Our version.**
- Where: `platform/courses/posn/src/components/LessonMap.tsx` (`<nav className="py-map">`, `<ol>` of chips, `py-map-line`). Add one last `<li>` that is the island goal (Beacon lit, ship launched), and one tally line. Data from `MapItem` (`done`, `count`) needs no new fields; the island goal name comes from the lesson's existing story data. Strings in `pysteps/copy.ts`. Styles in `platform/courses/posn/src/lesson-rework.css`.
- Wording: tally EN "3 of 6 steps solved". TH "ทำได้แล้ว 3 จาก 6 ขั้น". Goal EN "Goal: light the Beacon". TH "เป้าหมาย: จุดไฟประภาคาร". When all done: EN "All steps solved. The Beacon is lit!" TH "ทำครบทุกขั้นแล้ว ประภาคารสว่างแล้ว!"
- States:
  - Empty: 0 solved shows "6 steps to go" / "เหลืออีก 6 ขั้น", never "0 of 6".
  - Loading: the stepper renders from the draft at once; no skeleton needed.
  - Error: if the draft cannot be read, the map shows from the lesson data with nothing done (current behaviour).
  - Done: the goal node fills and its icon turns lit.
- Reduced motion: the goal node changes with no glow. With motion: one glow of `--fb-pop` when the last step is solved, then rest.
- Accessibility: the goal `<li>` is not a link (nothing to open) and carries text, not only an icon. The tally sits inside `py-map-line` as plain text; the existing `py-live` region already announces solved steps, so the tally is not a second live region.
- Same layout for Python and Blockly steppers (the Owner's 28 October ask for step parity).

**(d) Effort and risks.** S. Risk: the stepper gets too wide on phones with a goal node (the goal folds to an icon plus short text below 480 px).

**(e) Do not copy.** Their trophy, track style, "skipped" count (we have no skip inside lessons).

### M5. Answer feedback: dim the others, soft wrong colour

**(a) What it does.** After a verdict the eye stays on the result; a wrong answer reads as "look again", not "you failed".

**(b) How it works on their page.** Seen live in the home demo, step 3.
- Each choice carries `data-state`: `right`, `wrong` or `dim`.
- Right: a 0.5 s pop with the spring curve, scale 1 to 1.025 and back.
- Wrong: a 0.45 s shake, ease-in-out, -5, 4, -2 px.
- Dim: opacity 0.45.
- Transitions: background and shadow 0.2 s, transform 0.35 s spring, opacity 0.3 s. Press: scale 0.98.
- All of it sits under the no-preference media query.

**(c) Our version.**
- Where: `platform/courses/posn/src/components/PredictCard.tsx` and the pick-step choices in `PyStepsPlayer.tsx`. Add a `data-state` of `chosen` or `other` on the choice buttons after the first hand-in. Styles in `platform/courses/posn/src/components/reaction.css` (our existing tiers).
- Look: other choices go to opacity 0.55 (above the 0.2 floor, still readable at 4.5:1 for the label text; check in the gate). Wrong uses a soft sand-rose "look again" tint with an icon, never bright red. Keep our gentle tilt, not a shake.
- Wording: none new; the verdict lines exist.
- States: before the hand-in, no dim. After it, chosen stays full, others dim. On "Practise again", all reset.
- Reduced motion, calm and Lite: dim is applied at once (no fade); no tilt.
- Accessibility: dimmed choices stay readable and keep `aria-pressed`; locked ones are `disabled` as now. The meaning is in the verdict text, not in the dim.

**(d) Effort and risks.** S. Risk: dim text falling under contrast (gate measures it).

**(e) Do not copy.** The shake, their letter tiles, their colours.

### M6. Skip for now and the review grid

**(a) What it does.** Lowers fear ("you may not know yet") and shows the whole set before the last step.

**(b) How it works on their page.** From the pack only: a quiet skip button (and a key) on each question; before sending, a grid of numbered tiles in rounds of eight. Answered tiles filled, skipped tiles dashed, blank tiles outlined. Tapping a number jumps there.

**(c) Our version.**
- Where: **not inside lessons.** Our Next waits for a right Check, and skipping would break that teaching. Only for a later module review or practice test, which does not exist yet. A grid could live in a new `platform/apps/web/src/features/student/ReviewGrid.tsx`, fed by the same per-step results as M9.
- Wording: EN "Solved", "Opened", "Not started yet"; "Go to step 4". TH "ทำได้แล้ว", "เปิดดูแล้ว", "ยังไม่ได้เริ่ม"; "ไปขั้นที่ 4"
- States: empty (no steps opened) shows the grid all outlined with "Start with step 1" / "เริ่มที่ขั้นที่ 1". Loading: tiles render from cached results. Error: a line plus a retry button. Done: all filled, with one bright "Finish" button.
- Reduced motion: no stagger. With motion: tiles appear 30 ms apart once.
- Accessibility: a list of links, each with a full name ("Step 4, not started yet"). Fill, dash and outline as the legend, not colour.

**(d) Effort and risks.** M, and it needs the review or practice test first. Risk: it invites skipping in lessons if reused there (it must not be).

**(e) Do not copy.** Rounds of eight, the skip key, their tile look.

### M7. A calm confirm

**(a) What it does.** A fast tap cannot lose work, and the words explain what happens.

**(b) How it works on their page.** From the pack only: a small dialog in plain words; the safe action ("go back and check") is the bright button; "send" is the plain one.

**(c) Our version.**
- Where: only the "Practise again" buttons (`practiseAgain`, which calls `props.onRetry`, in `platform/courses/posn/src/PyStepsPlayer.tsx` around lines 1053 to 1057). Note: `py-round` (line 884) is the "see the previous round" toggle, not this button; leave it alone. Today Practise again moves the finished round aside into `prev` (`platform/courses/posn/src/pysteps/draft.ts`, one previous round kept). A confirm is needed **only if** a second new round would drop an older `prev`. Otherwise no dialog (no needless friction). Use the native `<dialog>` element.
- Wording: EN title "Start a new round?"; body "Your last round stays saved. An older round will be removed."; buttons "Keep this round" (bright) and "Start a new round" (plain). TH "เริ่มรอบใหม่ไหม?"; "รอบล่าสุดยังเก็บไว้ รอบที่เก่ากว่านั้นจะถูกลบ"; "ทำรอบนี้ต่อ" และ "เริ่มรอบใหม่"
- States: open, closed. Error: if saving the new round fails, keep the old round and show the existing save error.
- Reduced motion: appears with no scale. With motion: fade and 4 px rise, `--fb-step` in, about 120 ms out.
- Accessibility: focus starts on the safe button; Esc closes and keeps the round; focus returns to the round button.

**(d) Effort and risks.** S. Risk: adding a dialog where nothing is lost (check `draft.ts` behaviour first; Relief will gate with a real draft).

**(e) Do not copy.** Their dialog style and wording.

### M8. Round complete: one moment, one next step

**(a) What it does.** A short, clear moment of success, then a choice: go on, or stop here.

**(b) How it works on their page.** From the pack and the reward CSS (read in memory): a dark card, a trophy that drops in with a bounce (0.7 s spring), the round nodes with this one lit, two counts, and two buttons (bright "go on", plain "take a break"). A reward panel pops in over 0.32 s with the spring from 16 px below at scale 0.85. Items enter 50 ms apart.

**(c) Our version.**
- Where: the module-complete moment. `platform/apps/web/src/features/student/courseMapModel.ts` already has `moduleFinish(lessons, finishedId)`, which returns the module, the lesson total and stars when every lesson in the module is done. Show a module-complete card inside `platform/apps/web/src/features/student/LessonCelebration.tsx` (`LessonFinished`), reusing `NextStep` / `finishNext` for the one bright button. Strings in `platform/apps/web/src/i18n/student.en.ts` and `student.th.ts`.
- Look: the island's lessons as small nodes along a shoreline, this module lit; one bright "Next lesson" and one plain "Stop here for today". The `PartyPopper` icon of the level-up line stays small and away from the buttons.
- Wording: EN "Module done! You finished all {n} lessons." / "Next lesson" / "Stop here for today". TH "จบบทนี้แล้ว! ทำครบทั้ง {n} บทเรียน" / "บทเรียนถัดไป" / "พอแค่นี้ก่อนวันนี้". When there is no next lesson: reuse the existing waiting and course-done lines.
- States: loading (`finishNext` kind `pending`): the action row keeps its place and stays empty, as today, with the M2 status line under it. Unknown: today the row holds only the My world link; add "Back to my lessons" so the child is never stuck. Done: as above.
- Reduced motion: card appears with no motion; the XP bar already shows its final value at once (`student.css:89` and `meMotion.css:32` turn its 600 ms fill off). Keep that for the module card. With motion: one entrance under 400 ms (`--fb-pop`, `--fb-spring`), then rest.
- Accessibility: focus moves to the card heading; one primary button (`primary-action`); "Stop here" is a link back to the map.

**(d) Effort and risks.** S to M. Risk: two celebrations stacking (lesson done plus module done); the module card replaces the lesson card, it does not add a second.

**(e) Do not copy.** Trophy art, dark card, "take a break" wording.

### M9. Results that say "start here first"

**(a) What it does.** Tells the child where to go next instead of grading them, and is honest about what the marks mean.

**(b) How it works on their page.** /about-diagnostic (public) frames results as "know where you are strong, then choose what to practise", and says to read results with care (not a real exam score; topics with too few answers are marked as not enough data, not zero). The full results screen (topic rows with four small squares each and an arrow to practise) is from the pack only.

**(c) Our version.**
- Where: a module summary on the island map: `platform/apps/web/src/features/student/chart/IslandChart.tsx` and `ModuleIslandScene.tsx`, with data from `platform/apps/web/src/features/student/chart/companionProgress.ts` (`getCompanionProgress`) and `courseMapModel.ts`. New file `platform/apps/web/src/features/student/chart/ModuleSummary.tsx`.
- Look: one small mark per step of each lesson: solved first try (filled circle), solved after help (filled circle with a small ring), still open (outline), not started (dashed). One "Go here next" arrow on the first lesson with open steps.
- Wording: EN "Start here next", "Solved first try", "Solved with help", "Still open", "Not started yet". TH "เริ่มตรงนี้ต่อ", "ทำได้ตั้งแต่ครั้งแรก", "ทำได้เมื่อมีตัวช่วย", "ยังทำไม่เสร็จ", "ยังไม่ได้เริ่ม". Never "0", never "failed".
- States: empty (nothing started) shows "Start with lesson 1" / "เริ่มที่บทเรียนที่ 1". Loading: marks render from cached progress; no skeleton bars. Error: "We could not load your progress. Your work is still saved." / "โหลดความคืบหน้าไม่ได้ แต่งานยังบันทึกอยู่" plus retry. Done: all filled, "Module done".
- Reduced motion: no entrance. With motion: marks appear 30 ms apart once.
- Accessibility: each lesson row is a list item with a text summary ("Lesson 2: 3 solved, 1 still open"); marks are `aria-hidden` because the text says it all. Shape, not only colour.

**(d) Effort and risks.** M. Needs an Owner decision (new view). Risk: "solved with help" can feel like a lower grade (keep the wording neutral; the gate reads it in both languages).

**(e) Do not copy.** Their topic list, grade sorting, four-square rows, labels.

### M10. One highlighted word per heading

**(a) What it does.** Points the eye at the one key goal word.

**(b) How it works on their page.** Seen live on the home page and /about-diagnostic: an `em` with `data-state` going idle, then armed (only if it starts below the fold), then in. "In" is a 1.05 s clip-path wipe with a strong ease-out, the block tilted -1.6 degrees. A small wiggle plays on hover, only for fine pointers.

**(c) Our version.**
- Where: the mission line in the lesson header (`PyStepsPlayer.tsx` around line 881, the story line). Lesson data marks the key word with a simple marker; no new component, a `<mark>` plus CSS in `platform/courses/posn/src/lesson-rework.css`.
- Look: a sand-coloured underline swash in our palette, not their block.
- Wording: example EN "Help the robot **light** the Beacon." TH "ช่วยหุ่นยนต์**จุดไฟ**ประภาคาร"
- States: no mark in the data shows plain text.
- Reduced motion, calm and Lite: the swash is drawn at once. With motion: one wipe of about 600 ms on first view only (no hover wiggle).
- Accessibility: `<mark>` stays readable at 4.5:1; meaning is in the words.

**(d) Effort and risks.** S. Low teaching value. Risk: too many marks (one per mission line at most).

**(e) Do not copy.** The yellow block, the tilt, the hover wiggle.

## 3. Build order for the after-tonight phase

Rules: one slice at a time per builder; each slice is file-disjoint from the other builder's slice. Claude owns student files (`platform/courses/posn/`, `platform/apps/web/src/features/student/`). GPT owns teacher files (school and operations features, per GPT's teacher study). Builders run unit tests, typecheck and build only; Relief gates live (Playwright, review deck, design gate vs approved mock, EN and TH, PC, tablet, phone, reduced motion on and off).

Paths in the table are short: `components/`, `pysteps/`, `pycode/`, `PyStepsPlayer.tsx` and `lesson-rework.css` sit under `platform/courses/posn/src/`; `LessonCelebration.tsx`, `courseMapModel.ts` and `chart/` sit under `platform/apps/web/src/features/student/`.

| Slice | Owner | Ideas | Files | Done when (Relief checks live) |
|---|---|---|---|---|
| S1 | Claude | M3 + M4 | `components/SavedChip.tsx` (new), `components/LessonMap.tsx`, `pysteps/copy.ts`, `lesson-rework.css`, `PyStepsPlayer.tsx` (tasknav area only) | After one answer, "Saved HH:MM" / "บันทึกแล้ว HH:MM" shows with a tick; reload keeps it. Stepper ends in the island goal; tally reads "N of M steps solved" and "M steps to go" at 0. Same in Python and Blockly. No horizontal scroll at 390. |
| S2 | Claude | M2 | `components/WaitTip.tsx` (new), `wait-tip.css` (new), `pysteps/copy.ts`, `PyStepsPlayer.tsx` (Suspense fallbacks only), `pycode/CodeTask.tsx` (tip line under the Run and Check buttons only) | On a cold first Python start, nothing shows for 200 ms, then the beam, busy bar and one tip in EN and TH. With reduced motion everything is still and only the first tip shows. With throttled network the slow line appears after 15 s. |
| S3 | Claude | M5 + M8 | `components/PredictCard.tsx`, `components/reaction.css`, `LessonCelebration.tsx`, `student.css`, `platform/apps/web/src/i18n/student.en.ts` and `student.th.ts`, `courseMapModel.ts` (read-only use of `moduleFinish`) | After a Predict hand-in, other choices dim and stay at 4.5:1. Finishing the last lesson of a module shows one module card (not two), one bright "Next lesson", one plain "Stop here for today". Under reduced motion the card and XP bar show their final state at once (as the lesson card already does). |
| S4 | Claude | M1 | `components/WatchFirst.tsx` (new), `watch-first.css` (new), one pilot lesson's data | On the pilot lesson, the example plays only when visible, stops on any key or tap, never loops, and under reduced motion shows the first frame and Play. "Try it yourself" puts focus on the real step. The example's program differs from the step's. |
| S5 | Claude | M9 (if Owner says yes) | `chart/ModuleSummary.tsx` (new), `chart/IslandChart.tsx`, `chart/ModuleIslandScene.tsx` | Island map shows one mark per step by shape; a module with nothing started says "Not started yet", never 0; "Start here next" points to the first open lesson; screen reader reads one sentence per lesson. |
| S6 | Claude | M10, then M7 only if needed | `lesson-rework.css`, lesson data, `PyStepsPlayer.tsx` (Practise again buttons only) | One mark per mission line, drawn at once under reduced motion. Confirm appears only when an older round would be removed; focus starts on "Keep this round"; Esc keeps it. |
| M6 | none yet | M6 | waits for a module review or practice test | Not scheduled. |
| T1 to T5 | GPT | teacher top 5 | teacher, school and operations features only; never `courses/posn` or `features/student` | Done-when lines come from GPT's teacher study; Relief gates them the same way. |

Parallel pairs that are file-disjoint: S1 with T1, S2 with T2, S3 with T3, and so on. S1 and S2 both touch `pysteps/copy.ts` and `PyStepsPlayer.tsx`, so they run one after the other, never together.

## 4. Open questions for the Owner

1. **Order.** Start with S1 (saved chip and goal-ended stepper), then S2 (loader), then S3 (dim and module card)? Recommended: yes. They are small, use data we already have, and add no new grading.
2. **Watch, then take over (M1).** On the first lesson of every island, or a pilot on one island first? Recommended: one pilot island first, then decide from the gate.
3. **Module summary on the island map (M9).** Build it? Recommended: yes, with shape marks and "Start here next", and no scores shown to the child.
4. **Review grid (M6).** Recommended: not now. It needs a module review or practice test that does not exist yet, and it must never go inside lessons.

## 5. Checks on this doc

- Docs only. This doc made no code, test, server, database or git change. (Other modified and untracked files in this worktree come from separate Relief gate work, not from this study.)
- Every file path above was checked to exist in this worktree on 9 November 2026; files marked "new" do not exist yet. Nothing in this doc is built.
- No real names, schools, prices or account details.
- One snippet quoted (one line), with its URL.
- Their text, art, colours, fonts and layouts are not used; only mechanisms are described.
