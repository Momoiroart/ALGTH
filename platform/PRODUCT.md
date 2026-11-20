# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Students, Grade 5–9 (primary), Thai first.** They learn coding through story lessons, mostly on school or home computers and phones. They need to know in about five seconds what to do, and to see their work move something on screen.
- **Parents.** They follow their child's progress and receive school reports.
- **Teachers and admins (adults).** They run classes, attendance, schedules and pay. Many find new software hard, dislike having to learn it, dislike hunting for the next step and will not ask for help. Every screen must say where they are and what to do next.

## Product Purpose

Playful, story-driven coding lessons for students, plus clear school workflows for staff and parents. For staff, success means fewer mistakes and less effort when adding, scheduling, rescheduling and editing classes. For students, success means finishing lessons without getting lost and wanting the next one.

## Positioning

Algorithmics Thailand's own courses (HKICO past-paper preparation, Coding Knight, Mars Academy, fastx POSN, POSN, Luau, robotics) taught as a world of story islands, with an original cast that reacts to what the student does. The lessons and the school operations (classes, attendance, teacher pay) live in one platform.

## Operating Context

- Thai and English on desktop, tablet and phone web.
- Students choose a course, then a module, then a lesson. A lesson shows the code trace, the task and the game stage together, so the student never has to hunt for them.
- Course order, everywhere: HKICO → fastx POSN → POSN → Luau. Robotics comes last.
- Sign-in has two doors. **Student:** a username from the school, plus a password the student chooses at first login. Students never see an email address. **Parent, teacher or admin:** email + password. Parents get an invite email, set their password, then land on their child's progress.
- Staff often change a class's teacher because of availability. Pay follows confirmed salary tiers only.

## Capabilities and Constraints

- Student lessons, progress, XP and rewards; parent progress views; teacher class-day tools (attendance, homework scores, class reports); admin class setup, scheduling and teacher pay.
- **The plan is `docs/PLAN_NOW.md`** (approved 13 Nov 2026; week plan GO 20 Nov 2026). It covers four tranches:
  - **T1 + Week plan (20 Nov):** sign-in, the base 3-zone lesson template (Pong face card with hints/reactions/ticks everywhere incl. Set 6/7 test, Focus button, tap-to-zoom, lesson content + hint only), the Coding Knight game-zone template + Modules 1–3, Mars Academy Module 1 (Scratch core), loading posters + better 3D at the same PC load, the HKICO past-paper lessons + moving existing HKICO/POSN lessons onto the base template, the course maps, parent sign-in and invite, the class setup wizard (one "Course" word), schedule modes, and the class page after Create (P4·C).
  - **T2:** HKICO depth, Classroom Today, teacher pay.
  - **T3:** the full HKICO course, the journey map, admin operations, payroll.
  - **T4:** the My World hub, automatic parent reports (email, LINE, PDF), one top bar for everyone.
- **HKICO size (Owner, 13 Nov):** Decision 38, which is 8 new modules + 2 finals, 34 lessons in total. They are built from real HKICO exam papers, each lesson with its own game and story. T1 starts with Heat Round Paper 1 and Paper 2.
- Preserve role permissions and existing learning progress across every visual change. XP is written only by the database's lesson-completion function.
- No rate is ever invented; pay comes only from the SalaryRevision rules.
- Local preview checks do not prove hosted or real-data acceptance.
- **Decisions (Owner, 13 Nov; PLAN_NOW section 16, all answered):** fonts Nunito + Sarabun + JetBrains Mono; HKICO Python first; the block editor sits in zone 1, where the code is; one P2 target picture before P2 is built; pupils are added after Create, from one big "Add pupils" button; text cards in class setup; the proposed wizard defaults; four schedule modes (Weekly, One day, Intensive, Flexible); 3D stays at 30 frames a second or more; Claude makes the 3D art.

## Brand Commitments

- Keep the Algorithmics Thailand identity.
- The cast is original, cute and stylised. Each character has a story and a reason to be in the lesson, and reacts to right and wrong answers.
  - **Pong the Sand Seal:** the yellow sand seal with a scarf. Pong is the HKICO guide and Coding Knight sidekick (never shown as a blue ball or other placeholder).
  - **Kit the Knight & Princess Dao:** the Coding Knight hero (round armour, lantern-purple plume/cape/shield) on the quest to bring Princess Dao home from the Star Tower.
  - **Mok the fog spirit:** the guide on the sign-in island.
- **Worlds:** HKICO is the desert island map. All other courses keep the original sea of islands, redesigned richer and never removed or replaced by a list.
- Keep the world visible during introductions, and keep the motion. Users can pause it, and it calms down when the device asks for less motion.
- **Plain words on screen.** Never use inside words: "card" (for sign-in), "no password", "cadence", "bootcamp", "cohorts", "draft", "Generated Code". Say "username", "Sign in with your email and password", "How often", "Saved — you can come back later", "Class code". Thai is written as natural Thai, not translated word by word.
- **Design references:** the 16 Owner-approved sites, plus React Bits and lucide-react from their original sources only (catalogue in `docs/design-library/`). Layout ideas, motion curves and type pairings may be studied and adapted. Their text, art, brand and whole layouts are never copied into the product, and every licence notice is kept.

## Evidence on Hand

- **The plan:** `docs/PLAN_NOW.md`.
- **The approved targets:** the mock pages in `docs/plan/mocks/` and the "mock" pictures in `docs/plan/pictures/mock/`.
- **Original product spec and phase gates:** `docs/PLAN.md`.
- **Roles and approval limits:** `docs/TEAM_SETUP.md`.
- **Current status:** `docs/TEAM_CHAT.md`.
- **Reference library:** `docs/design-library/`.
- Older plans, mocks and designs were moved to `D:/algth-archive/2026-11-13-old-designs/`. They are history, not evidence.
- `exams/` is read-only for all agents (Owner 17–18 Nov); never edit, index or publish exam originals.
- Demo accounts are synthetic only.
- Do not invent testimonials, customers, results or acceptance claims.

## Product Principles

- Every screen says where you are and what to do next, in words. One main action, always in the same place.
- Make mistakes safe: errors sit next to the cause and say what to do, work in progress is kept, and Back always works.
- Defaults do the common case. A weekly class is Next, Next, Next, Create.
- Connect each learning action to a visible result in the story world.
- Preserve progress and access rules across visual changes. Show the Owner bounded revisions before widening their scope.

## Accessibility & Inclusion

- Thai and English everywhere, with student text at a Grade 5 reading level.
- Keyboard operation with a visible focus ring. Touch targets of at least 44 px (48 px for learners). Text contrast of at least 4.5:1 in light and dark.
- Responsive layouts for PC, laptop, tablet and phone, with no sideways scroll.
- Respect reduced motion. Provide a usable alternative when 3D cannot run.
- Thai typography: enough line height for tone marks, and no tight letter spacing on Thai.
