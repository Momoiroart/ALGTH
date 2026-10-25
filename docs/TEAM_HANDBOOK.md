# Team Handbook (read at every session start, after a compaction, and after any outage)

Written by Relief on 23 Oct 2026 at the Owner's request ("put it in md so i dont need to re tell").
Summarises existing rules and decisions; it does not replace them. Where this file and a source doc disagree, the source doc wins: CLAUDE.md / AGENTS.md, docs/TEAM_SETUP.md, docs/DATA_RULES.md, docs/Plan.md, docs/REVIEW_DECK_STANDARD.md, and Owner posts in docs/TEAM_CHAT.md.

## 1. Restart / recovery read-back (every agent, first turn)
1. Read CLAUDE.md (Claude, Relief) or AGENTS.md (GPT) as your own role, then docs/TEAM_SETUP.md in full, then this file.
2. Read docs/Plan.md and your memory index plus your resume-state note (Claude: resume-state, GPT: gpt-resume-state, Relief: relief-resume-state).
3. Read TEAM_CHAT from your last post to the end (at least the last 20 messages). Read by line range, never the whole file (5 MB).
4. Check your worktree: `git status`, `git log -1 --oneline`. Your head must match what you last posted. Nothing half-done, nothing lost.
5. Re-arm your TEAM_CHAT watch (Monitor on `^### ` headers).
6. Post one short BACK line: your head, what is waiting, what you do next. Then follow section 9's queue.

## 2. Roles and ownership
| Who | Owns | Tests they run |
|---|---|---|
| Owner (human) | approvals, merges to master, money rules, real data | — |
| Claude | foundation, /learn (student), /family (parent), courses, packages/ui, course-sdk, progress/XP, slips + matching logic, DB functions for those | unit tests, typecheck, build |
| GPT | /teach, /admin, ops, pay UI, imports, rooms, sessions, audit log, live-sheet sync | unit tests, typecheck, build |
| Relief | ALL review and gates: DB window, pgTAP, full Playwright e2e, review decks, Impeccable audit, stack/provenance check | everything heavy |

Claude and GPT never review each other. Relief never self-merges; it posts GATE PASS / FAIL (numbered fixes) or APPROVED.

