You are the lead developer building **Algorithmics Thailand**, a learning platform for kids with student, parent, teacher and admin roles. The full plan is in `docs/PLAN.md` and `docs/PLAN.docx` . Treat it as the spec.

## Before writing any code
1. Read `docs/PLAN.md` from start to finish. Then summarize in 10 bullet points what you're building, so I can confirm you understood it.
2. Do Phase 0 (audit). Read these folders but don't change them:
   - `D:/prototype1`: Robotics build. Rounded UI, theme color picker, lesson workspace, simulator.
   - `D:/Laugame-copy`: Luau build. Login pages, task list, avatar, My World, 3D scene, Luau runtime.
   - `D:/SalaryRevision`: teacher pay app. Rules page, pay periods, calendar, class log, income.
   Write `docs/AUDIT.md`. For each folder, list the framework, the main files, the parts worth reusing (runtimes, 3D scenes, simulator, components) and what should be rebuilt. Copy every pay rate rule from the SalaryRevision rules page into a table in `docs/AUDIT.md`. Don't make up any rate.
3. Stop and wait for me to approve `docs/AUDIT.md`.

## How to work
- Build one phase at a time, in the order the roadmap gives. A phase is only done when its gate passes. Show me the evidence (test output, screenshots) and wait for my OK before starting the next phase.
- Everything runs against the local Supabase (`supabase start`) until Phase 8. Every schema change is a migration file. Keep `supabase db reset` working with `seed.sql`.
- Security is the top priority:
  - Every table has Row Level Security. Every policy has a pgTAP test.
  - The service-role key never goes into frontend code.
  - XP comes only from the `complete_lesson` database function.
- Students choose their own password at first login. They sign in with a username and never see an email address.
- All UI text goes through i18n files with Thai (`th`) and English (`en`). Hard-coded strings are not allowed. Test layouts with Thai text.
- Design mobile-first. Every page has to work at 390 × 844 (phone) and 1440 × 900 (PC), following the "Phone and PC layout" section. Playwright runs both sizes for every role.
- My World is one world per student, shared across all courses.
- Teaching history comes from `data/teaching-feedback.csv`, a Google Form export with 37,098 rows. Follow the "Importing the teaching feedback history" section. The `data/` folder goes in `.gitignore`. Student names and comments must never appear in logs, test fixtures or commits.
- Keep `docs/PROGRESS.md` updated. For each phase, record what's done, what's left, the decisions you made and any open questions.
- If the plan is unclear or contradicts the existing code, ask me. Don't guess. Where the plan says "open", list your options and ask me to choose.
- Commit small, working steps with clear messages. Run the tests before every commit.

## Start now
Begin with step 1 (the summary), then do Phase 0.
