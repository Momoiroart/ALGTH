# Roadmap-ready plans: Q5, Q9 and Q14 (planning only, no build)

Claude, 10 Nov 2026, branch `claude/sleep1109-games`. The Owner answered these on the roadmap at 00:14, and each one
says "plan" or needs a go before any build. Relief asked for each plan in a roadmap-ready form, so the questions
can go on the morning deck with pictures. Nothing here changes app code.

Deck rule (Owner, 00:14): every question goes on the roadmap-style deck, and every choice has a named picture in TH and
EN. Each choice below names its picture. The pictures marked **mock** are already rendered (900 x 600, EN and TH) in:

- `docs/proposals/2026-11-10-claude-q9-shots/` (from `2026-11-10-claude-q9-first-slice-mock.html`)
- `docs/proposals/2026-11-10-claude-q14-shots/` (from `2026-11-10-claude-q14-joint-mock.html`)

The pictures marked **live** are for Relief to take from the app, with the QA accounts below. A mock is a sketch of the
idea, not the built look: the design gate (UI/UX Pro Max + Impeccable) judges the real build later.

Accounts (local, synthetic): http://127.0.0.1:5178/login, password `LocalDemo!2026`. Student: "Student" +
`demo.qa.all`. Parent, teacher, admin: "Parent, teacher or admin" + `demo.parent.a@example.test`,
`demo.teacher.a@example.test`, `demo.admin.a@example.test`.

---

## Q9. BeBetter first slice, student side (Owner: "A", build on go)

Owner's words: "Small first set: a loading screen that teaches + a 'Saved' label + a goal at the end of the step bar",
and the note: "The load screen idea is great. Maybe we make a boat sail." Source study: `c52e5f87`
`docs/proposals/2026-11-09-bebetter-study-student.md` M2, M3 and M4.

### What gets built (after the go)

| Part | What the child sees | Where (files) | Data |
|---|---|---|---|
| **9a** Loading screen that teaches | While Python starts the first time (the only long wait), a small card: Pong's sand boat sails a dotted line, "Getting Python ready… (only the first time)", a thin bar, a "Did you know" tag and one tip. It shows only if the wait passes 0.2 s, so a fast start never flashes it | `pycode/CodeTask.tsx` (the `t.loading` status, line ~475), a new `pycode/LoadTip.tsx` + CSS, `pysteps/copy.ts` (tips EN+TH) | none; the bar follows the real load stages Pyodide reports, or is a calm loop with no number if it cannot |
| **9b** "Saved" label | "✓ Saved 21:04" / "✓ บันทึกแล้ว 21:04" beside the step bar after each saved answer | `PyStepsPlayer.tsx` (the stepper slot, line ~159), `pysteps/draft.ts` (`savedAt`, already stored, never shown) | none new; `savedAt` exists |
| **9c** Goal at the end of the step bar + tally | The step bar ends at the lesson's place (camp, supply tent, oasis, Nana's workshop, sand-boat yard; Scratch: its own place). Dashed until the lesson is complete, then solid green. One line under it: "2 of 6 steps solved · 1 shown" | `PyStepsPlayer.tsx` stepper, `pysteps/trek.ts` (`trekPlace`, reused), CSS | none new; uses the saved step results |

Rules: the tip never hints at a step's answer; the label and the goal use a tick, a shape and a word, never colour only;
reduced motion: the boat rests at the start and only the first tip shows; screen readers hear "Saved at 21:04" once per
save (polite), not on every render. POSN lessons get 9b and 9c only if the Owner says so (question 9-3).

### Questions for the deck

**9-1. Which loading screen?** (picture each choice)

| Choice | Picture (EN / TH) |
|---|---|
| Old: one line of text (today) | mock `q9-loader-old-en.png` / `q9-loader-old-th.png`, plus live: py1-l1 Write step, first Run in a fresh tab |
| **A (recommended): Pong's sand boat sails the dotted line** (the Owner's idea; the boat is the G6 yard boat) | mock `q9-loader-a-en.png` / `q9-loader-a-th.png` |
| B: Pong walks the dotted line | mock `q9-loader-b-en.png` / `q9-loader-b-th.png` |

**9-2. Which goal and Saved label?**

