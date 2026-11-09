# BeBetter signed-in study: student side (M1 to M10)

**Signed-in study, 9 Nov 2026, clean room, no names, no copied text**

- Captured late on 9 Nov, into the early hours of 10 Nov 2026. Read-only, in the Owner's signed-in Edge session. Written by a Relief analysis helper. Docs only: nothing is built.
- Authority: the Owner approved all ten student ideas (M1 to M10) and the top 5 on the teacher side, for after tonight (TEAM_CHAT 23:31, scope 23:47). Building any slice still needs the Owner's go on its plan.
- Builds on: Claude's first study (`c52e5f87:docs/proposals/2026-11-09-bebetter-study-student.md`, where M1 to M10 are defined) and the public-page deep study (`docs/proposals/2026-11-09-bebetter-deep-student.md`, which has the file-level build plan). This doc says what the **signed-in** product adds or changes. Where it agrees with the deep study, it points there instead of repeating it.
- Privacy and clean room: no person's name, email, photo or school appears here. Learners are "Student A" and so on. Their wording, art, colours, icons and code are not used. Only structure, flow, states, counts and motion are described, in our own words. The EN and TH lines below are our own drafts.

## 1. Is there a student view?

**Yes.** The account has two spaces, teacher and learner, on one login. Going to `/space/learner` switches the account to learner space and opens `/dashboard` (the learner's Today page). `/space/teacher` switches back, and the account was left in teacher space. No preview-as-student mode for a room was seen in the routes read (inferred that none exists; not searched for).

What limits this study:

| Limit | Effect |
|---|---|
| Free tier, learner side | `/learning-route` and `/dashboard/notebook` send you to pricing. In the practice builder, "my mistakes" shows a paid card. |
| One placement taken, 100% right, no weak spots, 0 practice answers in 30 days | Every "start first" list was **empty**. Only empty and thin-data states were seen, never a filled weak-spot list. |
| Not opened, because they could change data | `/quiz` (may start an attempt), creating a practice set, topic detail dialogs, reward or claim buttons, the tour's Skip or Start |
| No quiz screen seen signed in | M3, M5, M6 and M7 (all quiz-screen patterns) could **not** be checked again. They still rest on the Owner's review pack and the public demo. |

Marks used below: **Observed** means seen signed in on the named route. **Pack** means from the earlier review pack or the public pages only. **Inferred** means our reading, not seen.

Routes seen on the learner side: `/dashboard`, `/progress`, `/progress/diagnostic`, `/curriculum`, `/curriculum/{topicId}`, `/practice/science`, `/leaderboard`. Also `/guide/teacher` (shared, for the tour pattern) and `/teacher?tour=1` (the coach-mark tour).

Note on numbering: some capture notes reuse M-numbers for other things (for example "M3 = quests", "M5 = mode cards", "M7 = empty states"). This doc keeps the **original** M1 to M10 meanings from Claude's study. The extra patterns are in section 4.

## 2. Summary table

| Idea | Seen signed in? | What changed vs the public/pack study | Effort | Build slice |
|---|---|---|---|---|
| M1 Watch, then take over | Partly: as a coach-mark tour and a hotspot tour, not a self-playing demo | In the product, the first-visit help is a step-counted tour (Skip and Start) that **opens by itself and covers the page**. The guide's numbered hotspots synced to a list are a better fit for a menu tour. | M–L | S4 |
| M2 Teaching loader | **Observed** on every route | Confirmed live: 0.2 s delay, tips every 3.2 s. But it also hides cold page loads of **7 to 14 s**, and the practice page shows a skeleton first, then the loader. | S | S2 |
| M3 Saved time chip | Not seen | The practice hero only promises in words that answers are saved. Nothing new. | S | S1 |
| M4 Goal-ended stepper + tally | **Observed**, strongly | The goal is a loop: placement, weak spots, practise the plan, retest. Tallies appear at every level (page, column, set builder). A real bug: an active step reading "0 of 0". | S (+S for a lesson intro card) | S1 |
| M5 Answer feedback | Not seen on answers | Only the toggle feedback of mode cards was seen: pressed state, tick, a 220 ms spring. Answer states still come from the public demo. | S | S3 |
| M6 Skip + review grid | Indirect | Skip exists and is reported: the result hero has an answered and skipped chip. A filter with no counts leads to a dead end. | M (deferred) | none yet |
| M7 Calm confirm | Not seen | The empty and gated states seen next to it are useful: the reason, one fallback and a disabled CTA. One counter-example: a silent redirect to pricing. | S | S6 |
| M8 One moment, one next step | **Observed**, every day on Today | "One next step" is the **daily home pattern**, not only the end of a round: one topic, a one-line why, a time estimate, one bright button and plain alternatives. Leaderboard: effort framing and a pause-motion toggle. | S–M | S3 |
| M9 "Start here first" results | **Observed**, strongest | Buckets are named by the next action, with a soft verdict and a "why" note about the test's limits. A 4-level legend uses a glyph per level. Below a set number of answers, a topic says how many more answers are needed, never a percent. A table stands in for the chart. | M | S5 |
| M10 One marked phrase | **Observed** on five learner pages and every teacher heading | Inside the app, the mark sits on **the fact** (the number or the topic named), not on a slogan word. The draw takes about 1 s. | S | S6 |

## 3. The ten ideas

### M1. Watch, then take over

**(1) Observed.**
- `/dashboard`: on the first visit, a welcome tour opens over everything as a modal. It has 9 steps, a step counter, dot progress, a text-style Skip and a bright Start. `/teacher?tour=1` works the same way with 8 steps. Step 1 is a welcome card with no spotlight. It sits in the centre and **hides one of the live count cards** it is about to explain. The `?tour=1` flag is removed from the URL after use, so the link replays the tour.
- `/guide/teacher`: a one-minute menu-tour block. Numbered hotspot dots sit on a real app picture and stay in sync with a numbered accordion list. A phone/desktop switch changes the picture, the dot positions and the list length (8 items on desktop, 6 on phone). The hotspot buttons have no selected state for screen readers.
- No self-playing "watch the steps" demo was seen inside the signed-in app. That pattern lives only on the public home page.

**(2) Changed vs earlier study.** The earlier study only knew the public hero demo. The product itself orients people in two lighter ways: a modal coach-mark tour (what each button does) and a hotspot-plus-list tour (where things are). On the teacher side, the tour is kept separate from the setup checklist (what to do first). For us this splits M1 into two parts:
- **M1a, inside a lesson:** the "watch, then take over" worked example from the deep study. It is unchanged, still from the pack and public pages.
- **M1b, first visit to the student lobby:** a short orientation. This part is **new from the signed-in look**.

**(3) How we build it.**
- M1a: as in the deep study (`platform/courses/posn/src/components/WatchFirst.tsx` new, `watch-first.css` new, reusing the replay engine in `PyStepsPlayer.tsx` and `pysteps/HkicoStage.tsx`; one pilot lesson opts in with a `watch` block).
- M1b: a new `platform/apps/web/src/features/student/LobbyTour.tsx`, mounted from `StudentLobby.tsx`. It has 4 to 5 numbered dots on the real lobby (next lesson, my island, my week, my rewards), synced to a short list.
  - Not a modal: it sits in a side sheet on PC and a bottom sheet on phone, so it never covers the counts it explains.
  - A "Show me around" link in the lobby replays it (the same idea as `?tour=1`, removed from the URL after use).
  - Data: one "tour seen" flag. It can go in device prefs (`platform/apps/web/src/lib/devicePrefs.ts`) with no new table. If the Owner wants it across devices, it goes on the student profile, which needs an RPC.
- States:
  - Empty: a lobby section with no data yet still gets its dot, with an "appears after your first lesson" line.
  - Loading: the tour mounts only after the lobby has loaded.
  - Error: if the saved flag cannot be read, show the tour once more rather than never.
  - Done: closes and returns focus to the "Show me around" link.
- Copy (EN/TH drafts): "Show me around" / "พาดูรอบ ๆ"; "Step 2 of 4" / "ขั้นที่ 2 จาก 4"; "Skip" / "ข้าม"; "Got it" / "เข้าใจแล้ว".
- Phone, tablet, PC: bottom sheet on phone, with the dots scrolled into view one at a time. Side sheet from 768 px. Reduced motion and calm: the dots do not pulse, and the steps change with a cut.
- Accessibility: each dot is a button with `aria-pressed` for the current one (fixing their missing state). The list and the dots share one current index.

**(4) Effort and risks.** M1a is M to L (as before). M1b is S to M. Risks:
- A modal tour on every first visit annoys a returning child on a new device. The flag lives in device prefs, so Skip must be one tap.
- The tour gets out of date when the lobby changes. Anchor the dots by `data-tour` attributes, and add a unit test that every anchor exists.

### M2. A loader that teaches while you wait

**(1) Observed.**
- Every learner route first shows the same mascot loader with a polite status line.
- `/practice/science` rotates tips every 3.2 s on a 16 s cycle. It shows a skeleton of the public shell (with an account-loading line) first, then the mascot loader, so there are two waits in a row.
- Cold loads were long: about 9 to 14 s on `/progress` and about 7 s or more on `/leaderboard`.
- `/curriculum` shows a short loading pill while a selected chapter opens, and a coach hint about using the map that appears only after about 3.4 s.

**(2) Changed vs earlier study.** The 0.2 s delay and the rotating tips were read from CSS before. Now they are seen live. The new lesson is a warning: their teaching loader mostly covers **slow page loads**, so the child sees the same tips over and over on every route. A tip is read only when the wait is rare and real. The delayed hint on the map (held back about 3.4 s after load) is a second good pattern. Whether it is skipped once the user has acted was not checked (inferred).

**(3) How we build it.** As in the deep study (`platform/courses/posn/src/components/WaitTip.tsx` new, `wait-tip.css` new; the Suspense fallbacks in `PyStepsPlayer.tsx`; `pysteps/copy.ts` lines 49 and 150 for the EN and TH `loading` strings). Two signed-in changes:
- **Use it only for the first Python start** (the one real long wait). Route changes in `apps/web` keep their quick plain fallback. Never put a skeleton and then a loader in a row.
- **Delayed hint:** if the editor is ready but nothing has been pressed for about 4 s, show one line once: "Press Run to see it work" / "กด รัน เพื่อดูโปรแกรมทำงาน". Do not show it if the child has already acted.
- States:
  - Before 200 ms: nothing.
  - Loading: status line, plus one tip every 4 s with no loop.
  - Slow (after 15 s): "Still working…".
  - Error: the existing error text plus "Try again".
  - Done: fades out in about 120 ms.
- Phone, tablet, PC: same component. On phone it uses one line of tip text, clamped to 2 lines in TH.

**(4) Effort and risks.** S. Risks:
- Tips repeat if the runner is not kept warm between steps. Load once per lesson; Relief checks with a cold and a warm start.
- A tip must never hint at an answer.

### M3. Saved time chip

**(1) Observed.** Not seen. The quiz screen, where the pack showed the chip, was not opened. `/dashboard` has no saved stamp. `/practice/science` only promises, as a benefit line in its hero, that answers are kept.

**(2) Changed vs earlier study.** Nothing new. M3 stays **pack-only**. (The capture notes' "M3 = daily quests" is a different idea; see section 4.)

**(3) How we build it.** Unchanged from the deep study:
- Files: `platform/courses/posn/src/components/SavedChip.tsx` (new). It reads `savedAt`, which `pysteps/draft.ts:77` already stamps and the child never sees. It sits by the task count in `PyStepsPlayer.tsx`. Strings go in `pysteps/copy.ts`.
- States: none before the first save; "Saving…" only after 400 ms; an error state with a different icon (not only a different colour); tick plus time when done.
- Copy (EN/TH drafts): "Saved 21:04" / "บันทึกแล้ว 21:04".
- Phone, tablet, PC: at 390 px the chip shrinks to the icon plus the time.

**(4) Effort and risks.** S. Risk: `savedAt` is the local draft time, not a server save time. Say "saved on this device" if the cloud copy has not confirmed yet (inferred; check how `draft.ts` syncs before building).

### M4. Stepper with a goal at the end, plus a tally

**(1) Observed.**
- `/dashboard`: a 4-step path card: placement (done, with score and when), weak spots (done, with how many to practise first), practise the plan (active, "x of y topics"), retest (later).
  - Done steps carry their result, the active step's dot glows on a loop, and later steps are plain. A line draws between the steps.
  - **Bug seen:** with no weak spots, the active step reads "0 of 0 topics".
- `/progress`: every grade column header shows its confident topics as x of y, and a 30-day ring shows "1/30".
- `/practice/science`: three numbered steps (mode, then topic, then how many) feed a **live summary bar** that always shows what you will get (grade, count, topic, about 1 minute per item) before you press create.
- `/curriculum/{topicId}`, student tab: the side panel reads as a path: what you need first (prerequisite), what you will learn (numbered), a branch plan that says any order is fine, what you can do after, then one CTA.

**(2) Changed vs earlier study.**
- The pack only showed a round stepper with a trophy at the end. Signed in, the goal is a **loop with a retest**.
- Tallies show at three levels: page, column and set builder.
- The "before / learn / after / start" panel matches our lesson-wording rule (do, have, done-when, check, learn) closely. That suggests a lesson intro card as a small add-on.
- The "0 of 0" bug tells us we need an explicit "plan is clear" state.

**(3) How we build it.**
- **Stepper and tally** (as in the deep study):
  - `platform/courses/posn/src/components/LessonMap.tsx` gets a goal `<li>` at the end and a tally inside `py-map-line` (line 38).
  - Strings go in `pysteps/copy.ts` and styles in `lesson-rework.css`.
  - Data: `MapItem` done and count already exist.
- **New: a "nothing left" state.** When every step is solved, the goal node says so and points to the next lesson. It never shows "0 of 0".
- **New (optional): a lesson intro card**, in the lesson header of `PyStepsPlayer.tsx`. It has four short lines (You need / You'll learn / Done when / Start), built from fields the lesson-wording rule already asks each lesson to have. Shown once per lesson, then folded.
- Copy (EN/TH drafts):

| Purpose | EN | TH |
|---|---|---|
| Tally | "3 of 6 steps solved" | "ทำได้แล้ว 3 จาก 6 ขั้น" |
| Nothing solved yet | "6 steps to go" | "เหลืออีก 6 ขั้น" |
| All solved | "All steps solved. On to the next lesson!" | "ทำครบทุกขั้นแล้ว ไปบทต่อไปกันเลย!" |
| Intro card labels | "You need", "You'll learn", "Done when" | "ต้องรู้ก่อน", "จะได้เรียน", "เสร็จเมื่อ" |

- States: empty ("N to go"), loading (render from the draft, no skeleton), error (the map from lesson data with nothing done), done (the goal is lit).
- Phone, tablet, PC: below 480 px the goal folds to an icon plus a short label under the track, and the intro card turns into a disclosure. Python and Blockly get the same layout (the Owner's step-parity ask, 28 Oct).

**(4) Effort and risks.** S for the stepper and tally, plus S for the intro card. Risks:
- The intro card repeats the mission line. It must replace text, not add to it.
- The glow on the active node loops in their product. Ours glows once on change, then rests.

### M5. Answer feedback

**(1) Observed.** No answer screen was opened signed in. The nearest pattern is the mode cards on `/practice/science`: `aria-pressed` toggles that, when chosen, get a tick badge, a 220 ms spring, a 350 ms overshoot on the icon and a 200 ms colour change.

**(2) Changed vs earlier study.** Nothing new on answers. The answer states still come from the public demo (right pops, wrong shakes, others dim to 45%). The toggle detail confirms one thing: selection uses a tick plus fill, not colour alone.

**(3) How we build it.** Unchanged from the deep study:
- `platform/courses/posn/src/components/PredictCard.tsx` and `reaction.css`.
- After the hand-in, the chosen card stays at full strength and the others dim to about 0.55. Wrong answers get a soft "look again" tint with an icon. Keep our tilt, not a shake.
- No new copy.
- Reduced motion, calm and Lite: the dim applies at once.
- Phone, tablet, PC: identical. Check the contrast of dimmed text on the phone light theme.

**(4) Effort and risks.** S. Risk: dimmed text falling under 4.5:1 (the gate measures it).

### M6. Skip for now and the review grid

**(1) Observed (indirect).**
- `/progress/diagnostic`: the result hero has an answered and skipped chip, so skipping exists and is reported back plainly.
- `/practice/science`: the hero lists flagging unsure items as one of its benefits.
- The 4-way filter on the result page (all, start first, going well, done well) has **no counts on its labels**. With no weak topics, picking "start first" leads to one muted line with no next action.
- The review grid itself was not seen (it is on the quiz).

**(2) Changed vs earlier study.** Skip and flag are first-class in their practice, and the result reports them back. The new rule we take from it: **any filter or grid tab carries its count, and a zero tab is marked or disabled.** M6 stays deferred for lessons (our Next waits for a right Check).

**(3) How we build it.** Deferred until a module review or practice test exists. When it does:
- A grid in `platform/apps/web/src/features/student/ReviewGrid.tsx` (new). Tile states are solved, opened and not started, shown by fill, dash and outline.
- Filter chips with counts ("Not started (3)" / "ยังไม่ได้เริ่ม (3)"); a zero chip is disabled with a short reason.
- The nearest thing we have today is `TrapDeck.tsx` on the student home. It could get the same counted-chip rule. Small, but only on the Owner's go.

**(4) Effort and risks.** M, and it needs a review or test mode first. Risk: skipping creeps into lessons. It must not.

### M7. A calm confirm

**(1) Observed.** No send or confirm dialog was reached. Nearby states that were seen on `/practice/science`:
- In multi-topic mode with nothing picked, the page says no questions match, offers one fallback (switch to a random set) and keeps create and print **disabled**.
- The my-mistakes mode first shows a short membership-check line, then a paid card that says **what stays free** and has one primary button and one quiet way back.
- Counter-example: `/learning-route` sends the user to pricing with **no explanation**.

**(2) Changed vs earlier study.** The confirm dialog is still pack-only. The signed-in look adds a sister rule for the moment just before an action: **a disabled action always shows why, and offers one way forward.** We have no paid gates for children, so only the disabled-with-reason half applies to us.

**(3) How we build it.**
- The confirm on "Practise again" stays as in the deep study. It is used only when an older round would be dropped (`PyStepsPlayer.tsx` Practise-again buttons; `pysteps/draft.ts` keeps one `prev`).
- Add the disabled-with-reason pattern wherever a lesson button waits. Example: Next waits for a right Check, so Next shows a short line, "Check your answer first" / "ตรวจคำตอบก่อนนะ", instead of a silent disabled state.
- Error: if the new round fails to save, keep the old one and show the existing save error.
- Phone, tablet, PC: a native `<dialog>`, full width minus a 16 px gutter on phone.

**(4) Effort and risks.** S. Risk: a dialog where nothing is lost. Check the `draft.ts` behaviour first.

### M8. One moment, one next step

**(1) Observed.**
- `/dashboard` hero:
  - an h1 that names **one** topic for today, a one-line why, and a card with the topic, a time estimate (about 8 minutes) and one large bright start button;
  - alternatives (pick another topic, and others) as plain text links;
  - level with an EXP bar and a chip that flags an unclaimed reward;
  - a streak, and a 7-day week strip with today ringed.
- `/leaderboard`:
  - it ranks effort, not talent, and caps daily points;
  - "me against the one ahead and the one behind" lanes;
  - awards for the most consistent, the biggest climber and the newcomer, not only the top;
  - a visible **pause-motion** toggle that switches the podium to a still version.
- The round-complete trophy card was not seen (it is on the quiz).

**(2) Changed vs earlier study.** "One moment, one next step" is not only an end-of-round card. It is the **Today page's main job, every day**: one named next thing, why, how long, one button. The time estimate is new. The leaderboard shows fair framing, but it also shows other children's real display names (and at least one real photo) to a large league. We do **not** take the public league (see section 5).

**(3) How we build it.**
- **Module-complete card** as in the deep study:
  - `platform/apps/web/src/features/student/LessonCelebration.tsx`, using `moduleFinish` (`courseMapModel.ts:151`) and the existing next-step logic;
  - one bright "Next lesson" and one plain "Stop here for today";
  - strings in `platform/apps/web/src/i18n/student.en.ts` and `student.th.ts`.
- **New: the lobby "next" card says why and how long.** `StudentLobby.tsx` already picks `nextLesson(map.lessons)`. Add:
  - a one-line why, from lesson data;
  - a time estimate, from the lesson's step count × a set minutes-per-step figure. Mark it as approximate ("about 10 min").
- **New: a pause-motion toggle on celebration screens** (`LessonCelebration.tsx`) that sets our calm mode for the session. It works in addition to `prefers-reduced-motion`, not instead of it.
- Data: lesson step counts already exist. The minutes-per-step figure is a constant in code, reviewed by Relief against real timing.
- States:
  - Loading: the button row keeps its place.
  - No next lesson: the existing waiting and course-done lines, plus "Back to my lessons".
  - Error: "Back to my lessons" is always present.
- Copy (EN/TH drafts):

| Purpose | EN | TH |
|---|---|---|
| Time estimate | "About 10 min" | "ประมาณ 10 นาที" |
| Why line, example | "You start the loop island here." | "เริ่มเกาะลูปที่บทนี้" |
| Motion toggle | "Pause motion" | "หยุดภาพเคลื่อนไหว" |

- Phone, tablet, PC: on phone, the next card is the first thing under the header, with the button at least 48 px tall. Alternatives sit under it as links, never as a second big button.

**(4) Effort and risks.** S to M. Risks:
- The time estimate is wrong for slow readers. Say "about" and never count down.
- Two celebrations stacking (lesson done plus module done). The module card replaces the lesson card.

### M9. Results that say "start here first"

**(1) Observed.** This is the strongest signed-in match.
- `/progress/diagnostic`:
  - a dark result hero with the score, a **soft verdict word**, an answered/skipped chip and a "why" disclosure. The disclosure admits the limit: a baseline, not a real-exam benchmark yet.
  - three buckets named by **what to do next** (start first, going well, done well), with counts. A zero count still shows.
  - a strand chart with a **table fallback** for assistive tech, and a text summary on the hero figure.
  - a "getting better" section that says it needs two results. With one result, it shows an honest empty state and one action.
- `/progress`:
  - a headline sentence with one counted fact;
  - a **4-level legend, each level drawn with its own bar-count glyph** (not enough data under 5 answers; learning under 60%; close 60 to 79%; confident 80% and up);
  - a note that newer answers count more.
  - Below the threshold, a topic shows a dot meter and **a line saying how many more answers it needs before it can give a level**, never a low percent.
  - The accuracy card shows a word plus the minimum needed, not "0%".
- `/dashboard`: "topics to practise next" are ranked, and the first is tagged as the place to start.
- Counter-examples:
  - a zeroed 8-week chart for a new learner (an empty state would be better);
  - "days practised" and "answers" use different rules, so one says 1 day while the other says 0 answers.

**(2) Changed vs earlier study.** We now know the exact mechanics. There are named next-action buckets with counts, a soft verdict with an honest caveat, a glyph per level, a **minimum-evidence rule**, and a table fallback. The thin-data rule is the big addition: the product refuses to judge until it has enough answers, and says how many more it needs.

**(3) How we build it.**
- Files:
  - `platform/apps/web/src/features/student/chart/ModuleSummary.tsx` (new), placed on `IslandChart.tsx` / `ModuleIslandScene.tsx`;
  - data from `courseMapModel.ts` and `chart/companionProgress.ts`;
  - strings in `i18n/student.en.ts` and `student.th.ts`.
- Data we already have, per lesson: `LessonState` is `mastered | completed | current | ready | locked` (`courseMapModel.ts:6`). `practiceScorecard.ts` already treats `mastered` as "passed without the answer shown" and `completed` as "passed after Show one answer". That maps straight onto the shape legend:

| Our state | Mark (shape, not only colour) | EN | TH |
|---|---|---|---|
| mastered | filled circle | "Solved on your own" | "ทำได้เอง" |
| completed | filled circle with a ring | "Solved with help" | "ทำได้เมื่อมีตัวช่วย" |
| current | half-filled circle | "In progress" | "กำลังทำ" |
| ready | dashed circle | "Not started yet" | "ยังไม่ได้เริ่ม" |
| locked | small lock | "Opens later" | "เปิดทีหลัง" |

- Next-action buckets per module, with counts: "Go here next (n)" / "ไปต่อตรงนี้ (n)", "Keep going (n)" / "ทำต่อ (n)", "Done (n)" / "เสร็จแล้ว (n)". The first lesson in "Go here next" gets the arrow.
- The thin-data rule for us: never show a module percent until at least one lesson is finished. Before that, say "Not started yet". Per-**step** marks would need per-step results. Today those live in the local draft (`pysteps/draft.ts`), not on the server (inferred from the draft shape). So the first build is **per lesson**, and per step comes later if the Owner wants it.
- An honest caveat line, once per summary: "This shows your lessons here, not a test score." / "นี่คือความคืบหน้าบทเรียน ไม่ใช่คะแนนสอบ"
- Accessibility: each lesson row gets a one-sentence text summary. The marks are `aria-hidden`. The bucket list is the table stand-in, so no chart is needed.
- States:
  - Empty: "Start with lesson 1".
  - Loading: render from the cached map, with no zeroed bars.
  - Error: "We could not load your progress. Your work is still saved." plus a retry button.
  - Done: "Module done".
- Phone, tablet, PC: buckets stack on phone, with the "Go here next" bucket first. On tablet and PC they sit as three columns beside the island.

**(4) Effort and risks.** M. Risks:
- "Solved with help" can feel like a lower grade. The wording stays neutral, and the gate reads it in both languages.
- Two counters that disagree (their days-vs-answers slip). Use one source, `courseMapModel`, for every count on the page.
- Needs an Owner decision (it is a new view).

### M10. One marked phrase per heading

**(1) Observed.** On five learner pages (the map pages were not noted as having it), one phrase in the heading is marked with a highlighter that draws in over about 1 s:
- `/dashboard`: the topic named for today;
- `/progress`: the number in the headline;
- `/practice/science`: one word;
- `/progress/diagnostic`: the score sentence;
- `/leaderboard`: section titles.

**(2) Changed vs earlier study.** Inside the app, the mark goes on **the fact the child should act on** (a number, a topic), not on a slogan word as on the marketing pages. That gives M10 more teaching value than we rated before: it points the eye at the goal.

**(3) How we build it.**
- A `<mark>` in the mission line (lesson header in `PyStepsPlayer.tsx`) and in the lobby's next-lesson heading (`StudentLobby.tsx`).
- Styles in `platform/courses/posn/src/lesson-rework.css` and `student.css`, in our own look: a sand underline swash, not a block.
- Lesson data marks one span. With no marker, the text stays plain. One mark per heading at most.
- Copy: no new strings, only a marker in existing EN and TH lines. Check that the TH mark falls on whole words; Thai has no spaces, so the span is set in the data, never found by splitting the text.
- Reduced motion, calm and Lite: drawn at once. With motion: one wipe of about 600 ms on first view.
- Phone, tablet, PC: identical. The swash must not clip on wrapped lines (use `box-decoration-break: clone`).

**(4) Effort and risks.** S. Risk: overuse. Keep one mark per heading and say so in the lesson-data lint.

## 4. Patterns seen signed in that are not M1 to M10 (need the Owner's go)

| Pattern (route) | What it does | Fit for us |
|---|---|---|
| Daily quests (`/leaderboard`) | 6 small tasks, each with an x/y meter, a reward and a go link to the exact practice. The rules show on the same screen. | Medium. We have `questMeta.ts` for the home quest line. 2 or 3 class-only daily quests could work. Needs a design. |
| Practice-set builder (`/practice/science`) | Mode cards (pick, random, mixed, my mistakes), counts, presets, and a live summary with a time estimate | Later, with an HKICO practice or exam mode. Drop the slider on phones. |
| Knowledge map (`/curriculum`) | A pan-and-zoom map with calm score rings, prerequisites and branches you can take in any order | We already have islands. The **prerequisite line** and calm rings are worth a look for M9. |
| Week strip (`/dashboard`, `/progress`) | 7 days, today ringed, "x of 7" | We already have it (`highlights.ts` `lessonWeek`, used in `StudentLobby.tsx`). Nothing to add. |
| Pause-motion toggle (`/leaderboard`) | Switches a celebration to a still version | Folded into M8 above. |

## 5. Do not borrow (signed-in additions to the earlier list)

- A **public league** that shows children's real display names (and at least one real photo) to about 200 other learners. If we ever rank, it is class-only, with nicknames and lanes (me against the ones next to me).
- A **modal tour that covers the live numbers** it explains, and opens by itself on every new device.
- **Loaders that hide 7 to 14 s page loads**, and a skeleton followed by a loader.
- **Looping decoration** everywhere (glowing dots, bobbing art, 50 badge sheens at once). Ours plays once and rests.
- An **"active" step that reads 0 of 0**, and **filters without counts** that lead to an empty line.
- A **zeroed chart** for a new learner, and two counters with different rules on one page.
- A **silent redirect to pricing**, and any upgrade card in front of a child.
- A student page whose side panel **opens on the teacher tab** by default.

## 6. Build order (unchanged slices, signed-in additions marked "new")

| Slice | Ideas | Adds from this study | Effort |
|---|---|---|---|
| S1 | M3 + M4 | new: the "all solved" state; optional lesson intro card | S + S |
| S2 | M2 | new: only on the first Python start; a delayed "press Run" hint | S |
| S3 | M5 + M8 | new: why line and time estimate on the lobby next card; pause-motion toggle | S–M |
| S4 | M1 | new: M1b lobby orientation (side or bottom sheet, not a modal) | M–L |
| S5 | M9 | new: next-action buckets with counts, a per-lesson shape legend from `LessonState`, an honest caveat line | M |
| S6 | M10, then M7 | new: the mark goes on the fact; disabled-with-reason on Next | S |
| (later) | M6 | new: counted filter chips; zero chips disabled | M |

Builders run unit tests, typecheck and build only. Relief gates every slice live: EN and TH; PC, tablet and phone; reduced motion on and off; and the design gate against the approved mock.

## 7. Checks on this doc

- Docs only. Nothing built, no code, test, database or git change.
- Every existing file path named here was checked in the `relief-sleep1109` worktree on 10 Nov 2026. Files marked "new" do not exist yet.
- No real names, emails, photos, schools, room codes or prices. IDs are written as `{topicId}`.
- No text strings, art, icons, colours or code of theirs are quoted. Motion timings are given as numbers only, for comparison.
- Sources: the signed-in capture notes (`learner-dashboard`, `progress`, `progress-diagnostic`, `practice-science`, `curriculum`, `curriculum-topic`, `leaderboard`, `guide-teacher`, `teacher-tour`, `01-route-map`) in the temp notes folder outside the repo.
- One mismatch to flag: the route map says "no screenshots were taken", but the per-route notes list shots in the temp shots folder. The `/leaderboard` shots show other learners' real names and one real photo, so they must not go into any deck unless blurred.

## Replica recon summary

Source: `recon.md` and `features.csv` in the session temp folder (`bebetter-signed`), outside the repo. Built on 10 Nov 2026 from 20 read-only capture notes on the Owner's account. That account has 1 room, 0 students and 0 submissions, so the teacher side showed only empty states. The filled versions of T2 and T4 are inferred, not observed.

- **Structure:** two spaces (learner and teacher), switched through `/space/*`. Each space has 3 top pages and one main action that is always visible (for teachers, assigning work). There is one back link per page. The state lives in the URL: `?tab=`, `?room`, `?topicId` and `?tour=1`.
- **Size:** 20 screens (S01 to S20) plus 9 that were not opened, 10 flows (F01 to F10) and 14 data types.
- **Page types (five):** a two-column top page with a dark summary card; a room page with tabs and a get-ready checklist; a numbered form with a sticky summary; a zoomable map with a side panel; a report page.
- **State rules:** a dash means no data and 0 means a real zero. Instead of a low score, show how many more answers are needed. A blocked area shows the button that unblocks it. Paid options stay visible, disabled, with a badge. A disabled main button lists what is still missing and updates live. Only the next checklist step has a button, and optional steps do not count toward done.
- **Design traits:** full-sentence headings with one emphasised phrase; one bright main button per area; pills, white cards and one dark summary card. Motion is slow: content rises over 800 ms, bars fill over 1 to 1.3 s, toggles slide with a small bounce, and lists replay when a tab or filter changes. Font and spacing were not measured.
- **Tech:** Next.js, React, CSS Modules and CSS-only animation. No scripts or network data were saved.
- **Things to avoid:** the other role's menus showing while a page loads; long first loads; signed-in pages inside the public header; pricing redirects with no warning; filters without counts; a "0 of 0" step that still looks active.
- **Our size:** about M, a few weeks of work split between Claude and GPT.
- **Terms of use:** not read yet. Check them before building.
