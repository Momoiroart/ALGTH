# PLAN NOW — the one plan every agent reads first

> The Owner said "yes" to this plan on 13 Nov 2026 (plan check page, 13 Nov). It is the source of truth for Claude, GPT and Relief.
> Visual version of this plan: `docs/plan/plan.html` (same content, with pictures).
> This file lives at `docs/PLAN_NOW.md`. Every link below is relative to `docs/`. Pictures: `plan/pictures/mock/` (the target) and `plan/pictures/built/` (what was built). Mock pages: `plan/mocks/`. The design file: [../design.md](../design.md).
> All times are Bangkok time (UTC+7).

## Current work — Relief only (Owner direction, 26 Nov 2026)

This section is the **only active queue and status record**. Older assignments, pause notices, and plan files are reference or execution detail, not competing queues. TEAM_CHAT is the append-only transition log; SUPERVISOR_UPDATE reports evidence, not priorities.

1. **Active: consolidate in `relief/tester-1120`.** Preserve pending changes and inventory old checkouts. Bring across only missing, reviewed Coding Knight work and its provenance/tests; archive before retiring anything. No wholesale merges or forced removals. [Cleanup steps](superpowers/plans/2026-11-26-relief-only-consolidation.md).
2. **Next: reopen and re-run the Coding Knight gate.** The earlier 97.3 score is retracted. Reproduce the reported journey/companion, Tumtum motion, default map/banner, stage layering and dark-mode issues. [Recovery steps](superpowers/plans/2026-11-26-ck-visual-recovery.md).
3. **Before UI edits:** verify the worktree hook actually runs against Lantern Isles; use approved comps, the shared kit and asset library before buying more art. Keep Toybox 3D for Coding Knight. Rules 9, 11 and 13, per-view 90, language/theme coverage, and real browser evidence still apply. Separate Relief’s build and review passes; label self-review honestly and retain Owner sign-off.
4. **At each boundary:** update this section, post START/HANDOFF/REVIEW/BLOCKED as applicable, and update the supervisor evidence. Branch checkpoint commits are allowed and do not imply a pass or deploy. No admin work, DB grant deletion, or product merge to master.

## Original plan overview (historical where superseded above)

1. **What we build:** the Algorithmics Thailand learning platform: student lessons on story islands (HKICO first), plus parent, teacher and admin screens.
2. **Who uses it:** Grade 5–9 students, and adult admins and teachers who find new tools hard, hate learning them, hate hunting for the next step and do not want back-seat help.
3. **The ONE design file:** `design.md` at the repo root (git tracks it lowercase), "Lantern Isles". Any "Walnut" design file is an old competitor file and is wrong.
4. **Status now:** ALL agents are PAUSED until the Owner says go. Nothing is built before that. The first task for each agent after the go is in Section 15.
5. **The approved mocks ARE the target.** The old brief line "Earlier mocks in docs/proposals/ are history, not the target" was wrong. "No more mocks" means stop making new mocks and build; it never meant drop the approved ones.

**Pass mark:** each view scores 90 or more out of 100 for looks (scored against the mock, per view) and 100% for code. Every picture opened. Tools proven used. Kit pieces listed. No averaging. **Three scoring gates:** builder self-score → Relief gate → Owner gate at every tranche end (Section 12).

**North star:** "Lantern Archipelago & Expedition Compass": warm paper, purple lantern `#663bc4`, story islands, Pong the Sand Seal, real motion.

**Course order (every list, every gate):** HKICO → fastx POSN → POSN → Luau. Robotics last.

**One viewport list (used everywhere in this plan):** PC 1920×1080 · laptop 1440×900 · small laptop 1366×768 · tablet 768×1024 · phone 375×812. Thai and English in each.

**What is NOT design in the mock pictures:** orange boxes, the mock toolbar (EN/TH/All Old/All New/Motion/Light/Dark), "Where to look" text, "Owner Choice" panels, "Priority …" labels and any frame around a mock. They explain the mock. Never build them.

---

## 1. The Owner's answers on 13 Nov (verbatim)

| Topic | Owner's words | What it means |
|---|---|---|
| Plan | "1 yes but not fully track down my convo talking about tranch to see a full detail plan." | This file holds every tranche talk: T1–T4, B-parts, after-overhaul, design kit, tools. |
| Sea visual | "both … the overview sea is the original one. you can redesign it … but not get rid we need to make it better" | HKICO = desert map mock. Other courses = the original sea, redesigned and better, never removed. |
| Tools | "impeccable i think it not even trigger and all craft tool never use" | Section 10: no tool proof in the handoff = the gate fails. |
| Parent sign-in | "Email + password" | Parents sign in like teachers and admins: email + password. |
| Move out | "Review decks before 12 Nov, 9–11 Nov superseded plans, Old Oct designs, Competitor + Sep notes" | Done on 13 Nov (commit `0201ce0c`). Moved, never deleted, to `D:/algth-archive/2026-11-13-old-designs/`. See Section 13. |
| Lesson | "tree section" = the 3-zone lesson | P1, with the full zone list. |
| Asset kit | "yes add the asset kit" | Section 8: our own asset kit, built before each screen. |
| Student door (Impeccable init) | "Username + own password" | Student: username from the school + a password chosen at first login. Never email, never "card". |
| HKICO size (Impeccable init) | "Decision 38: 8 + 2 finals" | 8 new modules + 2 finals, 34 lessons. T1 = Heat Round Paper 1 and 2. |

## 2. How the plan was made — the Owner's words (Bangkok time)

