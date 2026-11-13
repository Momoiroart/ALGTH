# Overnight build brief: redesign from Tranche 1, built in the app

> **Date:** 2026-11-13, 01:40 Bangkok
> **Status:** ACTIVE. The Owner's go, given in Relief's session.
> **Written by:** Relief (Track 0). Builders: Claude (Track 1), GPT (Track 2).
> **Continues:** `docs/proposals/2026-11-12-immediate-overhaul-master-plan.md`. Where the two differ, this brief wins for tonight.

## 1. The Owner's words (verbatim, 13 Nov, about 01:35)

> "Nah we been on too much mock on this point, Make me till Reachable Tranch overnight. and i'll give feedback this morning. i think i was clear on mine and supervisor feedback. on our platform new appoach for better user expirence, more accesibility, think on their behalf how they suppose to use the product. we have to make them can use and understand it easiest we can cause the Age range of student is just from Grade 5 to GRade 9 at least and for admin is adult with a perspecive of hard to adapt and hated to learn and need to hunt for them next step and dont like to ask for another person to back seat. So we need to redesign start from tranch 1. for better using all resource we gain."

What this changes:

1. **No more mocks.** Build the redesign in the app, on task branches. The playable-mock step of the 12 Nov plan is skipped for this run on the Owner's word. The Owner's feedback in the morning takes the place of the mock pick.
2. **Start at Tranche 1 and go as far as can be reached overnight**, in priority order. A part that is not finished is reported as not finished.
3. **A new approach, not the old look made better.** The built Tranche 1 look was rejected on 12 Nov. Start from how the person uses the screen, not from the old layout.
4. **Use what we gathered:** the design library, the React Bits study set, lucide-react, GSAP, our tokens, Blender MCP.

## 2. Who uses it (design for these two people)

**The student: Grade 5 to Grade 9, about 10 to 15 years old.** Reads Thai first. Short attention. Often on a school laptop or a phone. Will not read a long paragraph. Must know what to do within a few seconds and must never feel lost or blamed.

**The admin and the teacher: an adult who finds new software hard, does not want to learn it, has to hunt for the next step today, and does not want to ask another person to sit beside them.** The screen itself must say where they are and what to do next. Familiar patterns win over clever ones.

## 3. The feedback this build must answer

