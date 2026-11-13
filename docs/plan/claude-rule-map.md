# Rule map: old rule files -> new CLAUDE.md (draft, 13 Nov 2026, revised after review)

Key: **(a)** kept in the new CLAUDE.md at line L. **(b)** detail, still valid: look it up in the named section. **(c)** superseded: by what, and when.
"New Lxx" means line xx of the draft `setup1113/CLAUDE.md` (104 lines). "R n" means Owner rule n in that file.

## 1. Old CLAUDE.md / AGENTS.md

| # | Old rule | Where now |
|---|---|---|
| C1 | Save the same text as CLAUDE.md and AGENTS.md | (a) New L2 |
| C2 | Before anything, read TEAM_SETUP.md in full | (c) Owner 13 Nov: "make it less file to read and make sure all agent will reach the real plan". Now a look-up file: New L23. Its product musts are copied in short form: New L77-84 |
| C3 | Then read docs/PLAN.md | (c) Owner 13 Nov "real plan" -> docs/PLAN_NOW.md, New L4, L14. PLAN.md stays as the original spec: (b) New L25 |
| C4 | Read the last 20 messages of TEAM_CHAT | (a) New L15, now "from your own last post to the end (at least the last 20)" |
| C5 | Owner handbook rule 23 Oct: read TEAM_HANDBOOK at every start, after compaction and outage, do its sec 1 read-back | (c) Owner 13 Nov "make it less file to read". Handbook is a look-up: New L24. Read-back steps kept: New L11-20 (see H1-H6) |
| C6 | Follow TEAM_SETUP on every step | (a) New L7: TEAM_SETUP still binds; detail (b) New L23 |
| C7 | Relief is idle unless the latest ACTIVATE names it; read TEAM_SETUP sec 8 first | (c) Owner role revision 1 Oct (TEAM_SETUP sec 1 and sec 8: Relief "permanently active"). Now New L31 |
| C8 | Use UI/UX Pro Max for interface work and reviews (27 Sep) | (a) R9, New L59 |
| C9 | Before ending a turn, read the chat, finish pending reviews, help, integration in your area; continue until the next step needs Owner approval (27 Sep) | (a) R7, New L57 |
| C10 | Test handoff: live URL, login choice, username/email, password for all 4 roles, what to inspect; synthetic only; mark unavailable flows | (a) R14 New L65 (now with the live URL and preview command); accounts New L87 |
| C11 | Workflow 29 Sep: priorities and plan first, finish before next, distinct bounded parallel tasks, balance time/quality, reopen only for concrete defect, rerun affected checks | (a) R1, New L51 |
| C12 | TEAM_CHAT and PROGRESS committed on master only; keep master's versions when integrating (26 Sep; overrides TEAM_SETUP's older rule) | (a) R6, New L56 |
| C13 | Review-deck rule 1 Oct: TEAM_SETUP sec 9 + REVIEW_DECK_STANDARD, numbered Playwright deck, TH/EN, PC/tablet/phone, expected results, pack accounts, build/evidence check, commit sources, keep old packs, no format switch without Owner, all helpers too | (a) R15, New L66 (every agent and helper, no other format without the Owner, commit the capture sources, keep old packs); detail (b) TEAM_SETUP sec 9 |
| C14 | Role revision 1 Oct: Relief permanent QA/review/integration; Claude and GPT never review each other; builders test with unit/typecheck/build only; Relief does db reset, pgTAP, e2e, decks | (a) New L31-32. Builders may also run the design tools (Impeccable, UI/UX Pro Max, PhotoCraft), as the handbook's "every UI DONE has an Impeccable result" already required |
| C15 | Approval relay 1 Oct: approval in any session posted as OWNER APPROVAL (verbatim, scope, not included); counts within TEAM_SETUP sec 10 limits | (a) R5 New L55; limits New L91 |
| C16 | Design references 9 Nov: the 16 sites, React Bits and lucide from original sources only, copy code only where licence allows and keep the notice, never copy text/art/brand/whole layouts; approved mock, DESIGN.md and design gate decide | (a) R10, New L60-61 (site list now in PLAN_NOW sec 9). Widened by Owner 12 Nov (copy -> learn -> adapt -> delete before live; copies kept apart with their source; paid or login-only needs the Owner), also in R10 |
| C17 | Agent skills: issue tracker | (a) New L98-100, unchanged |
| C18 | Agent skills: domain docs | (a) New L102-104, unchanged |