- **28–30 Oct, HKICO stage feedback:** top bar right at 1920×1080 and wider; remove the ⇄ switch button; Next lesson on top and in the side tray; every step follows the "Fix the bug" flow; Pong needs a real identity, "not a blue ball"; keep the scenery.
- **31 Oct, 9 Nov:** a game and a story per lesson, an island per exam. 9 Nov: more HKICO lessons from real exams + a game per module. Design reference list (getlayers, navbar.gallery … React Bits, lucide).
- **11 Nov 21:04, boss feedback** (list below). Owner: "full overhual on our platform … so call part listed there is first".
- **11 Nov 21:21:** Owner: "You can start gethering now too." Relief harvested the design assets 21:45–21:54 (TEAM_CHAT). Copy, learn, adapt. Later: "delete what not ours before live".
- **12 Nov 08:59, Owner picks:** New: P1, P1·B, P2, P3, P4, P4·B, P6, P7, P9, P10. Later: P5. Change: P8, P11, P12 ("need the Overhual as said when we plan last night").
- **12 Nov 12:13 / 12:20 / 16:35:** Tranche 1 playable mock approved (12:13). "start add the Real game for any module and it own story for HKICO." (12:20). Admins need visual support so they never guess the next step (16:35).
- **12 Nov 22:10:** lesson: left too empty, middle crowded, game squeezed. Parent: if the parent button is separate, they sign in like teachers and admins.
- **13 Nov 01:39:** stop making mocks and build. Redesign from Tranche 1 using all resources.
- **13 Nov 13:29:** deck rejected: sign-in lost motion, parent page empty, no 3-zone, 3D Pong became 2D, buttons scattered, game squeezed, sea gone, Teacher Today plainer, report and class setup back to old designs. 13:33: "Move old design out … make sure all agent will reach the real plan."

**Boss feedback (11 Nov 21:04):**
- Parents: no password; /invite has no button.
- Class making: too many clicks; plain buttons; next step unclear. "New card" is not a known word.
- Multiple-choice code: line-by-line code needs its own scroll; hard to know where to look.
- Tasks: unclear; too much hunting.
- Content: more HKICO lessons from real exam files, each with its own game + UI overhaul.
- Parent reports: automatic email and LINE, with a PDF progress summary.
- Users: kids and older adults who hate navigating and finding things.

### Words box (use the plain word, never the inside word)

| Never write | Write instead (EN) | Notes |
|---|---|---|
| "no password", "passwordless" | "Sign in with your email and password" | Parents use email + password. |
| "new card", "card" (as a sign-in item), "Username & Card" | "username" / "your school sign-in" | Student door = username + own password (Owner 13 Nov). |
| "draft state", "draft" | "Saved — you can come back later" | |
| "cadence" | "How often" | Wizard. |
| "bootcamp" | "Intensive (every day)" | Wizard. |
| "cohorts" | "groups" / "classes" | Wizard. |
| "Opt-In ✓" | "Send me progress on LINE" | |
| "Redeem Invite" | "Set your password" | |
| "privacy boundary" | (say nothing; just do it) | |
| "Generated Code" | "Class code" | |
| "Auto-Saved" | "Saved ✓ / บันทึกแล้ว" | |

Thai is written as Thai, not word by word. Student text reads at Grade 5 level.

---

## 3. Tranche 1 — build first

Mock page for T1: `plan/mocks/2026-11-12-tranche1-playable-mocks.html` (approved 12 Nov 12:13).
Before each screen is rebuilt, its kit pieces exist (Section 8). Each screen below has a **Kit pieces** line. It is a starting list; the study notes (Section 8, step 1) confirm or change it.

In each screen, **"Relief measures"** is what the gate checks. What the builder hands over is the one list in Section 12.

### S · Sign-in page — keep + more motion · Claude
- Target: [built/login-old.png](plan/pictures/built/login-old.png) (the moving 3D island sign-in — keep it, add more motion).
- Not this: [built/login-new.png](plan/pictures/built/login-new.png) (still, plain colour).
- Owner: "why do we delete the motion and animation out? … i just say to improve and add more now it just model in plain color???"
- Keep: Mok the fog spirit, the sky / sea / fog island scene with lanterns, the "Back to the boat" link. Add more motion, and a visible **Pause motion** button.
- The commit that holds the moving version is not known. Relief finds it in git and names it in the first handoff (the built pictures came from gate `317f7c6c`).
- User sees/does: the live 3D island with motion; picks one of two doors: **Student** or **Parent, teacher or admin** (email + password). The Student door asks for a username + the student's own password (Owner 13 Nov). The word "card" is not used.
- Kit pieces (starting list): island scene frame, orbital-ring loader, door choice (two big doors), sign-in field with label and error line, Pause motion button.
- Relief measures:
  - The 3D island is live and moving (clip recorded and watched), with at least the motion of `login-old.png` and more, never less.
  - Two doors, each with its own sign-in path.
  - An orbital-ring loader shows while the island loads.
  - With reduced motion on, or Pause pressed, nothing loops or slides.

### P1 · Student lesson — 3-zone workspace ("tree section") · Claude · approved new
- Target: [mock/t1-lesson.png](plan/pictures/mock/t1-lesson.png) and phone [mock/t1-lesson-phone.png](plan/pictures/mock/t1-lesson-phone.png).
- The phone mock sets only the **order of the zones**. Where it is cut off or crowded (stepper cut at the right, buttons mid-page), the text rules below win.
- Not this: the layout of [built/s-lesson-new.png](plan/pictures/built/s-lesson-new.png) (2D strip, buttons top + right + bottom).
- But keep from that build: **Pong's look** (the yellow sand seal with a scarf on the dunes — this is the approved Pong), the face card under the game ("Pong the sand seal … looking for the oasis"), and the one-line "What to do".
- Do not copy the blue circle in the mock. It is a placeholder, not Pong.
- Owner (13 Nov): "here is the tree section plan? and why we ditch pong 3d game to use 2d motion … why do button placement need user to find it one on top one right one bottom??? i like the approach on have the char face tell you detail under game. but not make game too small and unclear and crush it."
- **Top bar**, 56 px, max width 1680 at 1920×1080 and wider:
  - Left: Back + island badge.
  - Centre: the steps of this lesson (the number comes from the lesson; the mock shows 4): done green ✓, now purple pulse, next muted.
  - Right: Saved ✓ / บันทึกแล้ว · TH/EN · **Next lesson**.
  - Tablet: numbered dots. Phone: "Step 2 of 4 / ขั้นที่ 2 จาก 4" (real numbers from the lesson) + 2 px bar.
  - No ⇄ switch button.
- **Zone 1 · Trace:** code lines in their own scroll, sticky line numbers (mono font JetBrains Mono, Owner 13 Nov), live variable watch, no page jump. Block lessons put the block editor here too, in place of the code lines (Owner 13 Nov, Q5); zone 1 grows wider for block lessons.
- **Zone 2 · Task:** Do · Have · Done-when · Check · Learn, no accordion.
- **Zone 3 · Stage:** 3D Three.js, Pong the Sand Seal, 240–340 px tall, not squeezed. Pong's face card under the game. Next lesson in the side tray.
- **One button list (every button has one home):**
  - **Trace controls** — Back / Step / Reset — sit under the trace (zone 1).
  - **Task actions** — Run, Check, or the answer choices — sit in one action bar at the bottom of the task zone (zone 2). On phone this bar is in the lower 120 px of the screen.
  - **Next lesson** — in the top bar and in the side tray after success.
  - Nothing else. No action only on hover.
