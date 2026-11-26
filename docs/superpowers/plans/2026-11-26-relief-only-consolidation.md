# Relief-Only Consolidation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Relief is the only active operator.

**Goal:** Give Relief one worktree, one active queue, and one evidence record without losing existing work or weakening release gates.

**Architecture:** Keep `relief/tester-1120` as the active checkout. Reconcile old lanes by reviewed change, not by wholesale merge. Archive recoverable work before retiring checkouts.

**Tech Stack:** Git worktrees, TEAM_CHAT, SUPERVISOR_UPDATE, Impeccable, UI/UX Pro Max, Blender, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-26-relief-only-workflow-design.md`.

## Global Constraints

- Preserve Rules 9, 11 and 13 and existing posting rules. No product merge to master, admin implementation, DB grant deletion, or deployment as part of cleanup.
- Shared docs may go to master by explicit path only. Historical logs are append-only. Do not delete dirty checkouts, branch refs or evidence without a reviewed retirement list and verified recovery.
- Keep Lantern Isles UI and Toybox 3D for Coding Knight; reuse approved art first. Do not change credentials, permissions, or hook configuration as part of inventory.

## Review Focus

- Dirty and untracked work survives retirement: Task 1 lists it and Task 4 verifies recovery.
- Already-integrated patches are not repeated: Task 2 checks patch equivalence and actual source.
- Missing design hook is recorded as a blocker, not assumed active: Task 3 checks runtime wiring and resolved design.
- Wrong route or fallback cannot stand in for the reported screen: Task 3 pins exact journeys and references.
- Missing proof or a dirty build cannot be signed off: Task 3 records exact candidate identity and preserves the reopened gate.

## Checkout triage (read-only snapshot)

12 checkouts: master, active Relief, and 10 older checkouts. Counts below are `git status --porcelain` entries, not counts of individual files inside untracked directories. Clean does not mean redundant or safe to remove.

| Disposition for inspection | Checkouts and status entries |
|---|---|
| Keep; do not clean | `prototype1` (master, 31); `relief-tester` (4: one tracked `journey.css` edit plus three local directories) |
| Review for current CK recovery first | `claude-ck-design` (10), `claude-ck` (385), `claude-ck-template` (8) |
| Clean; candidates for retirement after ref and session checks | `claude-base`, `gpt-ck-admin`, `gpt-g2`, `gpt-p4c` (0 each) |
| Deferred; preserve before considering retirement | `claude-p2-b1` (9), `claude-p4c-kit` (7), `gpt-g4` (6), `relief-ops-gate` (7) |

For the three CK checkouts, prioritize approved comps, original model/rig/animation sources and stills, provenance, and regressions including completion/XP-once. Match the actual paths and file content against Relief; use `git cherry` as a lead, not proof for squashed changes or untracked assets. Do not bring expired assignments, caches, duplicate binaries, or private credentials into Relief.

Retirement proof per checkout: record HEAD and retain its branch ref; preserve staged and unstaged changes and unique untracked files (explicitly inspect ignored material for unique sources); keep sensitive files only in appropriate private storage, never in Git. Verify the archive or referenced source can be restored, including a binary checksum and a patch recovery check where applicable. Confirm no session is still using the checkout and refresh status just before approval. For a dirty checkout, keep it in place unless a separately approved safe removal procedure is available. Do not use force removal. Do not delete refs or archives.

### Task 1: Establish the Relief checkpoint

- [ ] In `docs/SUPERVISOR_UPDATE.md`, record the current head, the uncommitted Rule 11 retraction and `journey.css` change, and the current Tester deployment separately. Do not mix unverified CSS into the workflow checkpoint.
- [ ] Create `docs/RELIEF_WORKSPACE_INVENTORY.md` with checkout, head, tracked/untracked status, ownership, recovery location and disposition. Start with `git worktree list --porcelain` and per-checkout `git status --porcelain`; summarize rather than publish private file contents.
- [ ] Post TEAM_CHAT START naming Relief as the sole active owner and the previous lanes as historical inputs.

### Task 2: Reconcile only relevant work

- [ ] Compare the CK design-hero and CK WIP branches first using `git cherry -v relief/tester-1120 <branch>` and inspect the relevant diffs and uncommitted files. Keep patch-equivalent changes out; confirm by content where squashes or binaries obscure history.
- [ ] Record each candidate as already integrated, needed now, deferred, or unknown. For a needed item record its exact source, intended destination, tests and provenance. Bring only verified needed items into Relief; do not import the admin, G4 or other deferred queues wholesale.
- [ ] Post HANDOFF with what was taken and what was preserved but deferred.

### Task 3: Make the gate usable before resuming product edits

- [ ] Verify the current hook status and Lantern Isles resolution; save the output. If missing, post BLOCKED for UI edits and identify the specific repair for approval.
- [ ] Inventory shared UI components, approved comps, approved asset-library sources, existing Meshy assets, 3D files and 2D fallbacks before requesting generation. Record provenance, license, visual fit and runtime cost for any proposed replacement.
- [ ] Use the existing visual recovery plan as the sole product queue. First reproduce the reported Tester routes and asset variants; restore the XP-once regression alongside visual captures. No new score until the real palette/mode, per-view approved reference comparisons, code checks and tool proof are complete.

### Task 4: Retire only verified checkouts

- [ ] List exact checkout paths proposed for retirement, their branch refs, where dirty/untracked work is preserved, and how to recover it. Verify recovery against a sample of preserved changes and assets; keep unknown items out of the removal list.
- [ ] Obtain approval for that exact retirement list before removing checkouts. Retain branch refs and archives unless separately approved for deletion.
- [ ] Verify with `git worktree list` and the inventory that only intended checkouts were retired; post REVIEW with recovery pointers and the one active next task.
