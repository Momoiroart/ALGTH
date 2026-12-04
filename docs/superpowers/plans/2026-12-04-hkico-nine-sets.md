# HKICO nine paper sets — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Serve the nine approved HKICO paper sets (Scratch 4/8/9, Blockly 4/5/6, Python 4/5/7; 20 questions each) through the existing SET 6–7 restricted-test path: content fetched per lesson from the private bucket, keys in `restricted_test_keys`, marked on the server, never in git or the bundle.

**Architecture:** Generalise the SET 6–7 path from "Scratch set N" to "(language, set)". A new catalog `restrictedPapers` lists the nine plus SET 6–7 with stable lesson IDs. The exporter, key builder, payload check, opening screen and catalog read it instead of hard-coded 6/7. Lesson/course rows ship as a migration (unpublished course for the 9, `completion_enabled false`, kind `trace`), like the SET 6–7 seed rows. Access follows the Director's answer to QUESTION HKICO-OPEN-ACCESS (Task 5).

**Spec:** `D:/ALGTH-Work/runs/ALGTH-Engineer/20261204-engineer2-supervisor/hkico/integration-readiness.md`, `SOURCE-REVIEW.md`; TEAM_CHAT Director 11:33 (sets), 12:21 (Scratch 8 Q4 label A), QA 12:47 (gate); wiring map from the 13:5x read-only survey (below).

## Global Constraints
- Keys, PDFs, private text and `*.private.*` files never enter git, the bundle, logs or chat. Only content-addressed payload/media + private SQL produced outside the repo.
- Blockly 6 and Python 7: delivered, but no key rows (right_id null = shown, never marked) until the source owner answers.
- Scratch 8 Q4: option labels A–E, first option labelled A on screen and in its accessible name; text, image, order unchanged.
- SET 6–7 behaviour and IDs unchanged (`f1800000-…-0006/0007`, version `hkico-sc-supplied-2026-11-v1`).
- TH/EN, keyboard, 390×844 + 1440×900; Code/Task/Stage layout as SET 6–7.
- Local synthetic data only; uploading to Preview/production storage and loading keys is the Owner's step.

## Review Focus
1. Same set number in two languages (Scratch 4, Blockly 4, Python 4) → three distinct lessons, IDs, slugs and key rows. (Task 1 test `set numbers repeat across languages`.)
2. A Blockly/Python payload must pass the payload check (today `language === 'scratch'` only). (Task 2.)
3. A key file for set 6 of Blockly must never write rows for Scratch 6. (Task 1 `keys are scoped by language`.)
4. A paused set (Blockly 6, Python 7) shows every question and never marks or scores. (Task 3 pgTAP.)
5. Old SET 6–7 opens, marks and resumes exactly as before. (All tasks keep the existing tests green.)

## Survey facts this plan relies on (file:line under platform/)
- Bundle IDs: `apps/web/src/features/student/players/restrictedTests.ts:2-9` (sets [6,7]); routing `players/trace.tsx:14-15`; opening regex `LessonOpening.tsx:17` (`…00000000000[67]$`).
- Payload check `players/restrictedLessonClient.ts:28-62` (scratch only, 5 options, withheld).
- Export/keys: `scripts/export-restricted-lessons.mjs`, `scripts/restricted-test-keys.mjs:16-20,159-191` (`EXPECTED_SETS`, `lessonIdFor(set)`), `scripts/recut-restricted-media.mjs:11` (`s[67]-q`).
- DB: `migrations/20261117233000_restricted_lesson_delivery.sql` (scopes, resources, bucket, `authorize_restricted_lesson`), `migrations/20261119000000_restricted_test_marking.sql` (keys, rounds, `restricted_test_scope`). Both require an open class + `class_courses` pin.
- Rows today only in `seed/20_learning.sql:545-553`; catalog `courses/posn/src/catalog.ts:7-9`; course map `courseMapModel.ts:83`.

---

### Task 1: One catalog for restricted papers (language + set)
**Files:** Create `courses/posn/src/restrictedPapers.ts` (+ test). Modify `apps/web/.../restrictedTests.ts`, `scripts/restricted-test-keys.mjs`, `scripts/recut-restricted-media.mjs`, `LessonOpening.tsx`, `courses/posn/src/catalog.ts`.
**Produces:** `type PaperLanguage = 'scratch' | 'blockly' | 'python'`; `restrictedPapers: readonly { language; set: number; slug: string; lessonId: string; courseVersionId: string; marked: boolean }[]` — SET 6–7 entries keep their IDs; new IDs `f1810000-0000-4000-8000-0000000L00SS` (L = 1 scratch, 2 blockly, 3 python; SS = set); `marked:false` for blockly 6 and python 7. `paperFor(lessonId)`, `isRestrictedLesson(lessonId)`.
- [ ] Tests: 11 entries; IDs unique; `set numbers repeat across languages` (scratch/blockly/python 4 differ); SET 6–7 IDs/slugs equal today's; `keys are scoped by language` (`keysSql` for blockly 6 never names a scratch lesson ID); recut accepts `b4-q01`/`p7-q20`-style IDs. Red → implement → green → commit.