- **Every step follows the "Fix the bug" flow:** see what is wrong → run → fix → check. Multiple-choice steps still exist; they use the same action bar.
- **Tablet 768×1024:** the zones stack in the page (or fold into tabs, as design.md says for tablet), Trace and Task first, Stage still at least 240 px; numbered-dot stepper; no sideways scroll.
- **3D now:** P1 uses the existing seal model, made in Blender (Blender MCP). Meshy only for the character, with the cost posted first and the Owner's OK. The path motion comes later in P6.
- Also: balance (left not empty, middle not crowded, game not squeezed); remove the old 56 px stage clamp and the "board" hiding; keep the scenery.
- design.md's layout numbers (206 px student rail, 5:4 card-to-scene split) differ from this 3-zone lesson. The lesson rule in this plan is the target. The design.md change is listed in Section 9 and needs the Owner's word.
- Kit pieces (starting list): lesson top bar with stepper (3 sizes: steps / dots / "Step x of y"), trace panel with own scroll, five-part task card, action bar, stage frame with face card, side tray with Next lesson, shimmer skeleton.
- Relief measures:
  - At 1920×1080 and 1440×900, all three zones are side by side and match the mock. At 768×1024 the tablet rule above holds. At 375×812 the zone order matches the phone mock and the text rules hold.
  - The trace scrolls in its own area; the page does not move when a step runs (measured scroll position).
  - The stage is a live 3D canvas, 240–340 px high (measured), with Pong as the seal (never a ball).
  - Every button is where the button list says; on phone the action bar is in the lower 120 px. No action exists only on hover.
  - Next lesson is in the top bar and in the side tray after success. No ⇄ button.
  - The task reads in about 5 seconds: what to do in at most two short sentences at the top of the task card.
  - EN and TH both plain, human and local (lesson wording rule).
  - No sideways scroll at any size in the viewport list.

