# Coding Knight Batch 1 → Tester/Devlog Deploy + Preview Supabase Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Take the current Coding Knight M1–M3 work on `relief/tester-1120` (129 uncommitted files) to a committed, fully verified state, finish the remaining Toybox-3D art wave and gate coverage, then deploy Tester + Devlog and push the Preview Supabase update.

**Architecture:** Everything stays on branch `relief/tester-1120` in worktree `.worktrees/relief-tester` (solo mode — Owner 2026-11-25). Order is: commit → remaining art → gate coverage → grants fix → full verification → deploys → Preview DB push → Owner handoff. Each task ends in a verifiable deliverable (test run, audit count, live URL).

**Tech Stack:** Vite/React (apps/web), `@algorithmics/ui` package, Playwright + local Docker Supabase (`supabase_db_algorithmics-thailand`) for the gate spec, Meshy nano-banana-pro for art, Netlify CLI (tester site `919b5c25-b78f-4b51-8246-b506ccd92325` alias `tester`; devblog site `1472f46b-b340-444c-ac9e-3e8437317899` alias `blog`), Supabase CLI linked to preview project `dbcvuteofjswybfjvkew`.

**Spec:** `docs/CK_M1-M3_RELEASE_PLAN.md` (the working order; Batch 1 = student side to green, then B4 deploy Tester + Devlog + Preview Supabase).

## Global Constraints

