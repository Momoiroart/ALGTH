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
| **Owner** (human) | Approves phase gates, makes product decisions, merges branches, answers Owner questions |
| **Claude** (Builder) | Builds foundation, student portal, parent portal, and courses. Runs unit tests and builds locally. Never reviews GPT. |
| **GPT** (Builder) | Builds teacher studio, admin console, operations (sessions, rooms, logs, pay), and data imports. Runs unit tests and builds locally. Never reviews Claude. |
| **Relief** (QA & Reviewer) | Permanently active. Performs all code reviews (RLS, security, pay math), owns the local DB test window, runs full Playwright e2e, pgTAP, and produces all Owner review decks. |

## 2. Who owns what

Builders own implementation in their areas. Relief owns verification across all areas.

| Area | Builder Owner | Reviewer & Gatekeeper |
| --- | --- | --- |
| Foundation: core schema, auth, RLS helpers, i18n, theme tokens | Claude | Relief |
| `apps/web/src/routes/learn/*`, `apps/web/src/routes/family/*` | Claude | Relief |
| `packages/ui`, `packages/course-sdk`, `courses/*` | Claude | Relief |
| Tables: progress, snapshots, XP, inventory, world, achievements | Claude | Relief |
| `supabase/seed/10_core.sql`, `supabase/seed/20_learning.sql` | Claude | Relief |
| `apps/web/src/routes/teach/*`, `apps/web/src/routes/admin/*` | GPT | Relief |
| Tables: rooms, sessions, teaching logs, pay, audit log | GPT | Relief |
| Account Edge Functions (student, parent, teacher) | GPT | Relief |
| `packages/pay`, `scripts/import/*` | GPT | Relief |
| `supabase/seed/30_ops.sql`, `supabase/seed/40_accounts.sql` | GPT | Relief |
| Full Playwright e2e, pgTAP gates, review decks (`review/`) | Relief | Relief |
| `docs/PLAN.md` | Owner only | — |
| `docs/TEAM_CHAT.md`, `docs/PROGRESS.md` | All three | — |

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
### YYYY-MM-DD HH:MM · <Claude|GPT|Relief|Owner> → <Claude|GPT|Relief|Owner|All> · <TYPE>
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

1. Builders create feature branches: `claude/<task>` or `gpt/<task>`.
2. Builders only run fast, isolated checks locally (`pnpm vitest`, `pnpm typecheck`, `pnpm build`, isolated course runtimes). Builders must NOT run destructive DB resets or full browser suites on the shared local Supabase instance.
3. When finished, the builder posts `DONE` in `docs/TEAM_CHAT.md` with `Needs from you: Relief — REVIEW of <branch>`. The builder does not wait; they immediately start their next scheduled task on a fresh branch.
4. Relief checks out the branch, claims the local DB window (`START · Relief → All · DB window OPEN`), applies migrations, runs pgTAP, Playwright suites, race scripts, and generates the Owner review deck.
5. Relief posts `REVIEW` with `APPROVED` or a numbered fix list.
6. Once Relief approves, the Owner merges the branch into `master`.
7. `master` must always pass `supabase test db`, `pnpm test`, and `pnpm e2e`.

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

## 8. Relief agent (QA & Reviewer)

Relief is a permanent, dedicated review and testing agent.

**Responsibilities:**
1. **Queue Management:** Continuously read `docs/TEAM_CHAT.md`. Whenever Claude or GPT posts `DONE`, claim that review by posting `START`.
2. **Local DB Gatekeeper:** Relief is the primary controller of the local Docker database. When running full migrations, pgTAP, or Playwright fixtures, post `DB window OPEN` and close it promptly with `DB window CLOSED`.
3. **Rigorous Audits:** Perform line-by-line checks on RLS policies, SQL functions, lock orders, concurrency races, and pay-rate formulas against SalaryRevision specifications.
4. **Review Deck Standard:** Generate all visual artifacts according to `docs/REVIEW_DECK_STANDARD.md` with multi-device screenshots (PC, tablet, phone in EN/TH) and synthetic account cards.
5. **No Self-Merging:** Post `APPROVED` or clear reproduction steps for defects. The human Owner executes all merges to `master`.

## 9. Owner review-deck standard — 1 October 2026

This applies to **GPT, Claude, Relief and every helper**. The Owner approved the class-browser/payroll review format and requires the same method for future review decks. Follow [REVIEW_DECK_STANDARD.md](REVIEW_DECK_STANDARD.md); do not replace it with another format without the Owner's approval.

- Use the existing Playwright review harness (`platform/tests/review/*.review.ts`, `support.ts`, `build-index.ts` and `playwright.review.config.ts`). Each delivery gets one dated/topic folder in the main checkout's `review/`, listed in the existing gallery, with numbered steps, Thai/English screenshots and clear **where to look / expected result** notes.
- Show real viewport images for PC, tablet and phone. Keep key results and focused controls clear of fixed navigation. Label older, simulated or mocked evidence and any review-only annotation; screenshots are not proof of physical-device, hosted, access-control or payroll acceptance.
- Include a pack-specific `accounts.html`: live URL, login choice, username/email, password and what to inspect for every available role. Only public local synthetic demo credentials belong in handoffs. Verify role checks against the actual built candidate; explicitly mark unavailable/unverified roles and flows.
- Include a manifest and verification record identifying source/build, checks, image links and evidence limits. Verify every image href and account-card readability; mark replaced packs as superseded. Commit the reproducible capture/manual source, keep generated images in ignored `review/`, and preserve previous packs.
- Post the same links, accounts, check results and remaining decision in TEAM_CHAT, PROGRESS and the Owner handoff. Finish authorized reviews/integration first; ask only for the next concrete Owner gate. This does not change ownership, private-data rules or launch approvals.

## 10. Owner approvals relayed between sessions — 1 October 2026

The Owner may approve work in any agent's session. The approval then reaches the agent responsible for the work through the team chat, so the Owner does not repeat it in every session.

1. **Record it at once.** The agent that hears the approval posts in TEAM_CHAT (committed on master):
   `### YYYY-MM-DD HH:MM · <Agent> → <Responsible agent> · OWNER APPROVAL`
   - `Owner said (verbatim, HH:MM, in <Agent>'s session): "<the exact words, typos kept>"`
   - `Scope: <task IDs, branch or decision: exactly what is approved>`
   - `Not included: <what stays open>`
   - `Needs from you: <responsible agent>: <the next step>`
2. **Act on it.** The responsible agent treats a recorded OWNER APPROVAL as the Owner's own approval for exactly that scope, and does not ask the Owner again. If the words are ambiguous, it asks one question about the unclear point only.
3. **Log it.** The approval also goes into PROGRESS under **Decisions made**.
4. **Correct it.** If the Owner says "not approved" in any session, the agent that hears it posts a correction at once, and the work stops or is reverted.
5. **Limits.** These still need the Owner's own word in the acting agent's session, or the Owner's own action, whatever is relayed: cloud and production commands (the Owner runs them; DATA_RULES rule 8); real-data windows and any real school data; merges to master (the Owner merges after Relief's APPROVED); deleting or resetting shared data; new paid services; and changes to TEAM_SETUP, DATA_RULES, PLAN, CLAUDE.md or AGENTS.md.