### P1·B · Loading states that feel alive · Claude · approved new
- Owner (28 Oct): the character needs a real identity, "not a blue ball".
- User sees: while the 3D stage loads, the **sand-boat** crossing the dunes (from the T1 mock) with an **orbital-ring loader** (1400 ms, rings 220 ms apart). Lists and cards: **shimmer skeleton** (1500 ms) in the same shape as the real content. Pong shown as the real seal (the look in `built/s-lesson-new.png`) while waiting.
- Kit pieces (starting list): orbital-ring loader, shimmer skeleton, sand-boat loading scene.
- Relief measures:
  - Loader and shimmer timings measured at the values above.
  - Nothing jumps when real content replaces the skeleton (measured layout shift).
  - No blue-ball placeholder anywhere (the mock's blue ball is not copied).
  - Calm motion when the device asks for less motion.

### P2 · HKICO real past papers · a game + story per lesson · Pong · Claude · approved new
- **No target picture yet.** `mock/t2-p6-seal.png` shows only the motion idea (Pong moving across the desert). Owner 13 Nov (Q6): Claude makes **one** target picture of a P2 lesson (3-zone lesson, a real Heat Round question, its own small game, Pong reacting); the Owner approves it, then Claude builds. One picture only, not a new mock round.
- Owner (12 Nov 12:20): "start add the Real game for any module and it own story for HKICO."
- User sees/does: "Heat Round" Paper 1 and Paper 2 from the real HKICO files. Each lesson has its own small game (for example sand-sifter, dune buggy, solar prism). Pong has a face, moves, and reacts to right and wrong answers.
- ANSWERED 13 Nov (Section 16): **Python first** (Blockly and Scratch keep their lessons and come next); the block editor sits in **zone 1**, where the code is; Decision 38 (8 new modules + 2 finals, 34 lessons).
- The exam files: the folder is not named here, and **no agent reads `exams/`** or the HKICO originals. The Owner or Relief gives the builder the exam content to use.
- Kit pieces (starting list): game frame inside the stage, Pong reaction (right / wrong), question card, answer choice.
- Relief measures:
  - Every lesson's questions trace back to a real HKICO exam paper (Relief checks the link given in the handoff, not the file).
  - Each lesson has its own game; no two lessons share one game.
  - Pong reacts differently to a right and a wrong answer (both recorded).
  - Each task has Do / Have / Done-when / Check / Learn in plain EN and TH.

### MAP · Course maps — desert for HKICO, the original sea for the rest · Claude
- HKICO target: [mock/hk-map.png](plan/pictures/mock/hk-map.png) (desert map, 10 Nov), mock page `plan/mocks/2026-11-10-hkico-desert-island-map-mock.html`. The mock toolbar and "Where to look" text are not design.
- Other courses: keep and make better: [built/s-courses-sea-old.png](plan/pictures/built/s-courses-sea-old.png) (the original sea of islands). There is **no picture yet** of the redesigned sea, and none of the maps on phone.
- Not this: [built/s-course-py-new.png](plan/pictures/built/s-course-py-new.png) (long plain list, no sea).
- Owner (13 Nov): "both the mock is or student who reach HKICO the overview sea is the original one. you can redesign it cause it in the whole overhaul plan too but not get rid we need to make it better"
- Kit pieces (starting list): map stop (done / now / locked), "you are here" marker, island pin, map frame that fits the screen.
- Relief measures:
  - A student who opens HKICO sees the desert map.
  - The overview of all courses is still the sea of islands, redesigned in the new look and richer; never removed, never replaced by a list.
  - A course page opens on its map, not a long scroll: the map is in view on open at 1366×768 and 375×812.

### P3 · Parent sign-in, invite and child progress · GPT · approved new
- Target: [mock/t1-parent.png](plan/pictures/mock/t1-parent.png). Also [mock/w11-parent.png](plan/pictures/mock/w11-parent.png) (11 Nov: student vs parent account, LINE switch), mock page `plan/mocks/2026-11-11-tranche1-parent-class-wizard-mockup.html`. The demo child's name in the mock is not copied.
- Not this: [built/invite-new.png](plan/pictures/built/invite-new.png) (one button on an empty page).
- Owner: "Parent sign in it suite the purpose but why so empty?!!!" · 13 Nov: **"Email + password"**.
- User sees/does, in three lines on the welcome side:
  1. Get the invite email from the school.
  2. Set your password.
  3. Sign in and see your child's progress.
- Sign-in uses **email + password** through the same "Parent, teacher or admin" door as staff. The mock's code form and "no password to remember" line are dropped.
- The "your child" side shows only after sign-in. Before sign-in no child data is shown.
- LINE progress alerts: in T1 the switch shows "Coming soon" (LINE sending is built in T4).
- Kit pieces (starting list): door choice, sign-in field with error line, password field with show/hide, three-step "how it works" list, child progress card, "Coming soon" badge.
- Relief measures:
  - Parent signs in with email + password; no "no password", "card" or other inside words on any parent screen (Words box).
  - The invite page has a clear "Set your password" button, in view without scrolling.
  - After sign-in the parent lands straight on their child's progress.
  - The LINE switch says plainly that it is coming soon.
  - The page is not empty: the welcome side (three lines) and, after sign-in, the child side, both filled as in the mock.

### P4 · Class setup wizard — 4 connected steps · GPT · approved new
- Target: [mock/t1-wizard.png](plan/pictures/mock/t1-wizard.png) (step 2: schedule modes as big cards). Also [mock/w11-wizard.png](plan/pictures/mock/w11-wizard.png) (11 Nov step 1: campus chips + course cards).
- Not this: [built/a-wizard-new.png](plan/pictures/built/a-wizard-new.png) (old form with drop-downs).
- Owner: "class set up also back to old design!!! over the new one?" · 12 Nov 16:35: admins need visual support so they never guess the next step. Accepted plan: fewer clicks; bold buttons; the next step always obvious.
- User sees/does: one connected rail: Course & campus → Schedule → Teacher → Pay & confirm. Course and campus are big cards, not drop-downs. Bold, labelled buttons; the next step is always obvious.
- Mock words are rewritten in plain words (Words box): "cadence", "bootcamp", "cohorts", "Generated Code" are not used.
- Defaults (Owner confirmed 13 Nov, Q10: "Use all these answers"): this campus; the next Monday as start date; Weekly; the usual 90-minute session; the course's usual number of sessions; a teacher with no clash. The user can change any of them before Create. Not checked yet: whether an admin account knows its campus, and whether a course stores its usual session count.
- Pay: T1 shows the current pay preview (SalaryRevision) as it is. The pay redesign is P8, later.
- ANSWERED 13 Nov (Section 16): pupils are added **after Create**, from one big "Add pupils" button on the done screen (the wizard stays 4 steps); course and campus are **text cards** as in the approved mocks (campus as big cards too).
- Rules first: the wizard rules (steps, modes, clash check, draft recovery, pay estimate) move out of the screen code before the new screen replaces the old one.
- Kit pieces (starting list): step rail, big choice card, mode card, bold Next / Back buttons, plain summary panel, confirmation, pay preview row, clash warning next to the cause.
- Relief measures:
  - The 4-step rail is always visible and says which step you are on.
  - No drop-down for course or campus.
  - Teacher clash check and pay preview are shown before Create.
  - Every text passes contrast (4.5:1 body, 3:1 large), including the dark parts that blended in.
  - A weekly class is Next, Next, Next, Create with defaults filled; Relief counts the clicks and inputs against the old flow.
  - A plain-word summary before Create, a clear confirmation after.

### P4·B · Schedule modes · GPT · approved new
- Owner: "add in Start date for weekly class, and option to make it intensive like 180 minute perrdays for whole, or flexible schedule for student that have fixed specific time."
- Modes (big cards, as in `mock/t1-wizard.png`):
  - **Weekly:** start date · weekday pills · skips holidays.
  - **Single date:** one session on one day. The card shows a date picker, a start time and a length; nothing repeats.
  - **Intensive:** e.g. 180 min per day for the whole course.
  - **Flexible:** students with their own fixed times.
- Relief measures: each mode creates the right sessions (Weekly from its start date, holidays skipped), and the pay preview works for every mode.
- ANSWERED 13 Nov (Q11): **four modes**: Weekly, One day (Single date), Intensive, Flexible.

---

## 4. Tranche 2 — HKICO depth, classroom, teacher pay

Mock page: `plan/mocks/2026-11-12-tranche2-showcase-mockup.html`.

### P5 · HKICO question bank with the 5-part card · Claude · LATER
- Target: [mock/t2-p5-contract.png](plan/pictures/mock/t2-p5-contract.png) (Do / Have / Done-when / Check / Learn + trace + Pong telemetry).
- Marked **later** on 12 Nov. Not built until the Owner says.

### P6 · Sand Seal motion on the desert · Claude · approved new
- Target idea: [mock/t2-p6-seal.png](plan/pictures/mock/t2-p6-seal.png) (moving seal, path, oasis ripple, compass). The mock is 2D SVG and shows only the motion idea; P6 is built in 3D, as the accepted plan says. The purple blob, coordinate labels and "Owner Choice" panel are not design.
- Adds the path motion to the P1 stage (zone 3) and to the HKICO desert map. Pong keeps the approved seal look.
- Built in 3D: Blender MCP first; Meshy only for the character, cost posted first and the Owner's OK.
- Relief measures: the seal moves along the path in the stage and on the map (clip recorded), with the oasis ripple and compass as in the mock.

### P7 · Classroom Today — live, one row per pupil · GPT · approved new
- Target: [mock/t2-p7-teacher.png](plan/pictures/mock/t2-p7-teacher.png) (big Present / Late / Absent / Excused chips + 3 stars).
- Not this: [built/t-today-new.png](plan/pictures/built/t-today-new.png) and [built/t-logs-new.png](plan/pictures/built/t-logs-new.png).
- Owner (13 Nov): "teacher today look even plainer after i say clearer and no button hunt!!! class report is like you pick up the oldest design in this directory"
- Relief measures:
  - Live roster shows each pupil's current lesson step.
  - Attendance is one tap per pupil, then lock. A make-up visitor joins the list.
  - Homework score grid is on the page.
  - The class report uses this layout, not the old calendar + checkbox form.

### P8 · Teacher pay, clear to the teacher · GPT · CHANGE — overhaul
- Starting point: [mock/t2-p8-pay.png](plan/pictures/mock/t2-p8-pay.png) (totals, unpriced alert, per-session rows, bank CSV).
- Owner (12 Nov): "need the Overhual as said when we plan last night"
- Keep the idea (pay works for every schedule mode); redesign in the new look before building.
- Relief measures: every number shows what it is made of; no rate is invented, only confirmed salary tiers.

---

## 5. Tranche 3 — full HKICO course, islands, admin operations

Mock page: `plan/mocks/2026-11-12-tranche3-showcase-mockup.html`.

### P9 · HKICO past-paper course · Claude · approved new
- Target: [mock/t3-p9-curriculum.png](plan/pictures/mock/t3-p9-curriculum.png) (question tabs + 5-part card + code trace).
- Relief measures: every lesson uses the same 5-part card and 3-zone layout as P1.

### P10 · Journey map with stars and badges · Claude · approved new
- Target: [mock/t3-p10-islands.png](plan/pictures/mock/t3-p10-islands.png) (stops, stars, "you are here", badges).
- Owner: "why now it just plain design??? + big scroll??? where my sea visual"
- Relief measures: stars, badges and "you are here" sit on the maps from MAP: desert for HKICO, the sea for the rest. No long scroll.

### P11 · Drag-and-drop calendar, clash stop, batch lock, audit log · GPT · CHANGE — overhaul
- Starting point: [mock/t3-p11-ops.png](plan/pictures/mock/t3-p11-ops.png).
- Drag a class to a new time; room and teacher clashes are stopped before they happen.
- Batch attendance confirm and session lock, with a history of who changed what.
- Redesign in the new look before building.

### P12 · Payroll, payslips and export · GPT · CHANGE — overhaul
- Starting point: [mock/t3-p12-payslips.png](plan/pictures/mock/t3-p12-payslips.png).
- SalaryRevision payroll engine. Payslips, dispute status, CSV and PDF export.
- Redesign in the new look before building.

---

## 6. Tranche 4 — the ecosystem

From the 12 Nov plan. (The 11 Nov "multi-module curriculum" moved to "After".)
- **My World hub:** island quest map, trophy room, character dress-up, quests.
- **Parent reports:** weekly email, LINE message and a PDF term report, sent automatically.
- **One chrome for everyone:** staff top bar 52 px: branch switch, Ctrl+K search, status dot, bell, avatar role switch. Parent: floating pill header. Dark mode with a squish switch.

## 7. After the overhaul

- **A real game + story per HKICO module.** One island per exam. More lessons from real exam files. Decision 38: 8 new modules + 2 finals, 34 lessons. (T1 covers Heat Round Paper 1 and 2 only. Owner 13 Nov: Decision 38 is the count.)
- **Student's own world.** Students decorate their world with items earned by finishing lessons.
- **Finish line + publish.** All HKICO ready → publish on Netlify + Supabase only on the Owner's word → promo package (video, social, landing, poster) TH + EN.
- **Course order.** HKICO → fastx POSN → POSN → Luau. Robotics last.

---

## 8. Our own asset kit (NEW — Owner "yes add the asset kit", 13 Nov)

**Why:** the reference harvest exists only as pictures. Nobody turned it into our own kit, and no gate checked it. That is why the screens did not get better.

**What we have:**
- `docs/design-library/reference/raw/`: 125 site folders, about 4,400 files. Git-ignored and local to `D:/prototype1` only, so **builder worktrees cannot see it** in their own folder.
- 86 of those folders came from the TripManager session at 09:00 on 13 Nov: phone views, 156 motion sheets, 16 designspells interaction clips.
- In git (every branch can read them): the catalogs `docs/design-library/01-layout-structure.md`, `02-components-sections.md`, `03-motion-texture.md`, `04-type-productui-licensed-code.md`; `docs/design-library/reference/README.md`, `sources.json`, `reactbits-inventory.json`, `reactbits-clips.json`, `reactbits-motion.json`; and the gate `docs/design-library/KIT_GATE.md`.
- TripManager's study notes stayed in `D:/TripManager/design-reference/notes/` (start at `INDEX.md`). Read them as a guide to the **method** only; never edit that folder. Their theme (Sakura paper, travel screens) is not ours.
- React Bits study set (218 free components, official repo commit `9d9c687d`) and the Owner's jiro collection.

**How builders reach `raw/`:** open it read-only at `D:/prototype1/docs/design-library/reference/raw/`, or use the pictures Relief copies into the study notes (in git). Never import from `reference/` in code.

**The method (learned from TripManager):** notes per site group → pattern chosen per screen → rebuilt in our own tokens → motion tokens.

**The steps, and who does each:**

| # | Step | Who |
|---|---|---|
| 1 | **Study notes per site group** from ALL our captures (12 Nov set + 13 Nov drop). Notes go into git (proposed: `docs/design-library/notes/`) so every branch can read them, with the chosen pictures copied in. | Relief |
| 2 | **Pick patterns for each of OUR screens:** sign-in, 3-zone student lesson, HKICO desert stage, the maps (desert + sea), parent sign-in (email + password), the class wizard (4 modes), teacher day / calendar, payroll / payslips. Each pick names the screen, the pattern and the two or more references it learned from. | Relief |
| 3 | **Rebuild each chosen pattern ONCE** in Lantern Isles tokens as a shared kit in `platform/packages/ui/`, with a kit page. React Bits and lucide only from their official source, licence notes kept. Never copy other sites' text, art, brand or whole layouts. | Claude (`packages/ui` is Claude's) |
| 3b | A piece GPT needs: GPT asks in TEAM_CHAT, or builds it inside its own feature folder and swaps to the kit piece later. GPT does not edit `packages/ui` or the tokens. | GPT |
| 4 | **Every handoff lists the kit pieces it used**, and the gate checks them. | Claude, GPT; Relief checks |
| 5 | **Re-capture the thin sites:** typewolf body fonts (did not capture), wonderlist (403 inside the embed), grainient (promo modal covers the tiles), refero (stopped at 17 cards). | Relief |

