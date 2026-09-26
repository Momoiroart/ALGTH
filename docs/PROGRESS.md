# Algorithmics Thailand progress

Updated 26 September 2026

## Current status

The owner approved the backup and then explicitly requested continuous implementation across all phases while away. That later instruction supersedes the build prompt's phase-by-phase approval stops. Work continues in `platform/`, with local commits only and no push. Original application sources remain preserved.

The supplied hosted Supabase URL and publishable key are now in ignored `platform/apps/web/.env.local`. The public Auth endpoint verified them successfully. The hosted platform schema is not installed yet; the Supabase management integration was suggested and still needs connection. Browser tests use a separate local backend and port, so synthetic accounts never reach the hosted project.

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

## Current implementation and evidence

- Phase 0 baseline: TypeScript and production build passed; 20/20 browser checks passed in Thai/English at phone/desktop sizes, including accessibility, keyboard use and a real database round trip. Nine local database health assertions passed. Production dependency audit found no known vulnerabilities.
- Local Docker services now bind explicitly to loopback; actual non-loopback connection attempts were rejected. An independently reproduced Docker exec protocol-switch hang was fixed; the foundation reset will recheck the full path.
- Latest unit run: 61 passed, one Unix-only half-close test skipped on Windows. The skip is documented in that test and is not a product gate.
- Foundation: 14 tenant-scoped tables, role helpers, account/preferences procedures and row-level policies written; synthetic two-organization seed and policy checks are being completed.
- Authentication: real Supabase sessions, student username login, adult email login, first-password gate, role selection, frozen-account handling and theme preferences written; route integration and Edge runtime validation in progress.
- Luau: all 18 original lessons and the real bounded WASM runtime, Three renderer and editor ported. The new lesson shell follows the requested desktop 4:4:2 placement and mobile tabs. TypeScript surfaced missing Three/engine declarations; those are being fixed before the integration gate.
- Edge functions: account provisioning/reset, first-password change, parent invitation/acceptance and account freezing implemented. Pure validation tests passed; actual local Edge integration remains to be run.
- Preserve the latest owner's choices: React 19; continue autonomously; configure their hosted project; no push. Do not infer physical-device, robot, payroll-reconciliation or live-pilot completion from automated tests.

## Roadmap status

| Phase | Status | Gate evidence |
| --- | --- | --- |
| 0 Audit and setup | Baseline verified; infrastructure hardening under recheck | Backup, build, 20 browser checks, 9 database checks |
| 1 Foundation | In progress | Auth/UI/schema written; policy and Edge integration pending |
| 2 Student core | In progress | 18 lessons and actual runtime ported; integration pending |
| 3 Rewards and world | Not started | None |
| 4 Teacher studio | Not started | None |
| 5 Parent view | Not started | None |
| 6 Operations | Not started | None |
| 7 Robotics course | Not started | None |
| 8 Cloud and pilot | Public connection verified; management access pending | Public Auth settings returned 200; platform RPC absent |

Open questions and options are in `AUDIT.md` sections 7 and 8. Later owner instructions authorize continued implementation and hosted configuration; elapsed time is not used as consent. Private historical data stays outside logs, fixtures and commits. Physical robot/device validation and a two-week pilot require later real-world participation.