## 2. TEAM_SETUP.md

| # | Old rule | Where now |
|---|---|---|
| S0a | TEAM_SETUP is the single source of truth for how agents work; wins on conflict except Owner TEAM_CHAT decisions | (a) New L7: PLAN_NOW wins only for what to build and in what order; TEAM_SETUP, DATA_RULES, the product musts and Safety still bind. PLAN_NOW changes only on the Owner's word. See note N1 |
| S0b | PLAN.md = spec, TEAM_CHAT = talk, PROGRESS = phase status | (b) New L25; PLAN_NOW is the current plan (New L4) |
| S1 | Roles table (Owner, Claude, GPT, Relief) | (a) New L28-31 |
| S2 | Ownership table by folder, table, seed, edge function | (a) short form New L29-30 (incl. snapshots, achievements); full table (b) TEAM_SETUP sec 2 |
| S2b | Migrations only for your own tables; other's table = REQUEST | (a) New L33 |
| S3 | Week 1-11 timeline and phase gates | (c) superseded by PLAN_NOW tranches (Owner 12 Nov plan, 13 Nov "real plan"). Phase gates in PLAN.md stay (b) |
| S4a | Read last 20 chat messages at session start | (a) New L15 |
| S4b | Also read them before any task, before touching a shared file, before every commit | (b) TEAM_SETUP sec 4 (still valid) |
| S4c | Answer QUESTION/REQUEST/REVIEW addressed to you first; if another has START on same work, pick something else | (a) New L15 |
| S4d | Post START, DONE, BLOCKED/QUESTION/REQUEST, REVIEW, HANDOFF | (a) R6 New L56 |
| S4e | Post format and type table | (a) header and types R6 New L56 (+ handbook sec 3 adds PAUSED, NOTE, OWNER APPROVAL; BACK from the handbook read-back); full body format (b) TEAM_SETUP sec 4 |
| S4f | New messages at the bottom, never edit/delete old ones | (a) R6 "append at the bottom only, never rewrite" New L56 |
| S4g | Messages under 12 lines | (a) R6 New L56 |
| S4h | Message to Owner needing an answer: wait, don't guess | (a) New L94 + R4 New L54 |
| S4i | No real student names or comments in chat | (a) New L90 |
| S5.1 | Branches claude/<task>, gpt/<task> | (a) New L34 |
| S5.2 | Builders run only fast isolated checks; no DB resets or full browser suites | (a) New L32 |
| S5.3 | Builder posts DONE with "Relief - REVIEW of <branch>", does not wait, starts next task | (a) New L34 |
| S5.4 | Relief claims DB window, migrations, pgTAP, Playwright, decks | (a) New L31 |
| S5.5 | Relief posts REVIEW: APPROVED or numbered fix list | (a) New L31; detail (b) sec 5 |
| S5.6 | Owner merges after Relief approves | (a) New L28, L34, L91 |
| S5.7 | master must pass supabase test db, pnpm test, pnpm e2e | (b) TEAM_SETUP sec 5 |
| S6a | Every table has RLS + pgTAP; no service-role key in frontend | (a) New L78 |
| S6b | XP only via complete_lesson | (a) New L79 |
| S6c | Students pick own password, sign in with username, never see email | (a) New L80 |
| S6d | All UI text through i18n TH + EN, no hard-coded strings | (a) New L81; wording R18 New L69 |
| S6e | Every page works on phone 390x844 and PC 1440x900; Playwright tests both for every role | (a) New L82. Gate views are a separate, larger set (Owner 12 Nov Triple-Lock and PLAN_NOW sec 8 Lock 3: 1920, 1440, 1366, 768, 375, plus the admin school-laptop sizes): R11 New L62 |
| S6f | Every schema change is a migration; db reset always works | (a) New L83 |
| S6g | data/ gitignored; real names never in code, tests, logs, chat | (a) New L88-90 |
| S6h | Pay rates only from SalaryRevision | (a) New L84 |
| S6i | Plan unclear or clashes with code: ask, don't guess | (a) New L94 |
| S7 | PROGRESS: one section per phase, Done / In progress / Left / Decisions; same commit as work | (b) TEAM_SETUP sec 7. "Same commit" part (c) by Owner 26 Sep: PROGRESS commits on master only (R6) |
| S8.0 | Relief is permanent | (a) New L31 |
| S8.1 | Relief claims every DONE with START | (b) TEAM_SETUP sec 8 |
| S8.2 | Relief owns local DB; DB window OPEN / CLOSED posts | (a) New L31; posts (b) sec 8 |
| S8.3 | Line-by-line audits of RLS, SQL, locks, races, pay formulas | (b) TEAM_SETUP sec 8 |
| S8.4 | Decks per REVIEW_DECK_STANDARD | (a) R15 New L66 |
| S8.5 | No self-merging | (a) New L31 ("Relief never merges"); Relief posts fix lists, does not change builder code |
| S9.1 | Applies to GPT, Claude, Relief and helpers; no other format without Owner | (a) R15 New L66 |
| S9.2 | Use the existing Playwright review harness; one dated folder per delivery in review/; gallery; numbered steps; where to look / expected result | (b) TEAM_SETUP sec 9; only Relief writes in review/ (New L89) |
| S9.3 | Real PC/tablet/phone images; label simulated evidence; screenshots are not proof of device/hosted/payroll acceptance | (b) TEAM_SETUP sec 9 |
| S9.4 | Pack accounts.html with live URL, login choice, credentials, what to inspect; synthetic only; mark unverified | (a) R14 New L65 |
| S9.5 | Manifest and verification record; check every image link; mark superseded packs; commit sources; keep old packs | (a) R15 New L66 (commit the capture sources, keep old packs); detail (b) sec 9 |
| S9.6 | Same links/accounts/results in TEAM_CHAT, PROGRESS, handoff; finish authorized work first | (b) TEAM_SETUP sec 9 |
| S10.1 | Record OWNER APPROVAL at once (format) | (a) R5 New L55; format (b) sec 10 |
| S10.2 | Responsible agent acts on it, asks only about the unclear point | (b) TEAM_SETUP sec 10 |
| S10.3 | Log approval in PROGRESS Decisions | (b) TEAM_SETUP sec 10 |
| S10.4 | "Not approved" -> post correction, stop or revert | (b) TEAM_SETUP sec 10 |
| S10.5 | Limits needing the Owner's own word in the acting agent's own session, or the Owner's own action, whatever is relayed (cloud: the Owner runs them; merges: the Owner merges; real data, deleting shared data, paid services, rule files) | (a) New L91: own session only, a relayed approval never counts; the Owner runs cloud commands and does the merges. R5 New L55 points to it |