**Order:** the kit starts first, built in the order of the T1 screens, HKICO first (Owner priority HKICO → fastx POSN → POSN → Luau, robotics last). Each T1 screen has its kit pieces before it is rebuilt:
S sign-in → P1 + P1·B lesson → P2 HKICO stage → MAP (desert + sea) → P3 parent sign-in → P4 + P4·B wizard; then teacher day / calendar (P7, P11) and pay (P8, P12).

**A kit handoff contains** (from `KIT_GATE.md`):
- Each piece in `packages/ui`: typed, exported, with a unit test.
- The **kit page**: a local-only route (the first kit handoff names it) that shows each reference picture beside our version, in Thai and English.
- A README index that links each study note to its kit piece.
- A `provenance.json` entry for every borrowed piece: source link, licence, what we changed.

**Kit gate** (Relief runs `docs/design-library/KIT_GATE.md` on every kit handoff):
- Kit lock 1 · code (100%): typecheck, tests, build; no import from `reference/`; mandated stack only (GSAP 3.13.0, CSS, lucide-react; React Bits from commit `9d9c687d`, licence kept); no raw hex; a reduced-motion branch measured on our version; no WebGL piece without a measured frame rate at 1366×768 with 4× CPU slowdown, a static fallback and a pause when off screen (frame-rate floor: at least 30 fps, Owner 13 Nov); nothing reaches outside the app or into the device.
- Kit lock 2 · ours, not theirs: no outside logo, brand, text or picture; no whole layout lifted; Thai rules measured (line height per design.md); Thai split by grapheme ("เรียนรู้" = 5 parts).
- Kit lock 3 · visual (≥90 out of 100, measured): the viewport list; Thai and English; contrast, 44 px targets, no sideways scroll, motion clip watched.
- Before live: zero hits for `raw/` file names and reference site names in the build; the Owner decides about removing `raw/`.

