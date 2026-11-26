# Coding Knight Finish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax.

**Goal:** Finish all 12 lessons and the full 2D/3D refresh, verify the exact Tester release, and publish accurate release notes.

**Architecture:** Keep lesson state authoritative and art presentation separate. Stage derived assets under versioned filenames, retain existing runtime fallbacks until replacements are verified, and run local verification independently of hosted access remediation.

**Tech Stack:** React, TypeScript, Vitest, Playwright, Meshy, Blender, local image tooling, Supabase and Netlify.

**Spec:** Root `docs/PLAN_NOW.md`, Owner-approved Approach B, and `2026-11-25-coding-knight-recovery.md`. This checklist expands execution without changing the active plan.

## Global Constraints

- Relief works in the tester worktree. Post START in TEAM_CHAT and record evidence and open items in `docs/SUPERVISOR_UPDATE.md` and TEAM_CHAT at each phase boundary. No master merge or production deployment.
- Keep Kit unchanged. Reuse generated assets and task IDs. Price and confirm any genuinely missing paid batch before submission.
- Preserve existing lesson IDs, drafts, progression, XP and deliberate access settings. No bulk Preview writes or guessed rollback.
- Thai/English, keyboard/touch, light/dark, reduced motion, and responsive layouts. Distinguish emulated viewports from physical TV and Windows scaling evidence.

## Review Focus

- A wrong answer or partial run must not finish a lesson or award XP.
- Reload and failed saves must preserve work and not double-award completion.
- Images and models must decode/render in their intended states, not just resolve to filenames.
- 3D replacements must preserve animations, attachment points and Lite fallbacks.
- A direct lesson URL must not bypass cohort access rules.

## Steps

- [ ] **1. Pin the baseline and inventory.** Record branch, head and dirty scope. Audit `players/knight/art`, `chart/storyArt.ts`, `chart/learningArt.ts`, `packages/ui/src/gameZone.tsx`, `journey/models.ts`, `packages/lantern-art`, and `courses/posn/src/expedition.ts`. For each asset record source/task ID, derivative, consuming surface and generated/downloaded/wired/visually verified status. Include the five raw GLBs, four Pong moods, module heroes, existing waypoint/prop files and desert/frost plates. Do not repeat completed generation or destructive conversion.
- [ ] **2. Finish L1–L8 gameplay and visual states.** Extend `grid.plan-stars.test.ts` and Knight rule tests first: ice intact → cleared, repeat edits and invalid iteration feedback, key required before gate, and dedicated dragon/hearth activation required before finale win. Implement in `grid.tsx`, `knight/rules.ts` and the relevant task files; do not treat swapping the crab image as a dragon encounter. Verify all 36 authored M2 routes, keep L4/L5 scalar drafts working, and exercise all eight lesson routes in browser. Replace outstanding legacy tiles/rubble in scope and finish Dragon Tower backdrop; verify calm mode and backdrop seams.
- [ ] **3. Finish L9–L12 worksheets.** Add regression cases in `WorksheetPlayer.dom.test.ts` for wrong/incomplete answers, ordered input and retry. In `WorksheetPlayer.tsx`, add the scene illustrations, replayable program examples with a reduced-motion equivalent, and dedicated worksheet waypoints through `storyArt.ts`. Verify all four lessons signed in on an isolated synthetic stack: keyboard/touch, draft reload, corrected L10/L11 IDs, completion and no duplicate XP.
- [ ] **4. Finish the companion pipeline.** Process Wun, Captain Tao, Pong, Tumtum and Mok from the staged Meshy originals; restore a supported Blender connection or verified local processing route. Inspect silhouettes before binding; optimize to the agreed under-30k-triangle and under-3-MB targets, validate scale, clips, earned accessories and low-detail assets. Wire registered GLBs and matching stills across sign-in, lobby, map, Lite and story/evolved surfaces; verify Pong’s four reactions plus shared marker. Keep old files as recovery assets, not as unacknowledged default replacements.
- [ ] **5. Sweep the whole UI.** Playwright matrix: signed-out login, signed-in resume/lobby, course/module maps and all 12 lessons; TH/EN, light/dark, phone, tablet and desktop through 4K, reduced motion and zoom. Check HKICO poster fallback and real Focus two-panel reflow. Fail on bad asset responses, decode failures, blank or wrong artwork, unreadable states, clipping or unreachable controls. Open captures and record remaining physical TV/Windows checks separately.
- [ ] **6. Resolve Preview access in parallel.** Verify the exact linked project and synthetic cohort. Reconcile the 49 out-of-cohort L6–L12 grants against authoritative before-images. If unavailable, use an explicit scoped containment decision or a separately verified synthetic environment; never invent previous locks. Dry-run exact changes, preserve progress and unrelated rows, then prove positive and negative access including direct URLs. Recheck L10/L11 IDs; do not reapply the already applied correction.
- [ ] **7. Gate and deploy.** On one pinned candidate run `pnpm typecheck`, `pnpm exec vitest run --maxWorkers=2`, `pnpm --filter @algorithmics/web build`, and `git diff --check`. Run signed-in browser acceptance including existing M1 progress, L6–L12 completion, reload and XP. Verify bundle points at Preview. Deploy only to Tester after passing the access and candidate gates; smoke-test the deployed build with an allowed synthetic account and denied control.
- [ ] **8. Close the reports.** Update bilingual DevLog, `SUPERVISOR_UPDATE.md` and TEAM_CHAT with exact build/deploy ID, checks and verified art by surface. Keep any true residual issues open; then resume the remaining DevLog backlog.

**Execution:** Run local gameplay, art preparation and read-only access evidence in parallel where practical; serialize shared registrations, DB writes and publication. A release blocker stops only the dependent release step, not independent local work. After approval, do not request another GO between ordinary steps.