## 3. TEAM_HANDBOOK.md section 1 (read-back) and the rules digest

| # | Old rule | Where now |
|---|---|---|
| H1 | Read CLAUDE.md / AGENTS.md, then TEAM_SETUP in full, then the handbook | (a) this file only: New L13. TEAM_SETUP and handbook (c) by Owner 13 Nov "make it less file to read"; now look-ups New L23-24 |
| H2 | Read Plan.md, memory index and your resume-state note | Plan: (c) -> PLAN_NOW (New L14). Resume note at every start, named per agent with the memory folder path: (a) New L18. Claude's memory index loads by itself; GPT does not load it, so L18 gives GPT the path to `gpt-resume-state.md` |
| H3 | Read TEAM_CHAT from your last post (at least 20 messages) by line range, never the whole file | (a) New L15, same wording |
| H4 | git status / git log -1; head must match last post | (a) New L20 |
| H5 | Re-arm the TEAM_CHAT watch (Monitor on `^### ` headers) | (a) New L20 (method named), R20 New L71 |
| H6 | Post one BACK line, then follow the queue | (a) New L20; BACK is in the type list R6 New L56 |
| D1 | Handbook sec 2 roles and tests (incl. GPT pay UI, live-sheet sync) | (a) New L28-32 |
| D2 | Owner's own word list; silence = never consent | (a) New L91, R5 New L55 |
| D3 | TEAM_CHAT header, types, CRLF append, master-only pathspec commit | (a) R6 New L56; how-to (b) handbook sec 3 |
| D4 | Keep posting (22 Oct) | (a) R6 New L56 |
| D5 | Work order (29 Sep) | (a) R1 New L51 |
| D6 | Branches and worktrees; main checkout on master | (a) New L34 |
| D7 | Data safety (synthetic only, no recursive search from root, no AI tools on data/exams/review/realdata/HKICO originals) | (a) New L87-89. review/ reworded: only Relief writes new deck folders there; nobody scans or searches it |
| D8 | Honesty: never claim an unrun check; head = rev-parse | (a) R23 New L74 |
| D9 | Heavy jobs one at a time | (c) Owner 24 Oct "make the test happen in pararel": up to 3 lanes (sweep = 2), own port/output, same-account lanes wait, helpers never run e2e/pgTAP/full vitest, pause below ~2 GB: R21 New L72 |
| D10 | Handoffs with live URL, login choice, 4 demo accounts | (a) R14 New L65 (live URL 127.0.0.1:5176 and preview command), New L87 |
| D11 | Review deck sizes and gate checks (no text under 13px, no sideways scroll, no clipped labels, no duplicate controls) | Admin school-laptop sizes (a) R11 New L62; the rest (b) handbook sec 3 and REVIEW_DECK_STANDARD |
| D12 | UI work: ui-ux-pro-max + Impeccable; every UI DONE has an Impeccable result and names stack items | (a) R9 New L59, R13 New L64 |
| D13 | Skill/tool/motion/source rules = TEAM_CHAT "2026-10-26 00:22 RULES digest"; Blender MCP port 9876 | (a) R24 New L75: follow the digest (TEAM_CHAT line 47782) except "ponytail full"; its key lines copied. Port 9876 (b) handbook sec 3 |
| D14 | Tokens: ponytail (smallest change) | (c) Owner 27 Oct 19:51: ponytail OFF for all agents: R11 New L62, R24 New L75, New L24. See note N2 |
| D15 | Near full context: resume state, READY TO COMPACT, Owner runs /compact | (a) R22 New L73 |
| D16 | Token outage: others keep going only inside their own areas | (b) handbook sec 3 |
| D17 | Stack and asset sources (sec 5), provenance.json; hand-rolled 3D/motion = REVISE | (a) New L47-48: no hand-rolling unless the plan says why (gate = REVISE); Quaternius CC0 per pack; Freesound CC-BY credit; Sketchfab licence first then the Owner's OK; provenance row in each pack's provenance.json. Full table (b) handbook sec 5 |
| D18 | Tools, MCP, Craft CLIs (sec 4); Meshy cost first | (b) handbook sec 4; proof per tool (a) R13 New L64 -> PLAN_NOW sec 10 table; Meshy (a) R19 New L70 |
| D19 | Graphify use and limits (sec 6) | (b) handbook sec 6; limits (a) New L89 |
| D20 | Commands (sec 7) | Preview command (a) R14 New L65; the rest (b) handbook sec 7 |
| D21 | Demo accounts (sec 8) | (a) New L87 ("Parent, teacher or admin" written as one button label) |
| D22 | State and roadmap at 23 Oct (sec 9) | (c) superseded by PLAN_NOW and TEAM_CHAT (Owner 13 Nov); New L24 says so |

