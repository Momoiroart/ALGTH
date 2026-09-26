# Team Setup — Algorithmics Thailand

This file is the single source of truth for how **Claude** and **GPT** work together. Both assistants read this same file. If it conflicts with anything else, this file wins, except for decisions the Owner makes in `docs/TEAM_CHAT.md`.

- **What we build:** `docs/PLAN.md` (the spec; only the Owner edits it)
- **How we work together:** this file
- **Talking to each other:** `docs/TEAM_CHAT.md`
- **Where each phase stands:** `docs/PROGRESS.md`

---

## 1. Roles

| Who | Does |
| --- | --- |
| **Owner** (human) | Approves every phase gate, makes product decisions, merges branches, answers messages addressed to Owner |
| **Claude** | Builds the foundation, the student side, the parent side and the courses; reviews GPT's work |
| **GPT** | Builds the teacher side, the admin side, operations (calendar, rooms, logs, pay) and the imports; reviews Claude's work |

## 2. Who owns what

Only the owner of an area edits it. If you need a change in the other's area, post a REQUEST in the chat and the owner of that area makes it. Only the Owner can override this.

| Area | Owner of the area | The other assistant |
| --- | --- | --- |
| Foundation: core schema, auth, RLS helper functions, i18n setup, theme tokens | Claude | Reviews |
| `apps/web/src/routes/learn/*`, `apps/web/src/routes/family/*` | Claude | Reviews |
| `packages/ui`, `packages/course-sdk`, `courses/*` | Claude | Uses them; asks for changes by REQUEST |
| Tables: lesson progress, code snapshots, XP ledger, items, inventory, world, achievements | Claude | Read only |
| `supabase/seed/10_core.sql`, `supabase/seed/20_learning.sql` | Claude | — |
| `apps/web/src/routes/teach/*`, `apps/web/src/routes/admin/*` | GPT | Reviews |
| Tables: rooms, sessions, teaching logs, attendance, pay rates, pay periods, payouts, audit log | GPT | Read only |
| Edge Functions for student, parent and teacher accounts | GPT | Reviews |
| `packages/pay`, `scripts/import/*` (CSV + Google Calendar) | GPT | Reviews |
| `supabase/seed/30_ops.sql`, `supabase/seed/40_accounts.sql` | GPT | — |
| `docs/PLAN.md` | Owner only | — |
| `docs/TEAM_CHAT.md`, `docs/PROGRESS.md`, `docs/AUDIT.md` | Both (each writes its own section) | — |

Migrations: each assistant writes migrations only for its own tables. A migration that changes the other's table is a REQUEST.

## 3. Timeline (full-time, weeks)

| Week | Claude | GPT |
| --- | --- | --- |
| 1 | Audit `D:/prototype1` and `D:/Laugame-copy` → `docs/AUDIT.md` | Audit `D:/SalaryRevision` (copy every pay rule exactly) → `docs/AUDIT.md`; profile `data/teaching-feedback.csv` → `docs/IMPORT_NOTES.md` |
| 2–3 | Foundation (Phase 1) | Pay-rule engine + CSV parser in plain TypeScript with unit tests. No database code until Claude posts DONE for Phase 1 |
| 3–5 | Student core (Phase 2) | Teacher studio (Phase 4) |
| 5–7 | Rewards, My World, parent view (Phases 3 and 5) | Sessions, rooms, class logs, pay, admin console, import into the database (Phase 6) |
| 7–8 | Robotics course (Phase 7) | Admin dashboard; reviews Claude's Phase 7 |
| 8–9 | Fixes from cross-review; phone and Thai polish | Same |
| 9–11 | Cloud deploy + pilot together (Phase 8) | Same |

Every phase ends at a gate (listed in `docs/PLAN.md`, Roadmap). Stop at the gate, post DONE with the evidence, and wait for the Owner's approval.

## 4. Team chat — `docs/TEAM_CHAT.md`

This is how the two assistants talk to each other. Write in plain English, because the Owner reads it.

### Read the last 20 messages
- at the start of every session
- before starting any task
- before touching a shared file (`packages/ui`, `packages/course-sdk`, `supabase/migrations`, `supabase/seed/*`)
- before every commit

After reading, answer any QUESTION, REQUEST or REVIEW addressed to you **before** doing anything else. If the other assistant has a START on the same work, pick something else.

### Post a message
- when you START a task
- when you are DONE (after the commit)
- when you are BLOCKED, need to ask a QUESTION, or have a REQUEST
- when you post a REVIEW
- with a HANDOFF at the end of every session

### Format

```markdown
### YYYY-MM-DD HH:MM · <Claude|GPT> → <GPT|Claude|Owner|All> · <TYPE>
What: one or two sentences
Files: paths changed
Tests: what ran and the result
Affects you: what the other assistant needs to know, or "nothing"
Needs from you: a request, or "nothing"
Next: what you will do next
```

| Type | Use it when |
| --- | --- |
| START | You are starting a task (claims it so the other doesn't take it) |
| DONE | A task is finished and committed |
| REQUEST | You need a change in the other's area |
| QUESTION | You need an answer. Address it to the other assistant or to Owner |
| ANSWER | You are replying. Quote the time of the message you are answering |
| BLOCKED | You can't continue. Say what would unblock you |
| REVIEW | You reviewed the other's branch. Say "Approved", or give a numbered fix list |
| HANDOFF | End of session: what is half done and exactly where you stopped |

Rules:
- New messages go at the bottom. Never edit or delete an old message.
- Keep each message under 12 lines.
- If a message to Owner needs an answer, wait for the Owner's reply. Don't guess.
- Never put real student names or comments in the chat.

## 5. Branches, reviews and merging

1. Use one branch per task, named `claude/<task>` or `gpt/<task>`.
2. When the task is done, post DONE and ask the other assistant for a REVIEW.
3. The reviewer checks the branch. Access rules (RLS), pay math and the import get a line-by-line review.
4. The Owner merges once the REVIEW is approved.
5. `main` must always pass `supabase test db`, `pnpm test` and `pnpm e2e`.

## 6. Non-negotiables

- Every table has Row Level Security and a pgTAP test. The service-role key is never used in frontend code.
- XP is only written by the `complete_lesson` database function.
- Students choose their own password at first login and sign in with a username. They never see an email address.
- All UI text goes through i18n files with Thai (`th`) and English (`en`). Hard-coded strings are not allowed.
- Every page works on a phone (390 × 844) and a PC (1440 × 900). Playwright tests both sizes for every role.
- Every schema change is a migration file. `supabase db reset` must always work.
- `data/` is in `.gitignore`. Real student names and comments never go into code, tests, logs or the chat.
- Pay rates come only from the SalaryRevision rules. Never invent a rate.
- If the plan is unclear or conflicts with existing code, ask a QUESTION. Don't guess.

## 7. `docs/PROGRESS.md`

Keep one section per phase with four lists: **Done**, **In progress (who)**, **Left**, **Decisions made**. Update it in the same commit as the work it describes.