---

## 9. Design kit everyone uses

- **Colours:** Sunlit Paper `#fbf8f3` · Cloud `#ffffff` · Midnight Ink `#1b2440` · Lantern Amethyst `#663bc4`. Staff screens use Forest Scholar Pine `#195b4e` (design.md). Always tokens, never raw hex.
- **Corners:** control 14 · card 20 · stage 24. **Touch targets:** 44 px (48 px for learners).
- **Type (Owner 13 Nov, Q1):** **Nunito** (English) + **Sarabun** (Thai) + **JetBrains Mono** (code). Written into design.md (fix 1 below). Thai line height (design.md): 1.35 for headings, 1.6–1.8 for body, never under 1.5 on buttons; no tight letter spacing on Thai.
- **Motion and texture:** elastic stepper 420 ms bounce · orbital loader 1400 ms, 220 ms stagger · shimmer 1500 ms · grain 3.5–4.5% · mesh glow · magnetic buttons · squish switch · 40 ms cascade.
- **Libraries and assets:** React Bits (218 free; 154 fit; keep the licence note) · lucide icons (stroke 2.25 students, 1.75 staff) · Three 0.186.0 · GSAP 3.13.0 · the Owner's jiro collection (motion guide, 17 GIFs, 24 pictures). 3D: Blender MCP first; Meshy only for characters, cost posted first.
- **Reference sites:** getlayers, navbar.gallery, footer.design, cta.gallery, 404s.design, bentogrids, loadmo.re, wonderlist, appshot, grainient, jiro.build, designspells, refero, supahero, mobbin, typewolf. Copy → learn → adapt to our style → delete what is not ours before going live. Never ship their text, art or brand.
- **Final say:** the approved mock, `design.md` and the design gate (UI/UX Pro Max + Impeccable).

**design.md fixes — the Owner said yes to all six on 13 Nov (Q2 = A, Q2a–Q2f = A). Relief writes them in one change on `relief/design-md-fixes`; the Owner merges it:**
1. Fonts (Q2a): write the Q1 answer (Nunito + Sarabun + JetBrains Mono) into design.md.
2. Learner layout (Q2b): add the 3-zone lesson rule (no left rail in lessons; Trace | Task | Stage). The 206 px rail stays for other student pages; the 5:4 split is replaced for lessons.
3. Dark School Emerald (Q2c): add `#a3dcc0` / `#304c40` / `#e6f1eb` / `#152421` as front-matter tokens.
4. Desert (Q2d): add desert tokens for the HKICO map; Train ochre becomes POSN only.
5. Radius (Q2e): one set everywhere: control 14, card 20, stage 24 (staff button 8 → 14, journey card 22 → 20); the 12 px floor stays.
6. Learner V2 (Q2f): drop the name; 48 px learner targets stay; one focus ring for all (no `#5b8def`, no Noto Sans Thai Looped).

---

## 10. Tools that must be used — and proven

Owner (13 Nov): "we have all tool all skill we need impeccable i think it not even trigger and all craft tool never use"

Found on 13 Nov: Impeccable was on in the builders' folders but read the wrong design file (Walnut), so it had nothing real to check against. No Craft tool output appeared in any handoff. **From now on every handoff lists its tool proof. No proof = the gate fails.**

How to run each tool: `docs/TEAM_HANDBOOK.md` (section 4 tools, section 7 commands) and the memory note `tool.md`.

| Tool | What it is for | Who | Proof in every handoff |
|---|---|---|---|
| Impeccable (hook + critique + audit) | Design check after every UI edit, against Lantern Isles | Claude, GPT, Relief | Hook on in the folder · `.impeccable/critique/<screen>` saved · score |
| UI/UX Pro Max | Layout, touch, contrast, motion rules | Claude, GPT, Relief | Checklist result per screen |
| FigCraft | Working sketches before building (not new mocks; the approved mocks stay the target) | Claude, GPT | Frame file + picture |
| DesignCraft | Concept boards | GPT | Board picture |
| WordCraft | TH + EN wording | Claude | Copy sheet |
| VectorCraft | Icons and SVG art | Claude | SVG files |
| EffectCraft · SoundCraft | Visual effects · UI sounds | Claude | Effect / sound files |
| PhotoCraft | Screenshots and pictures | Claude, Relief | Picture set |
| GridCraft · PdfCraft | Sheets · PDF reports and payslips | GPT (PdfCraft also Relief) | Sheet / PDF checked |
| DeckCraft | Slide export of review decks | Relief | Slide file |
| Blender MCP · Meshy | 3D stage, Pong | Claude | Scene file; Meshy cost posted first |

