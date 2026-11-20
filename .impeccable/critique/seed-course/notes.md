# Seed test course (GPT, 20 Nov): checks

- No screen: Impeccable / UI-UX not applicable (no screen). Data + migration + pgTAP only.
- Migration 20261120090000_operational_course_lesson_link.sql + seed/30_ops.sql + pgTAP operational_course_lesson_link.test.sql: pglast parse OK.
- typecheck 0; operations + scripts/migration: 236 files / 3405 pass.
- Full pnpm test: 12073 pass / 1 load timeout (PyStepsPlayer hook 10 s); PyStepsPlayer alone with --testTimeout=60000: 70/70 (fulltest-seed.log, pysteps-alone.log).
- Not run by GPT (Relief's): db reset, pgTAP.