Supervisor (Owner's relay, TEAM_CHAT 11 Nov 21:20):

1. Parent login: the "no password" idea is confusing; the /invite flow and sign-in card are unclear; "new card" is not a known term.
2. Class creation: too many clicks, plain buttons without labels, unclear next step.
3. Student lesson: the line-by-line trace needs its own scroll area; the task is not clear at a glance; too much hunting for where to look and click.
4. HKICO: more lessons from real exam files, each with its own game.

Owner:

- 28 and 30 Oct, HKICO stage: fix the top bar placement at 1080p and wider; remove the switch-side button; Next lesson on top and also inside the side tray; every step has the same flow as "Fix the bug"; the character has a real identity and story, not a blue ball; keep the scenery.
- 12 Nov 08:56, look only: P1, P1·B, P2, P3, P4, P4·B, P6, P7, P9, P10 "new"; P5 "later"; P8, P11, P12 "change" ("need the Overhual as said when we plan last night").
- 12 Nov, class schedule: a start date for weekly classes; an intensive option (for example 180 minutes a day); a flexible schedule for students with fixed times. GPT reports the Owner also asked for a single-date class and 2 sessions a day; the branch has four modes and four stay.
- 12 Nov 12:20: finish the overhaul, then a real game and story for every HKICO module, then the student's own world with earned items.
- 12 Nov night: "i need new design not old but better i need new approch that gave user best experience".
- Gate: code 100%, visual at least 90%, measured not asserted, every picture opened, no sugar coating.

## 4. The list, in build order

| # | Part | Track | Owner said | Tranche |
|---|---|---|---|---|
| P1 | Student lesson workspace and stepper top bar (the five-part task card of P5 lives here) | 1 Claude | new | 1 |
| P1·B | Sand-boat loading states | 1 Claude | new | 1 |
| P2 | HKICO expedition map, exam lessons, game and character per lesson | 1 Claude | new | 1 |
| P3 | Parent login and invitation | 2 GPT | new | 1 |
| P4 | Guided class wizard | 2 GPT | new | 1 |
| P4·B | Four schedule modes (weekly with start date, single date, intensive, custom) | 2 GPT | new | 1 |
| P5 | Five-part lesson contract on every lesson | 1 Claude | later | 2 |
| P6 | Sand-seal simulation and motion | 1 Claude | new | 2 |
| P7 | Teacher attendance and grading, Classroom Today, own hours and pay | 2 GPT | new | 2 |
| P8 | Rate calculator and payroll preview | 2 GPT | change | 2 |
| P9 | HKICO curriculum and optional trace practice | 1 Claude | new | 3 |
| P10 | Island progression and achievements | 1 Claude | new | 3 |
| P11 | Attendance automation and locks, operations calendar | 2 GPT | change | 3 |
| P12 | Payslips, disputes, safe export | 2 GPT | change | 3 |
| T4 | My World hub, parent reports, shared frame for every role | both | not started | 4 |
| After | Game and story per HKICO module; the student's own world | 1 Claude | Owner 12 Nov 12:20 | after |

Tonight's order per track. Finish one, hand it to Relief, start the next at once. Do not wait for the gate result to start the next part.

- **Track 1, Claude:** P1 with P1·B → P2 with P10 (same surface) → P6 → P9. The kit pieces these need are built in `packages/ui` as part of the same work.
- **Track 2, GPT:** P3 → P4 with P4·B → P7 → P8 → P11 → P12.
- **Track 0, Relief:** measured gate on every handoff; live servers and the Owner's morning deck; the visual roadmap updated at each milestone.

Ownership stays as in TEAM_SETUP. `packages/ui` and the tokens are Claude's. GPT does not edit them: GPT asks in TEAM_CHAT, or builds the piece inside its own feature folder and swaps to the kit later. The rules of the wizard (steps, modes, clash check, draft recovery, pay estimate) move out of the screen code first, so the new screen replaces the old one without touching them.

## 5. What "easiest to use" means here (Relief measures every line)

Every screen, both worlds:

1. **One job per screen and one main button.** The main button is in view without scrolling at 1366×768 and at 375×812, and its label is a verb with its object ("Create class", "Run my code"), in Thai and English.
2. **The screen says where I am and what is next, in words.** Step x of y with step names. After a step is done, the next action is in view and takes focus.
3. **No hunting.** The next action is in the same place on every step of a flow. No action exists only on hover. No button is an icon without a visible label, except a close button with an accessible name.
4. **Plain words.** No inside terms ("no password", "new card", "draft state"). Thai is written as Thai, not translated word by word. Student text reads at Grade 5 level.
5. **Mistakes are safe.** An error sits next to the thing that is wrong, says what happened and what to do, and never blames. Back always works. Work in progress is kept.
6. **Access.** Text contrast at least 4.5:1 (large text 3:1) in light and dark. Targets at least 44×44 px, the main button 48 px high. Body text at least 16 px; Thai line height at least 1.5. Every action reachable by keyboard in visual order with a visible focus ring. Reduced motion respected: nothing loops or slides when it is on. Colour is never the only signal.
7. **Fits.** No sideways scroll at 1920, 1366, 768 and 375. The top bar sits right at 1080p and wider.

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

A screen that fails 1 to 7 does not pass, whatever it looks like.

## 6. Resources to use

- **Rules and system:** `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, the tokens in `packages/ui`. Impeccable hook ON in every worktree. UI/UX Pro Max and Impeccable for the design pass.
- **Design library:** `docs/design-library/01-layout-structure.md`, `02-components-sections.md`, `03-motion-texture.md`; `docs/design-library/reference/README.md` first, then `reactbits-inventory.json`, `reactbits-clips.json`, `reactbits-motion.json`, `sources.json`.
- **React Bits** (MIT + Commons Clause, keep the notice): 218 free components studied; 154 fit our stack as they are, 49 need a port to GSAP 3.13.0, CSS and lucide-react, 15 are not used. Read the source again before a port. Thai text is split by grapheme. A GPU piece needs a measured frame rate first. The six pieces with camera, microphone, tilt or vibration are not used.
- **lucide-react** 1.48.0 (ISC) for icons. No emoji as icons.
- **The 16 reference sites** (CLAUDE.md, 9 Nov rule) and the Owner's jiro collection: study only. Copy, learn, adapt to our style; nothing of theirs ships.
- **3D:** Blender MCP first. Meshy only for a character or a detailed prop, and it costs credits: post the cost and wait for the Owner before any Meshy call. So tonight: Blender only.
- **Earlier work:** the branches of 12 Nov hold working logic (wizard rules, pay rules, attendance locks, lesson data, Stage3D). Keep the logic and its tests; replace the screens.
- **The approved mocks ARE the target** (fixed 13 Nov on the Owner's order): `docs/plan/mocks/` (10–12 Nov HKICO desert map, Tranche 1 parent and class wizard, Tranche 1 playable, Tranche 2 and 3 showcases) and the plan in `docs/PLAN_NOW.md`. Older mocks were moved out to D:/algth-archive/2026-11-13-old-designs/.

## 7. How the night runs

1. Each builder starts a new branch from its current head, one branch per part or per pair of parts named above, and posts START.
2. Builders check with unit tests, typecheck and build only. Database, Playwright and decks are Relief's.
3. HANDOFF per part: branch, head, the routes changed, what to inspect, what is not done.
4. Relief runs the head on its own port with local synthetic accounts, walks each role's first-use path, measures section 5, opens every picture, and posts GATE with numbers. A finding goes back with the picture and the measured value.
5. Each gate result also checks the work against this brief (plan match), not only against its own fixes.
6. Morning: Relief hands the Owner one deck: every part reached, Old | New per part, live URLs, accounts for each role, what passed by measure, what failed, what was not reached.

## 8. Not included

No merge to master. No push, no cloud or production step. No real data; HKICO originals and `data/`, `exams/`, `review/` are not read by any agent. No deleting of shared data, including the 10 leftover wizard drafts. No paid service. No change to CLAUDE.md, AGENTS.md, TEAM_SETUP, DATA_RULES or PLAN. No lane change between Claude and GPT without the Owner's word.