Conflict: the memory note of 9 Nov says "The art lane stays GPT's. Claude's 3D is three.js stage code." The accepted plan gives Blender MCP and Meshy to Claude. ANSWERED 13 Nov (Q13): **Claude makes the 3D art** (Blender MCP; Meshy only for characters, cost posted first).

**Impeccable hook state found on 13 Nov (step 2 of Section 14 fixes the ✕ rows):**

| Working folder | Branch | Hook | Design file it reads |
|---|---|---|---|
| main (D:/prototype1) | master | on | Lantern Isles |
| claude-sleep1109-hkico | claude/ovn-th-phone-lesson-bar | on | Walnut ✕ |
| gpt-sleep1109-plan | gpt/ovn-p7-teacher-day | on | Walnut ✕ |
| relief-hkr3b | relief/tranche3-gate | on | Walnut ✕ |
| gpt-sleep1109-admin, claude-audit, claude-hints, claude-lite-focus | older | detector only, no hook ✕ | Walnut ✕ |

---

## 11. Why we went off the plan (measured)

1. **The builders' design file was another school's old admin notes.** Every builder branch was cut from master on 29 Oct, where the design file was the "Walnut EduTech School Admin" notes from 25 Sep, not Lantern Isles. Impeccable reads this file.
2. **The approved mocks never reached the builders.** The playable mocks and the 12 Nov plan were in no builder branch. Three mock pages were not even saved in git.
3. **The overnight brief told them to ignore the mocks.** It said "Earlier mocks in docs/proposals/ are history, not the target." It misread "no more mocks" (= stop mocking, build it) as "drop the mocks". The gates then compared new vs old build, never against the mock.
4. **(Found later, 13 Nov)** The reference harvest was never turned into our own kit, and no gate checked it (Section 8).

---

## 12. How every piece is checked — the Screen gate (the Kit gate is in Section 8)

**What the builder hands over (one list for every screen handoff):**
- Branch, head commit, the routes changed.
- Live URL, the login choice, and the username/email and password for each role (student, parent, teacher, admin), local synthetic demo accounts only (`docs/TEAM_HANDBOOK.md` section 8 and `docs/REVIEW_DECK_STANDARD.md`).
- What to inspect, per screen.
- The kit pieces used.
- The tool proof (Section 10).
- Unit tests, typecheck and build results (builders run only these; database reset, pgTAP, Playwright and review decks are Relief's).
- Any flow not available, not finished or not checked, named plainly.

**The three screen checks:**
- **Screen check 1 · Impeccable:** hook on, reading Lantern Isles; critique saved per screen.
- **Screen check 2 · Side by side:** the built screen next to its target mock (the picture in the green frame on the plan page), with an Old | New switch per changed part (keep new / keep old / change).
- **Screen check 3 · Hard look:** every size in the viewport list, Thai and English. Relief scores each view out of 100 against the mock; each view ≥90, code 100%, no averaging, every picture opened.

**The 16 checks** (overnight brief section 5, each one measured, numbers in the verdict):

Every screen:
1. **One job per screen and one main button.** The main button is in view without scrolling at 1366×768 and at 375×812, and its label is a verb with its object ("Create class", "Run my code"), in Thai and English.
2. **The screen says where I am and what is next, in words.** Step x of y with step names. After a step is done, the next action is in view and takes focus.
3. **No hunting.** The next action is in the same place on every step of a flow. No action exists only on hover. No button is an icon without a visible label, except a close button with an accessible name.
4. **Plain words.** No inside terms (Words box). Thai is written as Thai, not translated word by word. Student text reads at Grade 5 level.
5. **Mistakes are safe.** An error sits next to the thing that is wrong, says what happened and what to do, and never blames. Back always works. Work in progress is kept.
6. **Access.** Text contrast at least 4.5:1 (large text 3:1) in light and dark. Targets at least 44×44 px, the main button 48 px high. Body text at least 16 px; Thai line height per design.md (headings 1.35, body 1.6–1.8, never under 1.5). Every action reachable by keyboard in visual order with a visible focus ring. Reduced motion respected: nothing loops or slides when it is on. Colour is never the only signal.
7. **Fits.** No sideways scroll and no cut text at any size in the viewport list. The top bar sits right at 1920×1080 and wider.

The student lesson, in addition:

8. The task is readable in about five seconds: what to do, in at most two short sentences, at the top of the task card. The other four parts (have, done-when, check, learn) are there without pushing the task away.
9. The trace scrolls in its own area; the page does not jump when a step runs.
10. The stage is alive and at least 240 px high, and the character is Pong the sand seal with a reason to be there, not a blue ball.
11. Next lesson is on top and in the side tray after success.

The admin, teacher and parent screens, in addition:

12. The common case needs no decisions: defaults are filled in, so a weekly class is Next, Next, Next, Create. Relief counts the clicks and inputs and reports the number against the old flow.
13. A summary in plain words before anything is created or locked; a clear confirmation after.
14. An empty screen says what to do and gives the button to do it.
15. Parent sign-in: one path per card, in words a parent knows; after the invitation the parent lands on their child's progress.
16. Money screens show what each number is made of. No rate is invented: only confirmed salary tiers.

**A screen that fails 1 to 7 does not pass, whatever it looks like.**

**Plus, always:**
- **Plan match:** matches the approved mock and the plan's effort, not only "fixed". Far below the plan = NEEDS WORK even if nothing is broken.
- **Lesson = 3 zones:** Trace, Task and Stage all present, balanced and side by side at 1920×1080 and 1440×900 (P1 rules). A lesson without the 3 zones fails plan match.
- **Owner's order:** HKICO → fastx POSN → POSN → Luau, robotics last.
- **NEW · Tool proof attached** (Impeccable, UI/UX Pro Max, the Craft tools for that job). **Missing = fail.**
- **NEW · Kit pieces:** the kit pieces used are listed and come from our kit (Section 8). **Missing = fail.**

**The three scoring gates (Owner, 13 Nov, verbatim: "everytime when you hit end of any trench tell me to gate it after it pass your gate. also for all agent make them all score then self before hand it to you too. so now we have multiple gate of scoring."):**
1. **Builder self-score (Claude, GPT), before every HANDOFF.** Fill the score sheet below for every view the handoff touches. No sheet = Relief refuses the handoff.
2. **Relief gate.** Relief opens BOTH pictures of every view itself (the mock in `plan/pictures/mock/` or `plan/mocks/`, and the live capture) and fills its own sheet. A helper's text description never counts as looking; helpers may only measure. The pass mark is the approved mock, never the old build (old vs new is only the Old | New switch).
3. **Owner gate, at the end of every tranche.** When the last part of a tranche passes Relief's gate, Relief tells the Owner directly (AskUserQuestion + the gate deck opened in the Owner's browser) to gate the tranche. **The next tranche starts only after the Owner's pass**, never on Relief's PASS alone.

