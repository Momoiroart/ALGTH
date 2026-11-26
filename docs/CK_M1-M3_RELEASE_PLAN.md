# Coding Knight Modules 1–3 — release plan

Recall this file at the start of any Coding Knight session. It is the working order agreed with the Owner on 2026-11-25. It does **not** change `PLAN_NOW.md`; PLAN_NOW still governs the wider overhaul. When every Must and Should item here is closed, we talk about what is left and Might, then replan.

**Operating mode (Owner 2026-11-25): solo.** GPT and Claude are both down. This session carries the Coding Knight work alone; any lane they owned (student gameplay, teacher/admin catalog, class assignment) is now also ours. Work only on branch + worktree — commits there are free. On master, only shared files (`TEAM_CHAT`, `PROGRESS`) are committed, by pathspec. No Preview writes, deploy, or master merge without the Owner's own word. Solo work has no independent review: say so in every handoff.

Branch base: `relief/tester-1120` (worktree `.worktrees/relief-tester`). Builder history lives on `claude/c4-ck-module1`; the frozen `gpt/ck-admin-m1-m3` is empty.

## Goal

Ship Coding Knight Modules 1–3 as one playable, saveable release on the tester preview, with a verified synthetic-account save/reload/XP flow, then hand the tranche to the Owner.

## Batch 1 — Coding Knight, student side, to green

Owner 2026-11-25: **CK first, student side first**; everything else (staff pages, lobby islands, extra art) waits until the student side is green. Owner also authorized **deploy to Tester + Devlog + a Preview Supabase update**, and **Blender is on** (5.3.0, addon current) for cleanup.

Nothing staff-facing is in this batch.