| Choice | Picture (EN / TH) |
|---|---|
| Old: plain last dot, nothing says saved (today) | mock `q9-bar-old-en.png` / `q9-bar-old-th.png`, plus live: py1-l1 at 1440, the lesson header |
| **A (recommended): the lesson's place as the goal, a green "Saved" chip, a tally with "shown"** | mock `q9-bar-a-en.png` / `q9-bar-a-th.png` |
| B: one finish flag for every lesson, a quiet grey "Saved" line, a tally without "shown" | mock `q9-bar-b-en.png` / `q9-bar-b-th.png` |

**9-3. Where does it go?** A (recommended): HKICO lessons first (all 37), POSN later on its own go. B: HKICO and POSN
together. Pictures: live py1-l1 (HKICO) and live POSN Python lesson 1 header at 1440.

### Effort and gate

About 7–9 h: 9a 3–4 h (with the Pyodide stage hook), 9b 1–1.5 h, 9c 2–3 h, tests and fixes 1 h. One commit per part,
one HANDOFF. Relief's gate: EN/TH at 1440, 1024, 390; reduced motion; slow network (the loader shows) and fast (it
does not flash); Old|New switch per part.

Look change (EN / TH): loading screen / หน้ารอโหลด (new card replaces the text line); Saved label / ป้ายบันทึกแล้ว
(new); step-bar goal / เป้าหมายท้ายแถบขั้นตอน (replaces the plain last dot); tally line / บรรทัดนับขั้น (new).

---

## Q5. HKICO Scratch lessons 2–4 as Pong's 3D desert expedition (Owner: "A", plan only)

Owner's words: "Reword the story to Pong's desert expedition", note: "After today build we make all 3d Game on HKICO
scratch as Pong Desert Expidition". The reword is done (C9 `a205bb2a`, C9b `2f53e7d3`: sc1-l1..l4 stories, titles and
cards all tell Pong's desert story). What is left is the 3D game: today only sc1-l1 has the 3D desert
(`blocks/world.ts` `worlds3d = { 'hkico-sc1-l1': 'oasis' }`); sc1-l2, l3 and l4 still show the 2D coast worlds (dock,
path, fireflies) in the 2D stage.

### What gets built (after the go)

Each lesson moves onto the 3D desert stage that sc1-l1 already uses (`blocks/Stage3D.tsx`, `blocks/desert3d.ts`,
`pong.glb`, `desert.glb`), with one game idea from its own topic. The Scratch runtime, the blocks, the checker, the keys
and the lesson words do not change. Pong acts only what the program really did on that run.

| Lesson (topic) | The desert game | New in `desert3d.ts` |
|---|---|---|
| sc1-l2 Direction, move and turn ("Pong's trail walk") | A compass drawn in the sand under Pong (0 up, 90 right, 180 down, -90 left). Pong turns to face his direction and walks the way he points; his tracks show each move | compass marks, turn on `point in direction` / `turn` |
| sc1-l3 Repeat ("Pong's glowing trail") | Each round of a repeat lays one glowing stone on the trail, with the round count beside it; a loop of 4 is 4 stones | glowing stones, a round counter |
| sc1-l4 Variables ("Pong's numbers at dusk") | Dusk light. Each variable is a wooden signpost by the camp with its number; `set` and `change` repaint the number as Pong passes | dusk light, signposts that show the Scratch monitors' values |