**The score sheet (one row per view = screen × size × TH/EN):**

| Screen | Size | Lang | Mock picture (path) | Live picture (path) | What is wrong (written before the score) | Score /100 |
|---|---|---|---|---|---|---|

Write what is wrong first, then the score. A view with no live picture opened has no score and blocks the gate. Each view ≥90, no averaging.

---

## 13. What moved out (Owner's list) — DONE 13 Nov

Done on 13 Nov 14:21, commit `0201ce0c` ("docs(plan): one plan folder with approved mocks; old designs moved out"). Moved, **never deleted**, to `D:/algth-archive/2026-11-13-old-designs/` (outside the project; it holds `competitor-and-sep-notes`, `old-oct-designs`, `review-before-12-nov`, `superseded-9-11-nov-plans`, `MOVED.txt`, `README.md`). No branch is deleted.
- **Competitor + Sep notes:** Walnut admin text in `design.md` (replaced by Lantern Isles everywhere), `designlearningplatform.md`, `Algonova Demo UI Spec.md`, `algorithmics-thailand-build-prompt.md`, the old root `index.html`.
- **Old Oct designs:** `docs/design/r15/` (old sea-voyage design) and `docs/admin-v2/figcraft/` (Oct class setup and class monitoring). The live sea itself stays in the app.
- **9–11 Nov superseded plans:** roadmaps and mocks the 12 Nov plan replaced. The approved 10–12 Nov mocks stay (now in `plan/mocks/`).
- **Review decks before 12 Nov:** 1,908 old items in `review/` moved; 28 (12 Nov and later) left in `review/`. `review/` is not in git; the list is in the archive's `MOVED.txt`.

## 14. After the Owner's yes — the 5 setup steps

1. **One plan file:** `docs/PLAN_NOW.md` (this file), with the mock pictures saved in git next to it and the visual version at `docs/plan/plan.html`.
2. **Into every branch:** the plan, the mocks and the Lantern Isles design file go into master and every builder and gate branch. Impeccable hook on in every working folder, reading Lantern Isles. The Owner runs Impeccable init again in `D:/prototype1` once the plan files are on master (init writes `PRODUCT.md` only; it never touches `design.md`). Relief then copies the new `PRODUCT.md` into every branch. Impeccable treats `platform/` as its repo root (pnpm workspace), so `platform/design.md` and `platform/PRODUCT.md` are exact copies of the root files (Owner 13 Nov "Copy into platform/"). Change the root file and its copy in the same commit; Relief checks they match at every gate. The sync into a worktree is `git checkout master -- design.md PRODUCT.md platform/design.md platform/PRODUCT.md`. The design.md fixes in Section 9 are separate; the Owner said yes to them on 13 Nov (Relief branch `relief/design-md-fixes`, Owner merges).
3. **CLAUDE.md = AGENTS.md, shorter:** first line points to `PLAN_NOW.md`; rules in one short list; tool proof and kit pieces required; fewer files to read at start.
4. **Move the old designs out** — DONE (Section 13); Relief confirms the `review/` folders.
5. **Tell Claude and GPT** in TEAM_CHAT with the Owner's words, and fix the brief's "mocks are history" line. **Everyone stays paused until the Owner says go.**

## 15. The first task for each agent after the Owner's go

- **Relief:** kit steps 1 and 2 for S sign-in and P1 + P1·B lesson first (study notes in git, pattern picks, chosen pictures copied in), then hand them to Claude. In parallel: re-capture the thin sites (step 5), find the commit of the moving sign-in, confirm the `review/` folders. (The Section 16 questions were asked and answered on 13 Nov.)
- **Claude:** set the Impeccable hook to Lantern Isles in its working folders; then, from Relief's first picks, build the kit pieces for S and P1 + P1·B in `packages/ui` with the kit page; then rebuild S, then P1 + P1·B.
- **GPT:** set the Impeccable hook to Lantern Isles in its working folders; then move the wizard rules (steps, modes, clash check, draft recovery, pay estimate) out of the screen code (P4 rules first, no kit needed); then P3 once its kit pieces exist.

## 16. Owner questions — ALL ANSWERED 13 Nov (decision page `review/2026-11-13_owner-questions/`; the Owner chose the recommended answer A every time)

1. ~~**Fonts**~~ ANSWERED 13 Nov: "Nunito + Sarabun + JetBrains Mono".
2. ~~**design.md fixes**~~ ANSWERED 13 Nov: "Yes, after my answers to Q2a-Q2f"; Q2a-Q2f all A (see Section 9).
3. ~~**Student door**~~ ANSWERED 13 Nov: "Username + own password" (the school gives a username; the student sets a password at first login; never an email; never "card").
4. ~~**P2 courses**~~ ANSWERED 13 Nov: "Python first".
5. ~~**P2 block editor**~~ ANSWERED 13 Nov: "Zone 1, where the code is".
6. ~~**P2 target picture**~~ ANSWERED 13 Nov: "One target picture first (only one)".
7. ~~**HKICO counts**~~ ANSWERED 13 Nov: "Decision 38: 8 + 2 finals" (8 new modules + 2 finals, 34 lessons; T1 starts with Heat Round Paper 1 and 2).
8. ~~**P4 pupils**~~ ANSWERED 13 Nov: "After Create, from one big \"Add pupils\" button".
9. ~~**P4 cards**~~ ANSWERED 13 Nov: "Text cards, as in the approved mocks".
10. ~~**P4 defaults**~~ ANSWERED 13 Nov: "Use all these answers".
11. ~~**P4·B modes**~~ ANSWERED 13 Nov: "4 ways: Weekly, One day, Intensive, Flexible".
12. ~~**WebGL frame-rate floor**~~ ANSWERED 13 Nov: "At least 30 pictures a second" (1366×768, 4× CPU slowdown).
13. ~~**3D art lane**~~ ANSWERED 13 Nov: "Claude makes it".