## 4. Owner-rule memories (for completeness)

| Memory | Where now |
|---|---|
| owner-priority-order (27 Oct) | (a) R2 New L52; its helper limit (no e2e/pgTAP/full vitest) R21 New L72 |
| ask-decisions-directly (27 Oct), questions-in-team-chat (26 Oct), owner-decision-deck-style (1, 10 Nov) | (a) R4 New L54 |
| owner-go-before-build (26 Oct) | (a) R3 New L53 (answers are not a go; what + how page), R4 New L54 (major stops work, minor goes on the default) |
| no-more-mocks-build-for-the-user (13 Nov) | (a) R3 New L53; "just text" R4 New L54; users New L9 |
| design-gate-no-skip (27 Oct, 12 Nov) | (a) R11 New L62 (no open code-review defects; missing requirement or unopened picture blocks), R12 New L63 (recheck fixes on final pictures) |
| gate-plan-match (27 Oct), gate-measured-not-asserted (12 Nov) | (a) R12 New L63 (flow start to end, captures leave no data) |
| old-new-switch-rule (10 Nov) | (a) R16 New L67 |
| keep-posting-rule (22 Oct) | (a) R6 New L56 |
| builders-never-idle (31 Oct) | (a) R8 New L58 |
| no-branch-deletes (31 Oct) | (a) New L92 |
| 3d-tools-rule (9 Nov) | (a) R19 New L70; 3D art to Claude per the accepted plan New L29. See note N3 |
| lesson-wording-rule (26 Oct) | (a) R18 New L69 (code words stay in English; Thai line beside HKICO English exam lines) |
| reference-copy-adapt-delete (12 Nov) | (a) R10 New L60-61 (copies kept apart with source; paid or login-only needs the Owner). See note N7 |
| living-roadmap-rule (9 Nov) | (a) R17 New L68. The 9 Nov page and its generator are archived; the draft names `docs/plan/plan.html` until the Owner names a new page. See note N6 |
| keep-monitor-on (26 Oct) | (a) R20 New L71 |
| parallel-agent-flow (26 Oct, 9 Nov), parallel-lanes-memory (24 Oct) | (a) R21 New L72 |
| strategic-compact-rule (21 Oct) | (a) R22 New L73 |
| team-chat-crlf-edits | (a) R6 New L56 (append only, real time); how-to (b) the memory note |
| hand-decks-to-owner (26 Oct), owner-deck-style (30 Oct, incl. 1920x1080), review-page-usability (25, 28 Oct) | (a) R15 New L66 (model deck path now in the archive) |
| db-start-loopback (27 Oct) | (a) New L93 |
| rehearsal-setval-trap | (b) the memory note (Relief DB how-to) |
| master-overhaul-reboot-plan, immediate-overhaul-master-plan (12 Nov) | Plan content -> PLAN_NOW. Triple-Lock in R9, R11, R16 |
| post-overhaul-game-world-mandate (12 Nov), post-publish-unique-games (31 Oct, 9 Nov), promo-after-publish (31 Oct) | Plan content -> PLAN_NOW "After" section |
| owner-hkico-stage-feedback (28-30 Oct) | Plan content -> PLAN_NOW P1 (top bar, no switch button, Next on top and in tray, Pong identity) |
| plan-student-redesign, design-spec* | (c) superseded by PLAN_NOW and design.md (Owner 13 Nov); New L8 tells agents not to build from them |