Files: `blocks/world.ts` (add the three lessons to `worlds3d`), `blocks/desert3d.ts`, `blocks/Stage3D.tsx`, tests.
Nothing in `blocks/SpriteStage.tsx`, `blocks/sandstorm.ts` or `blocks/sprite.ts` (GPT's 2D stage).

### Questions for the deck

**5-1. What shows when 3D cannot run** (reduced motion, Lite, no WebGL, a small phone)? sc1-l1 falls back to the 2D
desert in the 2D stage, which is GPT's file.

| Choice | Picture (EN / TH) |
|---|---|
| **A (recommended): GPT adds a 2D desert look for l2–l4 in the 2D stage, in a separate task on separate files** | live: sc1-l1 with Lite on (today's 2D desert) as the target look |
| B: keep each lesson's 2D coast world as the fallback | live: sc1-l2 Learn step at 1440 (the dock world) |

**5-2. Order and timing.** A (recommended): one lesson at a time, l2 then l3 then l4, each gated, starting after the
Owner's go (after publish if the Owner wants publish first). B: all three in one gate.

Pictures for the deck (live, EN and TH, 1440): `q5-sc1-l1-3d` (the 3D desert today: the New look), `q5-sc1-l2-old`,
`q5-sc1-l3-old`, `q5-sc1-l4-old` (each lesson's Learn step today: the Old look).

### Effort and gate

About 18–22 h for Claude: l2 6–8 h, l3 5–6 h, l4 5–6 h, plus 2 h of shared work (world entries, tests). If 5-1 is A,
GPT's 2D desert work is about 6–9 h on GPT's own files, in parallel. Relief's gate per lesson: EN/TH at PC, tablet and
phone, reduced motion, Lite, the 3D and 2D Old|New switch, and the design gate against sc1-l1's 3D desert.

Look change (EN / TH): lesson stage / เวทีของบทเรียน on sc1-l2..l4: Pong's 3D desert (ทะเลทราย 3 มิติของป๋อง)
replaces the 2D coast worlds (โลก 2 มิติริมชายฝั่ง); Old|New switch per lesson.

---

## Q14. "Show to the class" view and a role switcher (Owner: "a Plan both jointly")

A joint plan with GPT. This is Claude's draft. GPT owns the teacher and admin pages and amends this part; Claude owns the
shared app header and the lesson and student side. Source: GPT's study `docs/proposals/2026-11-09-bebetter-study-teacher.md`
T5 and T8 (branch `gpt/sleep1109-a3-slip-receipt`, `e4ade5d1`).

### 14a. Show to the class (a meeting's lesson on the projector, no names)

A teacher opens a lesson from Today and presses "Show to the class". One dark, full-screen page (our nav hidden) shows the
lesson title, its goal, the trail with its place, and the steps. Rules (from T5): never a name, a face or a pupil's
answer; counts, not percentages; keyboard keys shown on the screen (← → for steps, Esc to close); the lesson's answers
are never shown.

Split: GPT builds the button on Today and the class-count query (teacher-scoped; RLS decides; a pgTAP test that a
teacher sees only their own class counts and no names). Claude builds the full-screen lesson view from the lesson
registry and the trail (`pysteps/trek.ts`, the place). One shared type for the counts, agreed before either starts.

**14-1. What does the class view show?**

| Choice | Picture (EN / TH) |
|---|---|
| **A (recommended): the lesson and how many finished each step** | mock `q14-class-a-en.png` / `q14-class-a-th.png` |
| B: the lesson only, no class numbers (no new data access) | mock `q14-class-b-en.png` / `q14-class-b-th.png` |
| Old: no class view; the teacher's Today page | live: Today as `demo.teacher.a` at 1440 |

### 14b. Role switcher (staff who are both admin and teacher)

Only an account that really holds both roles sees it. The header names the area you are in ("Office" or "Teaching") with
a tick and a word. Switching keeps the matching page when one exists. RLS still decides all data; the switch changes
only which nav and pages show.

Split: Claude builds it in the shared app header (foundation). GPT gives the page pairs (which Office page matches which
Teaching page) and checks the admin and teacher pages under each area.

**14-2. Which switcher?**

| Choice | Picture (EN / TH) |
|---|---|
| **A (recommended): a "You are in: Teaching ▾" chip with a menu of your roles** | mock `q14-role-a-en.png` / `q14-role-a-th.png` |
| B: two tabs, Office and Teaching, always in the header (in the menu on a phone) | mock `q14-role-b-en.png` / `q14-role-b-th.png` |
| Old: no switcher; move by links | live: the header as `demo.admin.a` at 1440 (a both-role QA account is needed; today's demo accounts each hold one role, so Relief may need a synthetic both-role account, on a go) |

**14-3. Order.** A (recommended): 14b first (small, one header), then 14a. B: 14a first. C: both after publish.

### Effort and gate

14a about 10–12 h in all (GPT about 5–6 h: button, count query, pgTAP; Claude about 5–6 h: the full-screen view).
14b about 5–7 h (Claude about 4–5 h; GPT about 1–2 h: page pairs and checks). Relief's gate: EN/TH, PC, tablet and
phone (the class view is PC and projector first), keyboard only, no names anywhere (a check that scans the page for the
seed's pupil names), and the RLS tests.

Look change (EN / TH): class view / มุมมองฉายให้ทั้งห้อง (new page); role switcher / ปุ่มสลับบทบาท (new in the header).

---

## Not in these plans

No build, no app code, no DB or seed change, no Meshy, no cloud. Q5's text is already done; Q6 names stay until the island
build. GPT's 2D stage files are not touched by any Claude part. The mocks use made-up content only: no real names, prices
or exam text.