**B1 · Foundation (local, gates everything) — DONE 2026-11-25**
1. ✅ Local DB window declared (TEAM_CHAT 86946).
2. ✅ 9 pending CK migrations applied additively, never a reset. **Two real defects found and fixed on branch:** `20261121140000_open_coding_knight_preview_classes.sql` (inserted `class_courses` with each class's own org → composite FK raised on a second org) and `20261121150000_create_ten_tester_students.sql` (hardcoded preview class id, unconditional `class_members` insert). Both now guarded, matching the repo's own convention.
3. ✅ ck-l1–l12 present, per-module order correct, 12 open CK lessons for Demo Class A and Demo Other Class.
4. ✅ Preview server verified on 5176.

**B2 · Student flow proof (the release gate) — DONE 2026-11-25**
5. ✅ `tests/ck-student-gate.spec.ts` (+ `playwright.ck-gate.config.ts`), 4/4 passed on desktop 1440×900 and phone 390×844: play → draft saved → reload resumes → all 12 stages → `status='completed'` → one `xp_ledger` entry → reload awards nothing again.
6. ✅ Evidence opened: `review/2026-11-25_ck-batch1-gate/` (4 pictures).
7. ⚠️ **Not yet covered:** modules 2 and 3 driven end to end on the signed-in page (only ck-l1 so far), and the 2K/TV sizes. Carry into B4's final sweep.

**B3 · Student-side art**
8. ✅ **L10 wired (2026-11-25):** the four scenes now each show their own illustration (`ws-scene-curtain/bridge/bell/spotlight.webp`, 640 px, ~13–23 KB) instead of the shared placeholder plus a lucide icon. Verified signed-in on the real page (`ck-l10-scene-art-en-desktop.png`); knight suites 147/147 and typecheck 0. **L11 verified (2026-11-25):** the step-through `ProgramExample` really does walk the beats ("Watch the example one beat at a time" → Next beat, Kit advancing along a 3-cell track). No generated art needed for the mechanic; the gap is only visual polish of that track, which costs CSS not credits. `ck-l11-stepthrough-en-desktop.png`.
9. Living parallax backdrops (desert / frost / cave / star): Meshy plates + Blender cleanup, wired to the existing position-driven motion.
10. Blender cleanup pass on the board props and mascots — no placeholder primitives.
11. Mascots (Wun, Tao, Pong, Tumtum, Mok): check whether the staged GLBs are riggable; if yes, rig + two clips each.
12. Keep tests / typecheck / build green after each wiring step.

**B4 · Deploy (authorized 2026-11-25)**
13. Commit on the branch (`relief/tester-1120`).
14. Preview Supabase update (migrations + seed).
15. Fix the ck-l6–l12 Preview access grants (now in scope).
16. Deploy Tester + Devlog.
17. One Owner review deck for the student side.

**Batch 1 passes when:** a signed-in synthetic student completes all three modules on Tester with save/reload/XP working, the art has no placeholders, and lesson access is limited to the tester class.

**After Batch 1 green:** teacher/admin lane (old Must 3), lobby islands, remaining art, then later tranches.

## Done — verified, do not redo

| Item | Status / evidence |
|---|---|
| Module 1 (ck-l1–l5) core gameplay | Relief gate PASS on `bb1edfb4` (TEAM_CHAT 2026-11-24 05:52). Merged to `relief/tester-1120`. Reported live on Tester 2026-11-24 07:47. Recheck only what the combined candidate changes. |
| Module 2 (ck-l6–l8, 36 stages) | Authored; Repeat blocks, castle key/lock, dragon finale. Local phone run won L8 stage 12 with Torch; regression proves it cannot win without Torch. |
| Module 3 worksheets (ck-l9–l12) | WorksheetPlayer; all 16 questions played through in the Thai phone no-save harness. |
| 2D art wiring | Module 2/3 hero art resolves to the correct files; Pong reaction portraits wired. |
| Reference capture | All 8 Coding Knight worlds, 101 boards, saved under `exams/CodingKnight/Reference_Worlds_1-8/`. |

## Must — do first, in order

1. **One release candidate with restored regression tests. — DONE (2026-11-25, local only)**
   - Candidate: `relief/tester-1120` @ `1b554a24` + uncommitted working tree (31 tracked files, diff hash `24e53f26`).
   - Restored coverage: Repeat edit in place, queue retained on a short run, failed completion retried once (no second record), resume of a finished board set, finale Torch lock both directions. 10 tests in `grid.plan-stars.test.ts`.
   - Measured: `apps/web` 358 files / 4114 tests passed; `courses/luau` 37/37; workspace `tsc --noEmit` exit 0; web build exit 0.
   - Not committed yet; this is the local candidate, not a Tester pass.
2. **Tester access check for ck-l6–l12. — PARKED (needs the Owner's explicit approval of the exact rows)**
   - Read-only audit found 49 open grants outside the named tester class. That does **not** prove learner exposure.
   - **Not done in this run.** Removing access rows is a destructive change to shared data, and a general Preview-update approval is not approval to delete rows. To unblock: the Owner confirms the exact tester class and approves the before-list (L6–L12 lessons, open state only, every other class); then one idempotent correction runs and the count is rechecked. Modules 1–5 access stays untouched.
3. **Teacher/admin integration (GPT lane). — UNBLOCKED by solo mode**
   - Verified 2026-11-25: `git log master..gpt/ck-admin-m1-m3` is empty and the product diff is zero. The lane has a START post only.
   - **How to unblock:** GPT is down, so this session builds it. Needs **no external input** — just the Owner's go that this session may take the lane. Scope: course appears in the catalog + class assignment; attempts/stars/completion read correctly on the staff pages.
4. **Signed-in release gate on the combined candidate. — NEXT, all local**
   - Synthetic accounts only. Prove: open lesson → play → save → reload → complete → XP once → next lesson.
   - **Blocker found 2026-11-25:** local Supabase is up, but the local DB has only `ck-l1…ck-l5`. Migrations `20261124120000_coding_knight_module2.sql`, `20261124130000_coding_knight_module3.sql` and `20261125120000_fix_coding_knight_worksheet_check_ids.sql` exist in the repo but are **not applied locally**.
   - **How to unblock (this session, no Owner input beyond the plan):** declare a local DB window, run additive `migration up` (never a reset), seed synthetic tester-class access, start a preview server, then run the Playwright flow. Report any step that fails.
   - Finish the required TH/EN visual checks and produce one Owner deck.
   - Tester deploy follows the pass and the access check. **Student preview and master merge stay with the Owner.**

## Art — house style decided 2026-11-26

Owner decision (AskUserQuestion): **house style = "Toybox 3D"** — chunky toy-like 3D render, soft studio light from upper left, warm paper backdrop, amethyst/sand/moss/gold palette. **First wave = board tiles + module/lobby art.** All generated with Meshy.

**Style block to reuse in every prompt:** "Cute toybox 3D render of ONE object for a children's coding game, isolated with a transparent background. Chunky stylised toy proportions, soft studio lighting from the upper left, gentle contact shadow, three-quarter camera angle. Cohesive palette: lantern amethyst purple, warm sand, moss green, polished gold. No text, no letters, no frame, no border, no background scene."

**Never regenerate:** Kit the Knight's sprite strips (idle/walk/cheer/look-again/plant/torch) and his four faces — they are rendered from a rigged Meshy 3D model; regenerating as stills would kill the animation. Keep as the design reference (silver armour + gold trim + lavender plume + purple cape).

**Wave 1 progress (2026-11-26):**
- ✅ 10 board tiles rebuilt in Toybox 3D, 256 px transparent webp, wired and seen on the real board (`ck-l1-stage12-tiles-en-desktop.png`): lantern, flag, rock, seed, palm, flower, well, crab, pit, crate. Knight suites 147/147.
- ✅ Provenance rewritten — the old rows still claimed "Blender MCP model" for those ten files, which stopped being true; now each has its Meshy row + sha256, and the missing props/faces/scenes are listed.
- ⏳ Module/lobby art (module-knight-1/2/3, course-knight, island-knight) still painterly 2D; they become toy dioramas in the next wave.
- ✅ L10 v2 scenes swapped in and verified in the app (`ck-l10-scene-art-en-desktop.png`): Kit is now silver + gold + plume, on-model.
- ⏳ Module/lobby art (module-knight-1/2/3, course-knight, island-knight) — painterly 2D, next wave.

## Art — Meshy open (Owner 2026-11-25: "meshy is ok to use; I need all to use Meshy")

Standing rule replaced: no per-job approval wait. Still post tool + model + credit cost in TEAM_CHAT for the record before each job, and keep the concept-first pipeline (Owner 13:32/13:35: cute toy-like concept → `meshy-7.1` Ultra geometry 2k → `meshy-7` PBR).

**Budget: 558 credits (550 monthly + 8 permanent), resets 2026-12-24.** Cost model:
| Job | Credits |
|---|---|
| 2D concept, nano-banana-pro | 9 |
| hero model, meshy-7.1 + Ultra 2k + meshy-7 PBR | ~35 |
| quick/draft model (meshy-6-lite) | 5–15 |
| rig | 5 |
| animation clip (meshy_animate) | 3 each |

A full mascot (concept + model + rig + 2 clips) ≈ **55**. Five mascots ≈ **275**. Illustration sprites are **9** each.

**Art queue (in this order):**
1. Dedicated L10/L11 illustrations + step-through examples (known CK M3 gap; scene icons are placeholders).
2. Living parallax backdrops for CK stages — the Owner's repeated ask (flat dunes). Meshy 2D plates + the existing position-driven motion.
3. Lobby course islands: Desert Island + Coding Knight (Owner 21 Nov).
4. Mascot 2D+3D overhaul (Wun, Tao, Pong, Tumtum, Mok). The staged GLBs are static; rig + animate them (5 + 3/clip each) rather than regenerate geometry, or regenerate if the staged mesh is not riggable.
5. Animated Kit action strips already exist (`kit-plant`, `kit-torch`) — extend only if a lesson needs a new beat.

**Hard stop:** if the running spend would take the balance below ~50, pause and ask the Owner.

## Should — after the blockers, unless the gate finds a real problem

- Consolidate the supervisor notes into one checkpoint that names the local / Tester / student-preview candidate and evidence. *(Done 2026-11-25.)*

## Left (known, not scheduled here)

- Tester preview deploy for ck-l6–l12 (blocked by Must 2).
- Owner tranche sign-off and student-preview word.
- Nothing merged to master; master head is docs-only (`9285c1c3`).

## Should — how to unblock what remains

- **L11 art:** Meshy is open — generate the matching L11 program diagrams (~4 concepts, ~36 cr). No external input.
- **Living parallax backdrops:** Meshy open — ~4 plates, ~36 cr, then wire with the existing position-driven motion.
- **Tester deploy of ck-l6–l12:** unblocks only after Must 2 and Must 4.

## Might — park for this release, and how each opens

- **Lobby islands** (Desert Island, Coding Knight): Meshy open — concept + model ≈ 44 cr each. No external input.
- **Mascot rig + animation** (Wun, Tao, Pong, Tumtum, Mok): first check whether the staged GLBs are riggable; if yes, rig (5) + 2 clips (6) ≈ 55 cr total. If not riggable, regeneration ≈ 175 cr + rig/animate ≈ 55 cr.
- **Blender cleanup/QA pass:** needs Blender MCP back (addon is behind protocol 16). Until then Meshy rig/animate carries the mascot work.
- **More parallax layers / alternate art / reopening accepted screens:** only for a concrete defect, not by preference.
- **Later tranche features:** only on the Owner's word.

## Next commands (local, from `.worktrees/relief-tester/platform/apps/web`)

```
npx vitest run src/features/student/players/grid.plan-stars.test.ts src/features/student/chart/chart.test.ts
```
Then typecheck (`npx tsc --noEmit -p apps/web` from `platform/`) and build (`npx vite build` in `apps/web`).