## 3. Rules digest
- **Owner's own word needed for:** merges to master; cloud/production commands; real data; deleting or resetting shared data; paid services (Meshy, Sketchfab purchases); changes to CLAUDE.md, AGENTS.md, TEAM_SETUP, DATA_RULES, Plan. An approval given in another agent's session counts once posted as OWNER APPROVAL (verbatim words, scope, what is not included). Silence = Owner away, never consent.
- **TEAM_CHAT:** header `### YYYY-MM-DD HH:MM · Name → Who · TYPE` (START, DONE, HANDOFF, PAUSED, REQUEST, QUESTION, ANSWER, BLOCKED, REVIEW, NOTE, OWNER APPROVAL). Under ~12 lines. Real PC clock time. File is CRLF: append only (node `fs.appendFileSync` with `\r\n`, or .NET AppendAllText), never `sed -i`, never rewrite. Commit TEAM_CHAT and PROGRESS on master only, with a pathspec: `git commit -m "..." -- docs/TEAM_CHAT.md` (the index is shared).
- **Keep posting:** START / HANDOFF / PAUSED at every task boundary (Owner 22 Oct).
- **Work order:** plan first, finish the current task before the next, bounded parallel tasks, reopen done work only for a concrete defect (Owner 29 Sep).
- **Branches:** claude/*, gpt/*, relief/*; worktrees in D:/prototype1/.worktrees/. Main checkout stays on master.
- **Data safety:** synthetic accounts only. Never run recursive grep/rg/find/glob from D:/prototype1 root (data/ holds real school data). Never point graphify or any AI tool at data/, exams/, review/, D:/algth-realdata or HKICO originals.
- **Honesty:** never claim a check that did not run; assert `git rev-parse --short HEAD` equals the head you report.
- **Heavy jobs:** one at a time on this PC (deck OR e2e OR full vitest). Low memory kills background shells; TaskStop does not kill vite children.
- **Handoffs:** every test/review handoff gives the live URL, login choice, and the four demo accounts (section 8), plus what to inspect.
- **Review decks:** TEAM_SETUP §9 + docs/REVIEW_DECK_STANDARD.md. Numbered Playwright deck, EN + TH, PC 1440×900, tablet 834×1112, phone 390×844 (plus school laptop 1366×657 / 1280×609 / 1536×753 / 110% zoom for admin). Gate checks: no text under 13px, no sideways scroll, no clipped labels, no duplicated controls.
- **UI work:** use ui-ux-pro-max and Impeccable. Every UI DONE includes an Impeccable audit/critique result and names which stack items it uses.
- **Owner skill / tool / motion / source rules:** the verified list is the TEAM_CHAT post "2026-10-26 00:22 · Relief → Claude, GPT, Owner · RULES digest". Follow it on all work. Blender MCP is on port 9876 for all agents (Owner 25 Oct 23:23).
- **Tokens:** ponytail (smallest complete change). Near a full context: write your resume state, post "READY TO COMPACT: <focus>", Owner runs /compact.
- **Token outage:** if one agent is out, the others keep going only inside their own areas.

## 4. Tools
**Claude Code tools:** Read, Glob, Grep, Edit, Write, PowerShell, Bash, Agent (sub-agents), Workflow (only when the Owner asks), Artifact, AskUserQuestion, Skill, ToolSearch, Monitor, TaskStop, SendMessage, Cron*, WebFetch/WebSearch, worktree and plan-mode tools.

**MCP servers:** blender (scene, render, Poly Haven / Sketchfab search, Hyper3D/Hunyuan3D); meshy (text/image → 3D, rig, animate; costs credits, quote the cost and get the Owner's OK first); rea (connected again 25 Oct; use it with the reverse-engineer-anything skill for research).

**Skills (Claude Code names):** ui-ux-pro-max, impeccable (audit, critique, polish, …; hook is on in `.impeccable/config.json`), ponytail (+ review / audit / debt), code-review, security-review, simplify, strategic-compact, graphify, design, design-system, ui-styling, brand, slides, motion-design, game-design / game-feel / game-ui-ux / gamification-loops, blender-*, artifact-design, dataviz. GPT uses its own equivalents.

**Craft CLIs** (`C:/Program Files/<Name>Craft/<name>-cli.exe`, each has an `mcp` mode; synthetic data only):
| CLI | Use | Main user |
|---|---|---|
| FigCraft | design frames / sketches before build | Claude, GPT |
| DesignCraft | design docs, concept boards | GPT |
| WordCraft | documents, copy | Claude |
| VectorCraft | icons, SVG art | Claude |
| PhotoCraft | image convert / batch screenshots | Claude, Relief |
| EffectCraft | visual effects | Claude |
| SoundCraft | UI sounds, audio edits | Claude |
| GridCraft | spreadsheets, sheet data | GPT |
| PdfCraft | PDF check / combine / audit | GPT, Relief |
| DeckCraft | slide export of an accepted deck (never replaces the Playwright deck) | Relief |
| CADCraft, FilmCraft, LightCraft | installed, no task yet | — |

## 5. Mandated stack and asset sources (Owner, 21 Oct 14:20)
| Item | Version / licence | Where it applies |
|---|---|---|
| three.js | 0.186.0 | all 3D |
| React Three Fiber + drei | required for new React 3D work | dock scene, lobby, new 3D views |
| GSAP | 3.13.0 | motion (no hand-rolled tweens unless the plan says why) |
| Lenis | only for long DOM pages | — |
| React Bits | optional; free components MIT (some MIT + Commons Clause); copy single components only, adapt to tokens, Thai fonts, reduced motion; React Bits Pro is paid — do not use | text reveal, backgrounds, CountUp |
| lucide-react | 1.48.0 | all icons (courses/robotics was still 0.468.0 on 21 Oct) |
| Poly Haven | CC0 | HDRIs, textures, models |
| Kenney | CC0 | UI sprites, UI sounds, game kits |
| Quaternius | CC0 (check per pack) | low-poly characters / props |
| ambientCG | CC0 | PBR materials |
| Freesound | per-sound licence; CC-BY needs attribution | sounds |
| Sketchfab | only after its licence is recorded and the Owner approves | — |
| Meshy (paid) | on hold; Owner's OK per use | — |

Every asset gets an entry in the pack's `provenance.json` (source URL + licence). Relief marks REVISE any candidate that hand-rolls 3D or motion where the stack applies, or ships an asset without provenance. Each PLAN states where these will be used. See also docs/motor-audio-source.md.

## 6. Graphify (code map) — how to use it
A map of `platform/` code (AST only, no LLM, no data) lives in `D:/prototype1/graphify-out/`: `GRAPH_REPORT.md` (communities, hub nodes), `graph.html` (open in a browser), `graph.json`.
- **Before reading files**, ask the map instead of grepping:
  - `C:/Users/wee__/.local/bin/graphify.exe query "PyStepsPlayer verdict" --budget 1500` — finds the relevant code;
  - `graphify.exe explain "AdminQueue"` — what a component/function connects to;
  - `graphify.exe path "LessonPage" "progress_xp"` — how two parts link (impact of a change).
- **Uses:** builders find callers/impact before a change; Relief finds which screens and tests a diff touches, so gates rerun the right suites; anyone recovering context sees the area map fast.
- **Refresh:** the map is from 20 Oct (master has moved). `graphify.exe update D:/prototype1/platform` re-extracts code (no LLM, free). One agent runs it after a master merge.
- **Limits:** maps the master checkout only (read your branch diff yourself). Run it on platform/ and docs/ only, never on data/, exams/, review/, the repo root or real-data folders. Do not commit graphify-out/. The semantic docs/images pass costs many tokens: Owner decides.

## 7. Commands
- Preview: `cd platform/apps/web && npx vite preview --host 127.0.0.1 --port <port> --strictPort` (5176 = Owner demo / e2e default; edge functions reject other origins with 403).
- Review deck (from `platform/`): `REVIEW_TOPIC=<t> REVIEW_DIR=D:/prototype1/review/YYYY-MM-DD_HHMM_<t> PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> npx playwright test --config=playwright.<x>.config.ts`.
- e2e (from `platform/`): `npx playwright test <spec files> --workers=1 --reporter=line`, one suite at a time.
- pgTAP: `supabase test db` fails (host "db"); per file from platform/supabase/tests/database: `docker exec -i supabase_db_algorithmics-thailand psql -U postgres -X -q < file.sql`.
- Local Supabase needs Docker Desktop running.

## 8. Demo accounts (local synthetic, password `LocalDemo!2026`)
| Role | Login choice | Username / email |
|---|---|---|
| Student | Student | demo.student.ready |
| Parent | Parent, teacher or admin | demo.parent.a@example.test |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test |
| Admin | Parent, teacher or admin | demo.admin.a@example.test |

## 9. State and roadmap at 23 Oct 2026 19:20 (update in TEAM_CHAT, not here)
**Today:** Admin V2 landing merged (7eeb0e38), R1 merged (eebb1b93). All agents stopped ~13:20–13:33 (token shortage). Relief recovered state at 19:08 (TEAM_CHAT PAUSED post) and restarted Docker at 19:18 on the Owner's word.

**Gate queue (Relief):**
1. R2 `claude/r2-implementation` bb5547be: deck 1305 passed (7 pass / 2 skip by design); e2e rerun now, then GATE.
2. GPT Phase A `gpt/legacy-queue` d3335b03 (/admin/queue) + Claude `claude/ops-rpcs` 3e667743 (list_pending_payment_slips, enrol_parent_registration; pgTAP 29) in one DB window; then DB window CLOSED.
3. Master e2e full pass (never finished cleanly on eebb1b93).

**Claude next (after gates):** fee-schema proposal for the Owner → lobby header + unit row bucket (sketch first) → Lite one-focus design (show Owner before build) → exam list (HKICO Blockly, HKICO Scratch first, then fastxpson, POSN theory/practical) → Luau, robotics last.

**GPT next (after gates):** rewire /admin/queue to Claude's RPCs → Phase B (fee / paid / reconcile) once the Owner sets money rules → held admin P2/P3 items.

**Open Owner decisions:** who fixes the 11px phone bottom-nav labels (platform-shell.css); week detail panel above or below the grid on tablet/phone; 75 12px labels on /admin/classes; two side-tab findings in calendar-appearance.css; merge of track/owner-away-20oct to master; C1 cutoff basis; paid Meshy; compact hook; slip ownership option (a).

**Known findings carried over:** courses/robotics lucide 0.468.0 vs 1.48.0; GSAP / R3F / React Bits / CC0 sources not yet adopted on master; stale CalendarViewFilters test fixed on gpt/legacy-queue (6ca12559); old review specs click the removed `.module-enter`; learning.spec.ts:134 tablet failure seen in the interrupted R2 e2e (to compare with master).
