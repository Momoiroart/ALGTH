# Coding Knight Recovery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish and verify Coding Knight Modules 1–3 and the companion refresh before releasing to Tester.

**Architecture:** Keep gameplay, art preparation, and release verification separate. One integrator owns shared player/catalog files and all remote operations.

**Tech Stack:** React, TypeScript, Vitest, Playwright, Supabase, Netlify, Meshy and Blender.

**Spec:** Owner’s agreed Modules 1–3 and cast-refresh scope; curriculum references in `exams/CodingKnight/Reference_Worlds_1-8/README.md` and `exams/CodingKnight/Lesson Capture REF/README_NOTE.md`.

## Global Constraints

- Preserve Kit’s existing gameplay model, sprites and animations. Preserve Module 1 IDs, drafts, stars and XP.
- Thai/English, keyboard and touch, light/dark, reduced motion. Check responsive sizing by available space, not only resolution.
- No bulk class unlock, guessed rollback, broad migration push, credential publication, or production deployment. Use a verified synthetic-only cohort.
- Mark assets separately as generated, downloaded, optimized, integrated and browser-verified. No duplicate paid jobs just to recover downloads.

## Review Focus

- Preview access outside the synthetic cohort; check both authorized and denied routes.
- Correct answers rejected after local success; assert exact server check IDs and save retry without duplicate XP.
- Repeat stops on the wrong block or loses a draft; exercise failure, reload and completion.
- Raw GLBs break animation or performance; verify clips and asset budgets before changing live registrations.
- Art looks right in one view but wrong in another; compare signed-in, 3D, Lite, reduced motion, and zoomed layouts.

## Checkpoints

- [ ] **Contain Preview risk.** Audit applied Module 2 and 3 access changes separately. Obtain before-images or authoritative change history through the approved operator. Prepare and locally rehearse an exact-key forward repair that aborts on drift; preserve later changes and progress. If before-images are unavailable, report that exact recovery is blocked; do not guess. Verify target and synthetic cohort before any remote repair.
- [ ] **Quarantine raw models for review.** Inspect current `characters-r2/wun.glb`, `characters-r2/tao.glb` and `desert-assets/pong.glb`; preserve generated originals under separate staging names and recover known-good runtime assets from a verified baseline without destroying unrelated changes.
- [ ] **Finish Module 3 locally.** Test real `WorksheetPlayer.tsx` dispatch for L9–L12, ordered choices, hints, wrong answers, resume, failed save retry and one completion. Align lesson versions and exact authored check IDs: L10 `curtain,bridge,bell,spotlight`; L11 `hop-loop,pause-after-loop`. Keep the applied migration immutable; prepare a forward correction and test it on isolated data. Finish illustrated scenes and replayable program examples with reduced-motion alternatives.
- [ ] **Finish Module 2 gameplay.** In `players/grid.tsx` and `knight/`, test and add editable bounded Repeat blocks with visible current iteration, distinct ice states, a required key and lock, and the torch/dragon-hearth finale. Cover all 36 stage solutions and actual learner flow, including invalid actions, retry, save/resume and one completion. Preserve L4/L5 scalar programs.
- [ ] **Finish lesson and navigation art.** Inventory the downloaded props, three heroes and Pong portraits before generating anything new. Optimize and wire ice, key, gate, dragon and other agreed props to real game states. Add dedicated text-free heroes and waypoint previews, preserve the full composition without stretching, and integrate desert/frost/dragon parallax plates with a calm fallback. Verify Knight map, module picker, lesson-aware lobby and after-sign-in resume. Fix HKICO fallback through desert place assets without changing POSN companion classification, and fix Focus reflow in the actual workspace.
- [ ] **Finish original cast.** Review Wun, Tao, Pong, Tumtum and Mok concepts as a set, prioritizing Wun’s jelly silhouette and Tao’s baby-turtle proportions. Reuse existing Wun/Tao/Pong GLBs if suitable; complete Tumtum/Mok GLBs, evolved looks and compatible accessories, Pong’s four matching moods, plus needed low-detail, sprite and still variants. Verify origins, material/texture budgets, animation clips and attachment contracts before replacing any runtime asset. Keep Kit unchanged. Confirm a priced model batch before new paid calls; use the official download tool.
- [ ] **Gate and release.** Run full typecheck, tests, build and diff checks on the exact candidate. Browser-check signed-in lessons, completion and authorized/denied access, existing M1 progress, light/dark, TH/EN, phone/tablet through 4K and zoom. Label emulation separately from physical Windows/TV checks. Ship only gated changes to the Tester alias and apply only independently reviewed synthetic-scoped Preview changes. Update bilingual DevLog and supervisor report with exact evidence, then resume the outstanding DevLog backlog.

**Parallel ownership:** worksheet verification, Module 2 mechanics, asset QA, preview/UI verification and DB recovery evidence can proceed independently. Only the integrator edits shared files, switches runtime asset registrations or publishes. A blocked task stays open; do not substitute a status post for its acceptance test.