### Task 2: Payload check accepts the three languages
**Files:** `players/restrictedLessonClient.ts` (+ test).
- [ ] Test: a synthetic Blockly and Python payload with 20 steps × 5 options passes; a payload whose `language` differs from the catalog entry is refused; Scratch rule unchanged. Implement: allowed language = the catalog entry's. Commit.

### Task 3: Rows + paused sets (migration + pgTAP)
**Files:** `supabase/migrations/20261204150000_hkico_paper_sets.sql`; `supabase/tests/database/hkico_paper_sets.test.sql`.
- [ ] Unpublished course `hkico-papers`, version `hkico-papers-2026-12-v1`, three modules (Scratch/Blockly/Python), nine lessons (kind `trace`, `completion_enabled false`, `xp_reward 0`, `check_ids '[]'`). pgTAP with synthetic scope/resource/key rows: a classed student opens and marks Scratch 4; Blockly 6 with null right_id shows but `check_test_answer` never says right/wrong and `finish_test_round` gives no score; scratch 4 keys never mark blockly 4. Parse-check, `migration up --local`, red → green → commit.

### Task 4: Player + opening screen for Blockly/Python + Scratch 8 Q4 label
**Files:** `players/RestrictedTestPlayer.tsx`, `LessonOpening.tsx`, i18n student.en/th (paper titles), tests.
- [ ] DOM tests with a mocked transport: Blockly 4 and Python 4 render 20 questions with A–E; Scratch 8 Q4 first option shows "A" and its accessible name starts with "A"; paused set shows a plain "practice, not scored" line (TH/EN). Implement, commit.

### Task 5: Access without a class — Director 13:56 chose A (DIRECTOR-HKICO-OPEN-ACCESS-1355)
Only the nine sets, when lesson + version are published and the per-lesson flag is on. SET 6–7 and other lessons keep class access; a class named in the request is still checked. Edge takes the verified session; RPCs use the verified caller. Blockly 6 / Python 7: submit and save, no marking, right/wrong or certification. QA checks (1) list + direct link → correct set content and pictures from Edge, (2) submit, save, reload, server score for approved sets, resubmit rule; classless, other org, other account, unopened lesson/version, same set number across languages, old SET 6–7.

**Design (14:10):** `restricted_lesson_scopes.class_id` becomes nullable; a class-free scope (class_id null) is unique per (org, course_version, lesson) by a partial index. `authorize_restricted_lesson` and `restricted_test_scope` gain an org branch used only when the caller sends no class: scope.class_id is null, lesson.open_to_org_version = content_version, course and course_version published, same profile/onboarding/student-only checks with the verified actor (Edge p_actor; RPC auth.uid()). A class sent in the request keeps the class branch exactly as today. Key rows: Blockly 6 / Python 7 get 20 null rows (shown, never marked). The migration adds rows with open_to_org_version NULL; the Owner's private install (scope + resource rows, bucket files, keys) also sets the flag, so a lesson never lists before its content exists. Client: Edge body and marking RPC accept classId null for papers only; LessonPage sends null when no class holds the paper. Course map ships `hkico-papers` slugs at its version.

Original question:
Readiness item 1 asks for list + direct link without a class; Director 13:05 limited open access to Mars only. If approved: reuse `lessons.open_to_org_version` and `lesson_open_to_org`, extend `authorize_restricted_lesson` and `restricted_test_scope` to accept it (scope row still required), let the client send no class (`restrictedLessonClient` UUID rule), pgTAP same matrix as Mars. If not: classes only (as SET 6–7).

### Task 6: Local private install + verify
- [ ] Use Engineer2's offline export (`offline-draft-export-v2-clean/`) to load payload/media into the LOCAL bucket and synthetic keys (never commit; files stay on D:). Probe: list + direct link, answer → lock → right/wrong, finish → score, paused set shows no marks, Scratch 8 Q4 label, TH/EN 390/1440; SET 6–7 regression. Self-score, detector, HANDOFF.
