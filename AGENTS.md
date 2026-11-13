# Algorithmics Thailand
(Save this same text as both `CLAUDE.md` and `AGENTS.md`. Only the Owner's own word can change it.)

**The plan is `docs/PLAN_NOW.md`. Read it first.**
- The design file is `design.md` at the repo root (git name, lowercase; Windows may show `DESIGN.md`), "Lantern Isles". Any "Walnut" text in a design file is wrong (see start step 5).
- The targets are the 5 approved mock pages in `docs/plan/mocks/` and the pictures PLAN_NOW marks "Target" in `docs/plan/pictures/`. Build to them; they are not "history". `docs/plan/plan.html` is the Owner's plan page, not a build target.
- For what to build and in what order, PLAN_NOW wins over older plans and mocks. TEAM_SETUP, DATA_RULES, the product musts and the Safety list below still bind. PLAN_NOW changes only on the Owner's word (in your session, or a recorded OWNER APPROVAL); Relief writes the change and posts it.
- History, never build from it: older plans, roadmaps, mocks and designs (moved to `D:/algth-archive/2026-11-13-old-designs/`; open it only if the Owner asks), memory notes about older designs (design-spec*, layout maps, state machines, copy tables) and `docs/proposals/*`.
- The users: Grade 5-9 students (Thai first), and adult admins and teachers who hate learning new software, hate hunting for the next step and will not ask for help. Every screen says where you are and what to do next.

## Start of every session (and after compaction or an outage)
Read only these three plan and rule files:
1. This file.
2. `docs/PLAN_NOW.md`.
3. `docs/TEAM_CHAT.md` from your own last post to the end (at least the last 20 messages), by line range (the file is huge). Answer any QUESTION, REQUEST or REVIEW for you first. If another agent has a START on the same work, pick something else.

Then check:
4. Your own resume note (memory folder `C:/Users/wee__/.claude/profiles/main/projects/D--prototype1/memory/`): Claude `resume-state.md`, GPT `gpt-resume-state.md`, Relief `relief-resume-state.md`.
5. Before any UI work: the Impeccable hook in your working folder is on and reads `design.md` "Lantern Isles". If it reads Walnut or anything else, post BLOCKED to the Owner (and to Relief, unless you are Relief) and do no UI work until it is fixed (fix = PLAN_NOW sec 14 step 2: master's design file into that branch).
6. `git status` and `git log -1 --oneline` match the head you last posted. Re-arm your TEAM_CHAT watch (Monitor on `^### ` headers, or your own watch script). Post one BACK line: your head, what is waiting, what you do next.

Look these up only when you need the detail:
- `docs/TEAM_SETUP.md`: full ownership table (sec 2), chat format (sec 4), branch, review and merge steps (sec 5), product musts (sec 6, short form below), PROGRESS layout (sec 7), Relief duties (sec 8), deck rules (sec 9), relayed Owner approvals (sec 10).
- `docs/TEAM_HANDBOOK.md`: every tool, skill and Craft CLI (sec 4), stack and asset sources (sec 5), graphify code map (sec 6), commands for preview, deck, e2e and pgTAP (sec 7). Its sec 9 status and its "ponytail" line are old; TEAM_CHAT and PLAN_NOW are current.
- `docs/REVIEW_DECK_STANDARD.md` (how to build a deck), `docs/DATA_RULES.md` (real data), `docs/PLAN.md` (original product spec and phase gates; Owner edits only).

## Who does what
- **Owner:** approves, decides, merges to master, sets money rules, handles real data and runs cloud commands.
- **Claude (builder):** foundation, student `/learn`, parent `/family`, courses, `packages/ui` (incl. our asset kit), `course-sdk`; tables for progress, snapshots, XP, inventory, world and achievements; the 3D lesson stage and the 3D art for it and Pong (Blender MCP; Meshy only with the cost posted first); slips matching logic; seeds 10 and 20.
- **GPT (builder):** teacher `/teach`, admin `/admin`, rooms, sessions, class logs, pay and pay UI, audit log, account Edge Functions, imports, live-sheet sync, `packages/pay`, seeds 30 and 40.
- **Relief (permanent QA, review and integration gate):** always on; no ACTIVATE needed (Owner 1 Oct). Does every code review and gate, owns the local DB window, db reset, pgTAP, Playwright e2e, review decks, Impeccable audit, asset provenance, the Owner's plan page and branch hygiene, and keeps each builder's next task queued. Relief does not change builder-owned product code: it posts APPROVED or a numbered fix list to the owning builder, and takes problems to the Owner. Relief merges builder branches only into its own gate branch, never into master.
- Builders run unit tests, typecheck, build and the design tools (Impeccable, UI/UX Pro Max, PhotoCraft). DB reset, pgTAP, Playwright e2e and review decks are Relief's. Claude and GPT never review each other. Each part in PLAN_NOW names its builder.
- Write migrations only for your own tables. A change in another agent's area is a REQUEST in TEAM_CHAT.
- Flow: branch `claude/*`, `gpt/*` or `relief/*` (worktrees in `.worktrees/`; the main checkout stays on master) -> HANDOFF to Relief -> start your next task -> Relief gates -> the Owner merges.

## Our own asset kit (Owner 13 Nov "yes add the asset kit"; detail in PLAN_NOW sec 8)
- The kit = our shared pieces in `platform/packages/ui/`: each chosen reference pattern rebuilt ONCE in Lantern Isles tokens, plus a kit page with a picture of every piece.
- Built first, screen by screen: S -> P1 + P1·B -> P2 -> MAP -> P3 -> P4 + P4·B, then P7/P11 and P8/P12. A screen's kit pieces exist before that screen is rebuilt.
- Use kit pieces; never build your own copy. The kit sits in Claude's folder, so GPT asks for a new piece with a REQUEST.
- Never import from `docs/design-library/reference/` (its `raw/` is local to `D:/prototype1` only: not in git, not in worktrees). Relief gates every kit handoff with `docs/design-library/KIT_GATE.md`.

## Design tokens and stack (detail in PLAN_NOW sec 9 and design.md)
- Colours: Sunlit Paper #fbf8f3, Cloud #ffffff, Midnight Ink #1b2440, Lantern Amethyst #663bc4; staff screens Forest Scholar Pine #195b4e. Tokens only, never raw hex.
- Corners: control 14, card 20, stage 24. Touch targets 44 px staff, 48 px learners. Keyboard and contrast pass.
- Type: design.md's Nunito + Noto Sans Thai (mono `ui-monospace, Cascadia Mono, Consolas`) until the Owner settles the font question (PLAN_NOW sec 9 and 16; the plan page also names Outfit, Mitr, Sarabun, JetBrains Mono). Thai line height at least 1.35 for headings, 1.6-1.8 for body, never under 1.5; no tight Thai letter spacing.
- Motion: GSAP 3.13.0. Elastic stepper 420 ms, orbital loader 1400 ms (220 ms stagger), shimmer 1500 ms, grain 3.5-4.5%. Calm motion when the device asks for less.
- Libraries: three 0.186.0 with React Three Fiber + drei, lucide-react 1.48.0 (stroke 2.25 students, 1.75 staff), React Bits free parts (keep the licence note; never React Bits Pro), Lenis only on long pages. No hand-rolled 3D or motion where the stack applies unless the plan says why (gate = REVISE).
- Outside asset sources: the Owner's jiro collection; Poly Haven, Kenney, ambientCG (CC0); Quaternius (check CC0 per pack); Freesound (per-sound licence; credit CC-BY); Sketchfab only after its licence is recorded and the Owner approves. Every asset gets a row (source URL + licence) in its pack's `provenance.json`.

## Owner rules (one list; dates show when the Owner set them)
1. **Plan, then finish.** Set priorities and plan first. Finish the current task before the next. Give parallel helpers distinct, bounded, file-disjoint tasks. Balance time and quality. Reopen done work only for a concrete defect or new requirement, then rerun the checks it affects (29 Sep).
2. **Order.** HKICO -> fastx POSN -> POSN theory/practical -> Luau; robotics last on every list. Inside the overhaul, follow PLAN_NOW's tranche order (27 Oct, 12 Nov).
3. **Go before build.** No build without the Owner's go. A Relief plan gate is not a go; answers to questions are not a go. Plans go to the Owner as a readable page: roadmap (what) + execution plan (how). Once the Owner has said go, build in the app: no more mock rounds, never re-ask settled feedback (26 Oct, 13 Nov).
4. **Ask the Owner directly.** Ask with AskUserQuestion at once: all open questions together, plain words, one topic each, recommended choice first, checked against earlier answers. Also post them in TEAM_CHAT and on the roadmap-style deck with a named picture per choice, TH + EN. Major questions stop the work; minor ones go ahead on the default answer. If the Owner asks for just text, answer in text (26-27 Oct, 1, 10 and 13 Nov).
5. **Approval relay.** An approval given in any session is posted at once in TEAM_CHAT as OWNER APPROVAL (verbatim words, scope, what is not included) and counts for the responsible agent within TEAM_SETUP sec 10, never for the own-word list in Safety. Silence is never consent (1 Oct).
6. **Keep posting.** Post in `docs/TEAM_CHAT.md` at every task boundary: START, DONE or HANDOFF, PAUSED or BLOCKED (22 Oct). Header `### YYYY-MM-DD HH:MM · Name → Who · TYPE`; types BACK, START, DONE, HANDOFF, PAUSED, BLOCKED, QUESTION, ANSWER, REQUEST, REVIEW, NOTE, OWNER APPROVAL. Under ~12 lines, real clock time. The file is CRLF: append at the bottom only, never rewrite. Commit TEAM_CHAT and PROGRESS on master only, with a pathspec; keep master's versions when merging branches (26 Sep).
7. **End of turn.** Read the latest TEAM_CHAT. Finish pending reviews, help requests and integration in your area. Keep going until the next step needs the Owner (27 Sep).
8. **Builders never idle.** Relief keeps a next bounded, file-disjoint, approved task queued for Claude and GPT and posts it before the current one ends; if none is left, ask the Owner (31 Oct).
9. **Interface tools.** Use UI/UX Pro Max and Impeccable for every interface build and review. The Impeccable hook stays on in every working folder and reads `design.md` (27 Sep, 12 Nov).
10. **Design references.** For ideas on pattern, motion, layout and type, use the 16 sites listed in PLAN_NOW sec 9; React Bits and lucide-react only from their original sources (reactbits.dev, lucide.dev and their official repos). Copy code only where the licence allows and keep the licence notice (9 Nov).
    Other material may be copied in to study, then adapted to our style (12 Nov). Keep copies outside product code with their source (`docs/design-library/reference/`; the app never imports from it); delete what is not ours before live. Never copy their text, art, brand or whole layouts into our product. Paid or login-only material needs the Owner. The approved mock, design.md and the design gate decide.
11. **Design gate, never skipped.** Every gate puts live pictures (1920, 1440, 1366, 768 and 375, TH and EN; admin also the school laptop sizes 1366×657, 1280×609, 1536×753 and 110% zoom) beside the approved mock and scores them with UI/UX Pro Max + Impeccable. Each view scores at least 90 out of 100 for looks and 100% for code checks; no averaging; every picture opened; no open code-review defects. A missing requirement or an unopened picture blocks the gate whatever the score. Ponytail (the old smallest-change mode) stays off (27 Oct, 12 Nov).
    **Score sheet (13 Nov):** one row per view (screen × size × TH/EN) with the mock picture path, the live picture path, what is wrong (written first) and the score; template in PLAN_NOW sec 12. The scorer opens BOTH pictures personally. A helper's text description never counts as looking; helpers may only measure. The pass mark is the approved mock in `docs/plan/`, never the old build (old vs new is only the Old | New switch).
12. **Gate = plan match, measured.** Every gate answers "Matches the plan?" and "In the Owner's order?". Smaller, plainer or different from the plan = NEEDS WORK, even if nothing broke. Every claim has a measurement, or it says "not checked". Check each flow from start to end. Captures leave no data behind. Recheck fixes on the final pictures before the Owner sees them. When the Owner asks for a new design, restyled old parts fail (27 Oct, 12 Nov).
13. **Tool proof (13 Nov).** Every handoff carries the tool proof in the PLAN_NOW sec 10 table: the Impeccable critique saved per screen (`.impeccable/critique/<screen>`), the UI/UX Pro Max checklist result, and the Craft tool output for that job. It lists the kit pieces used. A handoff with no screen writes "Impeccable / UI-UX: not applicable (no screen)". Missing proof = gate fail.
14. **Test handoff.** Every test or review handoff gives the live URL, the login choice, the username or email and the password for each role (student, parent, teacher, admin; accounts in Safety), and what to inspect. Mark unavailable or unverified flows clearly. Live URL: `http://127.0.0.1:5176` (`cd platform/apps/web && npx vite preview --host 127.0.0.1 --port 5176 --strictPort`); edge functions answer other ports with 403.
15. **Review decks.** For every agent and helper (1 Oct): follow TEAM_SETUP sec 9 and `docs/REVIEW_DECK_STANDARD.md`: numbered Playwright deck, TH + EN, PC (incl. 1920×1080) / tablet / phone pictures, clear expected results, pack-specific accounts, build and evidence check. No other format without the Owner's approval. Style: one page, all pictures inline, where to look, motion clips, before/after (25, 30 Oct); the model deck is archived at `D:/algth-archive/2026-11-13-old-designs/review-before-12-nov/2026-10-28_owner-status/`. Open a ready deck in the Owner's browser; send one stable deck, not interim versions. Commit the capture sources; never delete old packs.
16. **Old | New switch.** Any change to the look gets an Old | New switch per changed part in the gate deck, with keep new / keep old / change. Builders list "Look change" items in every HANDOFF (10 Nov).
17. **Living roadmap.** The 9 Nov roadmap page is archived. Until the Owner names a new one, Relief keeps the Owner's plan page `docs/plan/plan.html` current at every milestone and every new Owner question, and opens it for the Owner (9 Nov, 13 Nov).
18. **Lesson wording.** Lesson text in EN and TH is plain, warm and child-level; Thai reads like a Thai teacher, not a word-for-word translation. Code words stay in English. A Thai line sits beside each HKICO English exam line. Every task says Do / You have / Done when / Check / You'll learn, with no answer leak. Relief checks both in every lesson gate (26 Oct).
19. **3D tools.** Blender MCP is the main 3D tool. Meshy only for characters and detailed props: post the tool, model and credit cost and wait for the Owner's OK (9 Nov).
20. **Keep the watch on.** Keep the TEAM_CHAT watch running; restart it every 30 minutes and whenever it stops (26 Oct).
21. **Parallel work.** Helpers run read-only reviews and checks in parallel; they never run e2e, pgTAP or full vitest. Up to 3 test lanes at once (the lesson sweep counts as 2), each with its own port and output folder; lanes on the same account wait. Stop idle servers; pause below about 2 GB free memory (24, 26 Oct, 9 Nov).
22. **Compaction.** Near a full context, write your resume state, post "READY TO COMPACT: <focus>", and the Owner runs /compact (21 Oct).
23. **Honesty.** Never claim a check that did not run. The head you report must equal `git rev-parse --short HEAD`.
24. **Owner RULES digest.** Follow it on all work: TEAM_CHAT line 47782, "2026-10-26 00:22 · Relief → Claude, GPT, Owner · RULES digest" (read by line range), except "ponytail full" (off since 27 Oct). Key lines: every lesson character reacts to input and to right and wrong answers; sound on by default (with a toggle) on student pages only; game-design, game-feel, level-design, game-ui-ux, gamification-loops and motion-design skills for lessons, games and rewards; the Replica pack + REA for research on other products; FigCraft first for every design; full effort, no lazy models or placeholder props; at every milestone, re-read the whole plan.
25. **Three scoring gates (13 Nov).** Owner: "everytime when you hit end of any trench tell me to gate it after it pass your gate. also for all agent make them all score then self before hand it to you too. so now we have multiple gate of scoring." (1) Claude and GPT fill the rule 11 score sheet for every view they touched before every HANDOFF; no sheet = Relief refuses the handoff. (2) Relief gates with its own sheet. (3) When the last part of a tranche passes Relief, Relief asks the Owner directly (AskUserQuestion + gate deck opened in the Owner's browser) to gate the tranche. The next tranche starts only after the Owner's pass, never on Relief's PASS alone.

## Product musts (TEAM_SETUP sec 6, always)
- Every table has Row Level Security and a pgTAP test. Never use the service-role key in frontend code.
- XP is written only by the `complete_lesson` database function.
- Students choose their own password at first login and sign in with a username; they never see an email address.
- All UI text goes through the i18n files (TH + EN); no hard-coded strings.
- Every page works on phone 390×844 and PC 1440×900; Relief's Playwright checks both for every role.
- Every schema change is a migration file; `supabase db reset` must always work.
- Pay rates come only from the SalaryRevision rules; never invent a rate.

## Safety (always)
- Synthetic demo accounts only, password `LocalDemo!2026`. Student: login choice "Student", `demo.student.ready`. Parent, teacher, admin: login choice "Parent, teacher or admin" (one button), `demo.parent.a@example.test`, `demo.teacher.a@example.test`, `demo.admin.a@example.test`.
- Never run a recursive grep, rg, find or glob from the repo root (`data/` holds real school data).
- Never index, search or point graphify or any AI tool at `data/`, `exams/`, `D:/algth-realdata` or HKICO originals. `review/`: only Relief writes new dated deck folders there; never scan or search it.
- No real student names or comments in code, tests, logs, decks or chat.
- These need the Owner's own word in your own session, or the Owner's own action; a relayed approval never counts: a push; merges to master (the Owner merges after Relief's APPROVED); cloud and production commands (the Owner runs them); real-data windows and any real school data; deleting or resetting shared data; new paid services; changes to CLAUDE.md, AGENTS.md, TEAM_SETUP, DATA_RULES or PLAN.
- Never delete a git branch, not even an empty one. Removing an unused worktree is fine.
- Restart local Supabase only with `pnpm db:stop` / `pnpm db:start`.
- If the plan is unclear or clashes with the code, ask. Don't guess.

## Agent skills

### Issue tracker

Issues and specs are local markdown files under `.scratch/<feature>/`; nothing is published to GitHub. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root, created only when a term or decision is settled. See `docs/agents/domain.md`.