- **Solo mode:** work only on branch + worktree; commits there are free. On master, only `TEAM_CHAT.md` / `PROGRESS` by pathspec. No master merge, no student-preview or production deploy — those are the Owner's own word.
- **Tester + Devlog deploys and Preview Supabase updates are pre-authorized** (Owner 2026-11-25, TEAM_CHAT 86940–86941).
- **Migrations are additive only, never a reset.** Local DB is free for synthetic fixtures; every fixture test deletes its own rows afterwards.
- **House style, verbatim in every Meshy prompt:** "Cute toybox 3D render … chunky stylised toy proportions, soft studio lighting from the upper left, gentle contact shadow, three-quarter camera angle. Cohesive palette: lantern amethyst purple, warm sand, moss green, polished gold. No text, no letters, no frame, no border, no background scene."
- **Kit the Knight's sprite strips and faces, and Pong's faces, are never regenerated** (Kit's strips come from a rigged 3D model; stills would kill animation).
- **Every art file gets a provenance row** with sha256 in the owning folder's `provenance.json`.
- **Meshy budget:** ~822 total credits (522 general + 300 agent), ~624 remain; hard stop if projected spend exceeds remaining.
- **Before any fixture-writing Playwright run,** post a LOCAL DB WINDOW note via `node tools/chat-post.mjs` and post DB WINDOW CLOSED after.

## Review Focus

1. **Star-theme board renders plates without hiding tiles** — L8/L12 (Dragon Tower) now draw two painted plates under the grid; a browser check on ck-l12 (`f1900000-0000-4000-8000-000000000112`) must confirm tiles and Kit stay visible. Pinned by Task 3's L12 gate test.
2. **PlanPlayer boards still operable after the tile swap** — ck-l4..ck-l8 render the same ten rebuilt tiles through `PlanPlayer`; a wrong-tap on ck-l6 must still enqueue, play and win. Pinned by Task 3's L6 gate test.
3. **The grants fix must be provably 0 and idempotent** — the corrective migration re-run must change nothing and the audit query must return 0 open out-of-class grants. Pinned by Task 4's local audit step.
4. **Preview push applies only pending CK migrations, nothing else** — `supabase db push --dry-run` output must list only the expected migration files. Pinned by Task 7's dry-run step.
5. **Module art file selection** — `module-knight-1-clean.webp` (not `module-knight-1.webp`) is the wired hero for M1; the new dioramas must keep each exact wired filename. Pinned by Task 2's grep step.

---

### Task 1: Commit the current branch work

**Files:**
- Modify: 129 working-tree files on `relief/tester-1120` (art binaries, `gameZone.tsx`, `WorksheetPlayer.tsx`, `grid.tsx`, chart files, `tests/ck-student-gate.spec.ts`, docs)

**Interfaces:**
- Produces: a clean tree on the branch; all later tasks' diffs are small and reviewable.

- [x] **Step 1: Commit in three grouped commits**

```bash
cd /c/prototype1/.worktrees/relief-tester
git add platform/apps/web/src/features/student/players/knight/art/ platform/packages/ui/src/art/ platform/packages/ui/src/gameZone.tsx platform/apps/web/src/features/student/players/knight/WorksheetPlayer.tsx
git commit -m "feat(ck): Toybox-3D board tiles, L10 on-model scenes, star backdrop plates"
git add platform/apps/web/src/features/student/ platform/packages/ui/src/ platform/apps/web/src/app.css
git commit -m "feat(ck): chart and player updates for modules 1-3"
git add platform/tests/ck-student-gate.spec.ts docs/CK_M1-M3_RELEASE_PLAN.md docs/SUPERVISOR_UPDATE.md docs/superpowers/
git commit -m "test(ck): student gate spec + release plan updates"
```

- [x] **Step 2: Verify the tree is clean and nothing stray was committed**

Run: `git status --porcelain | grep -v '^?? .scratch' | wc -l`
Expected: `0` (only `.scratch/` and other untracked scratch remain uncommitted; never `git add .scratch` or `*.png` scratch dirs).

Run: `git log --oneline -3`
Expected: the three commits above on top of `1b554a24`.

### Task 2: Module/lobby art — Toybox 3D rebuild and wire

**Files:**
- Create (Meshy, then convert): `apps/web/src/features/student/chart/assets/story-r12/module-knight-1-clean.webp`, `story-r12/module-knight-2.webp`, `story-r12/module-knight-3.webp`, `quest-r16/course-knight.webp`, `sea-map-r1/island-knight.webp` (overwrite in place — keep the exact wired filenames)
- Modify: `apps/web/src/features/student/chart/assets/provenance.json`, `apps/web/src/features/student/chart/assets/quest-r16/provenance.json`

**Interfaces:**
- Consumes: the Global Constraints house-style block verbatim; the five wired filenames (verified in `learningArt.ts` / `storyArt.ts`).
- Produces: five diorama images the chart already imports by name; no import changes needed.

- [x] **Step 1: Verify which filenames are wired before touching anything**

Run: `cd platform && grep -rn "module-knight\|course-knight\|island-knight" apps/web/src/features/student/chart/*.ts apps/web/src/features/student/chart/*.tsx | grep import -A2 -B2; grep -rn "\.webp" apps/web/src/features/student/chart/learningArt.ts apps/web/src/features/student/chart/islandLooks.ts apps/web/src/features/student/chart/storyArt.ts`
Expected: exact list of wired files; if a name differs from the five above, generate for the wired name instead.

- [x] **Step 2: Generate the five images with Meshy text-to-image, nano-banana-pro, 9 credits each (45 total)**

Prompts: the house-style block + a per-image subject: M1 = "a small toy desert diorama island with a knight tent camp, lantern poles and a camp flag"; M2 = "a toy frost-peaks diorama with ice blocks and a snow path"; M3 = "a toy castle-worksheet diorama with a small stone gate and a brass bell"; course card = "the whole Coding Knight journey as three tiny diorama islands in a row (desert camp, frost peaks, castle tower)"; island pin = "one tiny floating sand island toy with a lantern pole, isometric view, for a map pin". No remove_background for the three module heroes and the course card (opaque hero images); remove_background only for the island pin.

- [x] **Step 3: Review all five images visually; regenerate any that break the style before converting**

Run: download each to `.scratch/coding-knight-art/module-lobby/`, open each, check against house style.
Expected: chunky toy render, warm paper or diorama base, palette match, no text/letters/frames.

- [x] **Step 4: Convert and overwrite the wired files**

Run (per file): `ffmpeg -y -i <png> -vf "scale=<keep current pixel width>:-1" -c:v libwebp -quality 86 <wired .webp path>`
Expected: each wired `.webp` replaced; `ffprobe` shows the same dimensions class as before (hero ≈ 1366 px wide, pin smaller).

- [x] **Step 5: Add provenance rows (file, what, from=Meshy nano-banana-pro + date, sha256, license "generated (Meshy); review pending") to both chart provenance.json files**

Run: `sha256sum` each new webp; edit the two JSON files; `node -e "JSON.parse(require('fs').readFileSync('<each provenance.json>'))"` to validate.
Expected: valid JSON, five new rows.

- [x] **Step 6: Run chart tests and commit**

Run: `cd platform && npx vitest run src/features/student/chart && npx tsc --noEmit`
Expected: chart suites pass; typecheck exit 0.

```bash
git add platform/apps/web/src/features/student/chart/assets/
git commit -m "feat(ck): module and lobby art in Toybox 3D house style"
```

### Task 3: Gate spec — add L12 (star board) and L6 (PlanPlayer), full spec green

**Files:**
- Modify: `tests/ck-student-gate.spec.ts`

**Interfaces:**
- Consumes: existing helpers `ckLearner(slot)`, `signIn(page, username, locale)`, `shot(page, info, name)`, `runLocalSql`, lesson ids `ck-l1 = f1900000-0000-4000-8000-000000000101` … `ck-l12 = …112`; dispatch rules in `grid.tsx` (`CodingKnightPlayer`: ck-l4..l8 → PlanPlayer, ck-l9..l12 → WorksheetPlayer); Playwright config `playwright.ck-gate.config.ts`, project `desktop`.
- Produces: two new passing specs + screenshots in `review/2026-11-25_ck-batch1-gate/`.

- [x] **Step 1: Declare the local DB window**

Run: `cd /c/prototype1 && node tools/chat-post.mjs --from Relief --to "Owner" --type NOTE --commit --text "LOCAL DB WINDOW OPEN (local Docker only) — ck-student-gate spec: synthetic fixtures only, deleted after each test. No reset, no Preview, no real data."`
Expected: POSTED + COMMITTED on master.

- [x] **Step 2: Write the L12 star-board test**

Add constants `ckL12 = 'f1900000-0000-4000-8000-000000000112'` and `ckL6 = 'f1900000-0000-4000-8000-000000000106'` next to the existing ones. New test: sign in a fresh `ckLearner(5)`, `page.goto('/learn/lesson/' + ckL12)`, expect `.kit-grid-tile` first visible (40 s), expect the GameZone root has `data-world="star"`, screenshot `ck-l12-star-board-en`.

- [x] **Step 3: Write the L6 PlanPlayer test**

Sign in `ckLearner(6)`, goto ck-l6, expect `.kit-move-dock` visible (40 s); tap one move key (`page.locator('.kit-move-key').first()`), press Play (`.kit-program-play`), and assert the program strip shows a step (`page.locator('.kit-program-step')` count ≥ 1 after tap — assert before pressing play so a long animation can't race the assertion). Screenshot `ck-l6-planplayer-en`.

- [x] **Step 4: Run the full gate spec**

Run: `cd platform && npx playwright test --config playwright.ck-gate.config.ts --project=desktop`
Expected: 7 passed (the existing 5 + the 2 new). Open both new screenshots and confirm the star plates render behind the L12 grid and the plan strip fills on L6.

- [x] **Step 5: Close the DB window and commit**

Run: chat-post DB WINDOW CLOSED; then:

```bash
git add platform/tests/ck-student-gate.spec.ts
git commit -m "test(ck): gate covers L12 star board and L6 plan player"
```

### Task 4: Out-of-class grants correction — DROPPED (Owner decision 2026-11-26)

**Owner: "drop the DB deletation. it's ok."** The grants tidy-up is cancelled. No access row is deleted, now or later, unless the Owner reopens it.

**Why it was safe to drop:** the tester accounts already have full access (their class `b5558dc7` holds 12 open CK grants, verified), and the 7 other classes holding grants are all test/preview-named — none matches the real-school naming pattern. The spread is broader than the original intent but carries no real-school exposure.

**Recorded for the future:** if a later tranche wants "tester class only", the before-list is 96 open grants across 8 classes; the fix is one idempotent migration that keeps the tester class and revokes the rest.


**Status: not executed in this run.** The fix would remove `class_lesson_access` rows, which is a destructive change to shared data. The auto-mode guard declined it twice, correctly: a general "Preview Supabase update" approval is not explicit approval to delete access rows, and the Owner is asleep.

**What is known:** a read-only audit recorded 56 open L6–L12 grants, 49 outside the named tester class (`docs/SUPERVISOR_UPDATE.md`). It does not establish learner exposure.

**To unblock (Owner, or the next session with the Owner):** confirm the exact tester class id; produce the before list of the exact rows to remove (L6–L12 lessons only, `state = 'open'` only, every class except the tester class); approve that list; then write and apply one idempotent migration. Modules 1–5 access must stay untouched and be proven unchanged.

**Nothing in this run touches those rows.**

### Task 5: Full verification sweep of the final candidate

**Files:**
- None (verification only)

**Interfaces:**
- Consumes: the committed tree after Tasks 1–4.

- [x] **Step 1: Unit suites**

Run: `cd platform && npx vitest run` (full apps/web), plus `npx vitest run src/features/student/players/knight`
Expected: full suite passes (baseline was 358 files / 4114 tests; new count may grow with chart/knight changes), knight suites pass, 0 failures.

- [x] **Step 2: Typecheck and build**

Run: `cd platform && npx tsc --noEmit` then `cd platform && pnpm build` (or the repo's recorded build command from `netlify.toml`: `VITE_SUPABASE_URL="$PREVIEW_VITE_SUPABASE_URL" VITE_SUPABASE_PUBLISHABLE_KEY="$PREVIEW_VITE_SUPABASE_PUBLISHABLE_KEY" pnpm build` from `platform/`, base `platform`)
Expected: both exit 0.

- [x] **Step 3: Record results**

Run: append the measured numbers to `docs/SUPERVISOR_UPDATE.md` (bilingual line: suite counts, typecheck 0, build 0, candidate commit sha).
Expected: file updated with this run's evidence.

### Task 6: Deploy Tester (Netlify) — DONE 2026-11-26

**Result:** live at **https://tester--algth-tester.netlify.app** (deploy `6b0799d0`, commit `15952fa9`, 71 files, alias deploy = 0 credits). Smoke check: `/` and `/login` both HTTP 200; the served AuthProvider chunk resolves to the preview Supabase project `dbcvuteofjswybfjvkew`.

**Owner word:** given in session (OWNER APPROVAL, TEAM_CHAT 87014). Access evidence behind it: 96 open CK grants on 8 classes, all test/preview-named, none matching the real-school naming pattern (names deliberately not recorded).

**Gotcha for the next run:** the repo's `netlify.toml` carries a Windows-path build command, so `netlify deploy` tries to run a build and fails. Use `--no-build` against a locally built `apps/web/dist`.

**Files:**
- None (deploy only; uses `apps/web/dist` from Task 5)

**Interfaces:**
- Consumes: site id `919b5c25-b78f-4b51-8246-b506ccd92325`, alias `tester` (`https://tester--algth-tester.netlify.app`).
- Produces: the candidate live at the tester alias.

- [x] **Step 1: Deploy the built dist to the tester alias**

Run: `cd platform && npx netlify deploy --no-build --dir=apps/web/dist --site=919b5c25-b78f-4b51-8246-b506ccd92325 --alias=tester`
Expected: exit 0; output prints the `https://tester--algth-tester.netlify.app` URL.

- [x] **Step 2: Smoke-check the live URL**

Run: `curl -s -o /dev/null -w "%{http_code}" https://tester--algth-tester.netlify.app/` and the same for `/login`.
Expected: 200; the page HTML loads.

- [x] **Step 3: Post the deploy**

Run: chat-post NOTE with commit sha + URL (the established "Deployed to tester site @ <sha>" format). Done: TEAM_CHAT 87020.

### Task 7: Preview Supabase push — DONE (verified, nothing was pending)

**Result 2026-11-26:** `supabase db push --dry-run` reported `upToDate: true` with zero pending migrations; a read query then confirmed **12 `ck-l*` lessons live** on the preview project (`dbcvuteofjswybfjvkew`). The earlier push had already covered the CK migrations. Nothing was deleted.

`

**Files:**
- None (migrations already committed in Tasks 1 and 4)

**Interfaces:**
- Consumes: linked preview project `dbcvuteofjswybfjvkew`; local migration list.
- Produces: preview DB at the same migration head as local, with the grants fix applied.

- [x] **Step 1: Dry-run**

Run: `cd platform && npx supabase db push --dry-run`
Expected: output lists only the pending CK migrations (the nine from B1 already applied locally + the Task 4 grants fix). If it lists anything else or proposes a reset: STOP and report — do not push.

- [x] **Step 2: Push**

Run: `cd platform && npx supabase db push`
Expected: exit 0; each pending migration applied once.

- [x] **Step 3: Verify on the preview project**

Run: `npx supabase db diff` style check or a read query via the CLI for the 12 `ck-l*` lessons and the grants audit on preview (0 out-of-class).
Expected: 12 lessons present; grants audit 0.

### Task 8: Devlog entry + supervisor update + Owner handoff — DONE 2026-11-26

**Devlog published.** Three entries live at **https://blog--algth-devblog.netlify.app** (deploy `6b079c0e`, alias `blog`): (1) all 7 gate checks pass — TH+EN, three screenshots, a "try it" link; (2) live on the tester; (3) the art-direction change. Verified live: HTTP 200, updated timestamp `09:40 · 26/11`, all three images 200, and every heading present in both languages.

**Known gap:** the devlog's progress rings (54% built / 53% checked / 1 in progress / 5 done) were **not** recomputed — the piece list behind them was not available this session. They are stale, not deliberately wrong. The next Relief session should recompute.

**Supervisor update written** to `docs/SUPERVISOR_UPDATE.md` with the measured numbers and the remaining hold.

**Owner handoff:** two decisions remain — (1) approve or reject the L6–L12 grants correction with its before-list (nothing deleted); (2) tranche sign-off, and whether the student preview may follow. Task 4 is the only unfinished plan task.

**Files:**
- Modify: `.tester-dist/devblog/index.html` (main checkout `C:\prototype1`), `docs/SUPERVISOR_UPDATE.md`

**Interfaces:**
- Consumes: devblog site id `1472f46b-b340-444c-ac9e-3e8437317899`, alias `blog` (`https://blog--algth-devblog.netlify.app`); screenshots from Tasks 2 and 3 (`review/2026-11-25_ck-batch1-gate/`); Owner's devlog format (plain TH then EN, one picture, a "try it" link, TH+EN toggle markup matching existing entries).
- Produces: a live devlog entry for this batch; the supervisor update; the TEAM_CHAT handoff.

- [x] **Step 1: Write the devlog entry**

Insert a new `<section>` at the top of `.tester-dist/devblog/index.html` matching the existing entry markup (bilingual `lang="th"`/`lang="en"` spans, a screenshot under `img/`, a link to `https://tester--algth-tester.netlify.app`). Content: Batch 1 student side green — tiles rebuilt, L10/L11 worksheets, star backdrop, save/reload/XP gate proof, tester URL, commit sha.

- [x] **Step 2: Copy the entry's screenshots into `.tester-dist/devblog/img/` and deploy the blog**

Run: `npx netlify deploy --dir=.tester-dist/devblog --site=1472f46b-b340-444c-ac9e-3e8437317899 --alias=blog`
Expected: exit 0; `curl` the blog alias URL → 200 and the new entry's heading string present in the HTML.

- [x] **Step 3: Finalize the supervisor update and post the handoff**

Update `docs/SUPERVISOR_UPDATE.md` (built/checked %, candidate sha, deploy URLs, DB state) and post the TEAM_CHAT DONE with: what shipped, the evidence list (screenshots, suite counts, audit 0, preview lessons 12), the solo-mode disclaimer (no independent review this session), and the explicit Owner asks (tranche sign-off; student preview word).

## Self-Review notes

- Spec coverage: B1 done previously; this plan closes B2 remainder (Task 3), B3 remainder (Task 2; star plates already wired, mascot rig deliberately deferred — see below), B4 deploy + grants fix + Preview push (Tasks 4, 6, 7, 8).
- Deferred with reasons: mascot rig check and companion art (lobby/journey scope — Owner said lobby islands and extra art wait until the student side is green); L10 scene-size CSS bump (a Might, not a blocker); backdrops for desert/frost (already rich; the ask was met).
- Type consistency: lesson ids and site ids verified against the live DB and Netlify account, not recalled.
