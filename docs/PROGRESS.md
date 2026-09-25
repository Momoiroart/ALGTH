# Algorithmics Thailand progress

Updated 26 September 2026

## Current status

The owner approved the audit and authorized setup after backup on 26 September 2026. Phase 0 setup is in progress in `platform/`. The app-to-local-Supabase gate has not yet passed; subsequent phases remain unstarted.

## Verified backup before setup

- `backups/20260926-021435-before-platform/source.zip`: 106 files, 27,666,275 bytes. Every ZIP entry was read back and matched against its source SHA-256.
- `history.bundle`: 14,186,126 bytes; `git bundle verify` passed with complete history through `ed7881f`.
- The backup includes uncommitted plans, build prompt, audit and exclusions. Ignored teaching-history data, credentials, dependencies, generated output and browser-local drafts are excluded.
- Restore instructions and artifact/per-file hashes are alongside the backup.

## Phase 0 completed

- Read the build prompt, `Plan.md` and `Plan.docx` completely.
- Shared the requested ten-point understanding; included it in the audit.
- Verified matching normalized plan content, including all 12 Word tables.
- Audited Robotics, the actual `D:/LuauGame - Copy` folder and SalaryRevision using three independent source reviews.
- Identified reusable engines, renderers, learning components, themes, pay/date utilities and matching logic.
- Copied the verified pay-rate and adjustment rules into the audit, with source references and wording/calculation conflicts.
- Confirmed private-history shape/counts without exposing records. Added the required `data/` ignore rule and verified that no files under it are tracked.
- Passed 14 synthetic checks of the existing pay/date utilities. No private records were used.
- Recorded current setup-tool availability without installations, database connections or service startup.

## Decisions made during the audit

- Preserve all three application source trees; only audit documentation and the required privacy exclusion were changed.
- Use `D:/LuauGame - Copy` as the actual folder corresponding to the prompt's `D:/Laugame-copy` spelling.
- Treat pay calculations as observed implementation, not newly approved business policy.
- Follow the explicit audit approval gate before the roadmap's setup work.
- Keep historical test results distinct from fresh audit evidence.
- Owner explicitly chose React 19 to reuse existing components; the plan's React 18 baseline is superseded by that choice.
- Create the new pnpm workspace under `platform/` and retain all original application sources.
- Use pnpm 10.34.5: the latest pnpm 12.6.0 npm Windows launcher failed reproducibly; its Node entry point worked, isolating the fault to the launcher. The pinned 10.34.5 launcher and installation passed.
- Phase 0 connectivity uses a tableless, invoker-rights PostgreSQL health function. Identity, organization tables and role enforcement belong to Phase 1.

## Still to do in Phase 0

1. Finish local Supabase startup, reset from migrations/seed, and pgTAP checks.
2. Verify TypeScript, unit tests, build and browser tests for all four preview routes in Thai/English at phone/desktop sizes.
3. Capture evidence and independent review, then make local commits without pushing.
4. Show the completed Phase 0 gate and wait for owner approval before Phase 1.
5. Resolve remaining responsive, renderer, class-model and operational decisions before their respective implementation phases (see `AUDIT.md`).

## Roadmap status

| Phase | Status | Gate evidence |
| --- | --- | --- |
| 0 Audit and setup | Audit approved; verified backup; setup in progress | Backup hashes/bundle verified; setup test results pending |
| 1 Foundation | Not started | None |
| 2 Student core | Not started | None |
| 3 Rewards and world | Not started | None |
| 4 Teacher studio | Not started | None |
| 5 Parent view | Not started | None |
| 6 Operations | Not started | None |
| 7 Robotics course | Not started | None |
| 8 Cloud and pilot | Not started | None |

Open questions and options are in `AUDIT.md` sections 7 and 8. No platform implementation, cloud deployment, data import, push or phase advancement is authorized by elapsed time alone.