## 5. New in this draft (13 Nov)

| Item | Where |
|---|---|
| Our own asset kit (Owner "yes add the asset kit") | New L36-40: kit in `platform/packages/ui/` + kit page, kit-first screen order, use kit pieces, GPT asks by REQUEST, never import `reference/`, KIT_GATE |
| Walnut / Impeccable hook check before UI work | New L19 (start step 5) |
| Exact build targets (5 mock pages + "Target" pictures; plan.html is not a target) | New L6 |
| Tool proof per PLAN_NOW sec 10 table; no-screen handoffs | R13 New L64 |
| Staff colour, touch targets by user, font conflict | New L43-45 |

## 6. Notes for the Owner (need your word; not changed)

- **N1.** TEAM_SETUP line 3 still says it wins over everything and speaks of "Claude and GPT" only. The draft now says PLAN_NOW wins only for what to build and in what order (New L7). Suggest one line in TEAM_SETUP: "For what to build and in what order, docs/PLAN_NOW.md wins."
- **N2.** TEAM_HANDBOOK sec 3 still says "Tokens: ponytail". That is wrong since 27 Oct (ponytail off). Suggest deleting that line. Its sec 9 status is from 23 Oct. The RULES digest (TEAM_CHAT line 47782) also says "ponytail full"; the draft excludes it (R24).
- **N3.** Question for the Owner: the 9 Nov memory says "the art lane stays GPT's; Claude's 3D is three.js stage code", but the accepted 13 Nov plan (PLAN_NOW sec 10 and P6) gives Blender MCP, Meshy and Pong to Claude. The draft follows the accepted plan (New L29). Is that right?
- **N4.** `docs/PLAN_NOW.md` is not in `D:/prototype1/docs/` yet. `docs/plan/` (5 mock pages, pictures, plan.html) is committed on master at 0201ce0c. Before this CLAUDE.md goes live, commit PLAN_NOW.md on master and bring it and `docs/plan/` into every builder and gate branch.
- **N5.** The Walnut fix (PLAN_NOW sec 14 step 2) names no owner. Say who brings master's design file into each worktree branch (Relief, or each branch's builder).
- **N6.** The 9 Nov roadmap page and its generator are archived, and the root `owner-roadmap-visual.mjs` is an empty file. R17 names `docs/plan/plan.html` as the live page until the Owner names another. Confirm, and say whether it needs a generator.
- **N7.** PLAN_NOW has two wordings for reference material: sec 8 step 3 "Never copy other sites' text, art, brand or whole layouts" and sec 9 "Never ship their text, art or brand". The draft uses the plan page's "never copy ... into our product". Suggest changing PLAN_NOW sec 9 to the same words.
- **N8.** PLAN_NOW sec 12 Lock 3 lists 1920 / 768 / 375, while sec 8 Lock 3 lists 1920, 1440, 1366, 768, 375. The draft R11 uses the longer list. Suggest the same list in sec 12.
