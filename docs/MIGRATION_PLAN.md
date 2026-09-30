# Migration plan: operations-first go-live (scenario b)

Status: r2 APPROVED by the Owner on 29 Sep 2026 at 21:40 ("approve", after a step-by-step explanation), with every default in section 13; items that need the Owner's facts stay open until their dates. Claude confirmed the contract (section 6) at 20:37, amending K19. Relief (for GPT) wrote it on 29 Sep 2026. It is rebased on Claude's core design r2 (`claude/ops-first-core` 111fc85, `docs/MIGRATION_CORE_DESIGN.md`); section 6 is the one contract between the two areas. Basis: Owner decisions of 29 Sep 18:12 (data recommendations accepted, originals kept, move in about 3-7 days) and 18:27 (scenario b). Real data follows `docs/DATA_RULES.md`. Every number is a counts-only aggregate; this plan holds no real value.

Words: **production** = the Supabase cloud project in Singapore; **test project** = a cloud project with synthetic data only; **demo DB** = the shared local DB with demo accounts (the chat's "live DB"); **real-data DB** = the private local stack for dry runs. If GPT returns, the Owner stands Relief down first (TEAM_SETUP section 8).

**Honest status: Tue 6 Oct is a stretch date with about zero float.** It holds only with the minimum scope and cut order (section 5), the blocking answers by Wed 12:00, and the checkpoint on Thu 1 Oct 20:00. If the checkpoint is missed, we switch to Plan B then.

## 1. Goal and scope
From Tue 6 Oct, admins and teachers run every running class in our workspace (schedule, rooms, teacher, roster, class reports, attendance, pay estimates), including classes that learn on learn.algonova.id.

Week 1:
- Every running class, marked `algonova` (all imported classes) or `ours` (created here later).
- Logins for teachers of running classes, with printed cards handed over in person.
- Algonova pupils as `roster_only` people with no login, in rosters, attendance and comments.
- Sessions from each weekly slot: 4 weeks first, weeks 5-8 once teachers confirm slots.
- From T every class report is in the platform only (TA reports, about 1 a week, stay on the old form).
- Pay as a shadow estimate; the 6-15 Oct payroll uses the approved-report file.

Later (Phase 2+): `history_only` people, the 5-year history, archive and ended classes, student and parent logins (with consent), email invites, the full staff purge.

Size: about 210 running classes (up to 320 on a looser rule; the admin confirms); up to 50 teachers; about 300 pupils in 360-380 places (about 95% registered); about 700-800 sessions in 4 weeks; about 180-190 reports a week, so about 27 approvals a day; about 68% of classes at weekends (about 12 on a weekday); about 3 in 10 classes meet mostly off their recorded slot.

## 2. Design choices (D1)
1. **One identity with a login switch** (r2): `roster_only` now, `history_only` in Phase 2. Ops tables keep pointing at profiles. Hardening: a placeholder `.invalid` address, an unknown random password, unconfirmed, no phone, a 100-year ban, guards G1-G7, Edge refusals, pgTAP.
2. **Provenance follows r2:** `classes.source_ref` (admin-guarded) and admin-only `person_refs` with keyed-hash refs, never raw IDs. Rooms keep no source key; the workbook maps labels to canonical rooms and `rooms(org_id, name)` is the re-run key.
3. **Only allow-listed fields leave this PC;** the server re-checks them. Class, room, branch and course names are canonical values the admin picks.
4. **CLI plus a review workbook;** two dry runs on the real-data DB and one full-volume synthetic rehearsal on the test project.
5. **One reporting line, T;** a meeting at another time is moved, then reported (7.4).
6. **Printed cards,** handed over in person after the staff notice. No email in week 1.
7. **Pay in two steps:** shadow first, periods never locked; official only after R19 matches the old totals and every course has a rate.
8. **No service key on this PC:** the CLI signs in as an admin and reaches Claude's service_role functions through Relief's admin wrappers; Edge calls them directly.

## 3. Dates and gates
| When (Bangkok) | What |
| --- | --- |
| Tue 29 Sep night | Contract agreed (section 6); Owner reads section 13 |
| **Wed 30 Sep 12:00** | Blocking decisions (D0-D7, D10, D11, D15); Owner contacts the PDPA adviser (answer by Fri 17:00) |
| Thu 1 Oct 12:00 | The other decisions, including closure days |
| **Thu 1 Oct 20:00** | **Checkpoint**; missed = Plan B now |
| Fri 2 Oct 20:00-23:00 | Dry run 1 (real-data DB) |
| Sat 3 Oct 08:30-11:30 | R17 cloud rehearsal (test project) |
| Sat 3 Oct 12:00-15:00 | Dry run 2, timed (may slip to Sun 09:00-12:00) |
| **Sat 3 Oct 18:00** | **Go/no-go 1**; then staff notice, teacher logins, cards |
| Sun 4 Oct | Cards handed out; parent notice; 18:00 freeze; fresh exports |
| Mon 5 Oct 09:00-13:00 | Production load, Owner present |
| **Mon 5 Oct 17:00** | **Go/no-go 2** (Owner and boss) |
| **Tue 6 Oct 00:00** | **Go-live = T** |
| Fri 9 / Mon 12 Oct | Payroll file ready / handover rehearsed with week-1 data |
| Fri 16 Oct | Payday for 1-15 Oct (split) |
| Tue 27 Oct 23:59 | Old form closes for late reports |

**Checkpoint (Thu 20:00):** C1-C3 merged and installed on both local DBs; R5 and R7 in review; R3 and R4 reviewed; the test project on current master; blocking decisions answered and the adviser contacted; O3 done and the real-data setup check passed.

**Go/no-go 1:** dry run 2 clean (counts match, no open teacher clash, section 10 passes, under 2 hours); R17 passed, including undo and no-login removal; E1-E4 and G1 tested in every DB that holds a no-login user; all code reviewed and merged with gates green (typecheck, vitest, fresh pgTAP replay, and the ops, auth, import and teach/admin browser specs on 3 viewports, not the full matrix); production base setup done, imports off, Security Advisor 0 errors with each warning reviewed by the Owner; every gate in DATA_RULES rule 34, including the adviser's answer on staff and pupil data; announcement, phone guide, admin guide and support channel ready; admin walkthrough done; the Owner and named admin confirmed for Sat evening to Mon.

**Go/no-go 2:** production counts verified; 5 classes spot-checked; the admin and 3 teachers signed in on phones and saw this week's sessions; the rollback message ready.

**These gates replace the Phase 4, 6 and 8 gates for this go-live (D0).** The Phase 6 gate (September 2569 reconciliation) stays open, so pay stays shadow until R19; the Phase 8 pilot (one class, two teachers) is replaced by this go-live and two weeks of hypercare.

**Plan B (D7):** default T = Wed 14 Oct (freeze Sun 11 Oct 18:00, load Mon 12 Oct, the 13 Oct holiday as buffer, 3 weekdays of soft start); or Fri 16 Oct (clean pay period, but the busiest weekend first, Owner on call). If only pupil data is uncleared by the adviser, the Owner may go live on 6 Oct without rosters (present counts) and add them later. If staff data is uncleared, there is no fallback: Plan B.

## 4. Day by day
**Tue 29 (tonight):** Relief and Claude agree section 6; Relief commits this plan and DATA_RULES on `relief/migration-plan` (chat and PROGRESS on master), posts DONE, the REQUEST and the summary, and glances at fcd0a0a (POSN 3b is merged). Owner: `supabase logout` now and confirm `supabase projects list` fails.

**Wed 30:** Owner by 12:00: blocking decisions, DATA_RULES, O3 PC checks and deny rules (before any real-data file), the adviser (Friday 17:00 deadline), Supabase Pro and Netlify. Claude: C1-C3 on its branch (merge after D1); R3 review at night. Relief: R2 and its setup check (W2), R3, E1-E4, start R4 and R5; R13 drafts by 20:00; helpers on R6 (or its cut), R10, R-M.

**Thu 1:** Claude: C1-C3 DONE by 12:00; R4 review 14:00-17:00; R5 and R6 reviews at night; start C5, C6. Relief: R15a review of C1-C3 13:00-16:00, fixes by 17:30; E5 and E7; R4 done, then RD0 at 19:30 (first counts-only projection of the originals, files only); R8; test project on current master (Owner runs the commands). Owner: production base setup if the weekend is not confirmed; merge C1-C3 about 17:45; W4 install 18:00-19:30; checkpoint 20:00; first workbook pass with the named admin 20:00-23:00.

**Fri 2:** Claude: R7 review 08:00, R8 review 12:00, R9/R10 UI reviews, C4 (if kept), C5 and C6 for R15b. Relief: merges (R5 10:00, R7 12:00, R8 16:00), R9 minimum, R14 runbook and guides, gates (W7). Owner: merges, second workbook pass, the adviser's answer by 17:00, notices approved. 20:00-23:00 RD1 dry run 1; prerequisites: reviewed code only, E1-E4 and G1 tested on the real-data DB before its first no-login user, setup check passed.

**Sat 3:** 08:00-11:00 dry-run fixes reviewed and merged; 08:30-11:30 R17 (the Owner types the synthetic test admin password). 12:00-15:00 RD2 dry run 2 from an empty rebuild (may slip to Sun 09:00-12:00, moving go/no-go 1 to Sun 13:00). 15:30-16:30 production incremental push and functions deploy; device check (O6) if not done Friday. 18:00 go/no-go 1; go: staff notice and announcement, then logins and cards 19:00-20:30 (8.3).

**Sun 4:** weekend classes on the old form; card holders hand cards over; parent notice sent; 18:00 freeze (later changes on a delta list); 19:00-21:00 RD3: fresh exports straight into a new `data/` subfolder, projection, review of new or changed rows only (about 2 hours).

**Mon 5:** 09:00-13:00 production load (8.4); afternoon spot checks, phone sign-ins, delta list entered; 17:00 go/no-go 2; go: form description changed, teachers sign in, change the password and check week-1 sessions; no-go: section 9.

**Tue 6 (T):** reports in the platform only; hypercare twice a day for two weeks (8.6).

**After:** Fri 9 payroll file, Mon 12 handover rehearsal; Sat 10-Sun 11 first platform weekend (about 185 classes) with support open; Wed 14 and Tue 20 chase late form reports (T+7 is the 13 Oct holiday); by about 20 Oct sessions for weeks 5-8; Fri 16 payday and R19; Tue 27 the form closes; before 30 Nov "Extend schedule" with bulk teacher reassignment, windowed reads, bulk "approve all that match", admin TOTP MFA, then Phase 2 on the real-data DB first.

**One DB and browser window at a time.** Host: 31.8 GB RAM, 4 cores, a 15.5 GB Docker VM, about 4 GB free during the review; a full browser run was killed for low memory (TEAM_CHAT 10:36). At most one heavy run (vitest, tsc or Playwright) across all helpers at once; non-essential apps closed during W and RD windows; previews stopped.

| # | Who | When | Length | What |
| --- | --- | --- | --- | --- |
| W1 | Claude | Wed 14:00-16:00 | 2 h | C1-C3 pgTAP (fresh replay); preflight counts on a demo-DB clone |
| W2 | Relief | Wed 17:00-19:00 | 2 h | Real-data stack built with synthetic data; setup check |
| W3 | Relief | Thu 09:00-11:00 | 2 h | E1-E5 local Edge integration; V1, V2 |
| W4 | Relief + Claude | Thu 18:00-19:30 | 1.5 h | New migrations on the demo DB (after a backup), then the real-data DB |
| RD0 | Owner + Relief | Thu 19:30-20:00 | 0.5 h | First projection (files only) |
| W5 | Relief | Fri 06:00-08:00 | 2 h | R5, R6 pgTAP; setup check re-run |
| W6 | Claude | Fri 10:00-12:00 | 2 h | C4, C5 pgTAP; C4 browser pack |
| W7 | Relief | Fri 14:00-17:00 | 3 h | Gates (3 viewports, 1 worker); R9, R10 packs |
| RD1 | Owner + Relief | Fri 20:00-23:00 | 3 h | Dry run 1 (demo stack stopped) |
| W8 | Relief | Sat 08:00-09:30 | 1.5 h | Re-runs for the fixes |
| RD2 | Owner + Relief | Sat 12:00-15:00 | 3 h | Dry run 2 (demo stack stopped) |
| RD3 | Owner | Sun 19:00-21:00 | 2 h | Fresh exports and projection (files only) |
| RD4 | Owner | Mon 14:00-15:00 | 1 h | Optional: restore the pre-load production dump into the real-data DB once |

R17 and production steps use no local stack.

## 5. Work items, effort, critical path and cuts
| ID | Item | Who | h | Needs |
| --- | --- | --- | --- | --- |
| O1 | Section 13 answers; approve plan and rules | Owner | 2 | - |
| O2 | Supabase Pro (test + production, Singapore), Netlify, MFA, DPA signed; production base setup (8.1) | Owner | 3 | D10 |
| O3 | PC checks and deny rules (8.2) | Owner | 1.5 | D15 |
| O4 | Workbook passes with the named admin (about 60 slot fixes) and dry-run reviews | Owner + admin | 6 | R4 |
| O5 | Adviser check; approve notices, record, retention, runbooks | Owner | 2 | R13 |
| O6 | Device check, 2-3 phones and a PC | Owner | 1 | R11 |
| O7 | Merges; visual approval of C4, R9, R10 packs; go/no-go 1 and 2 | Owner | 2.5 | reviews |
| O8 | Cutover: Sun exports and review (2 h); Mon 09:00-17:00 | Owner | 10 | go/no-go 1 |
| O9 | September 2569 per-teacher totals | Owner | 1 | week 2 |
| O10 | Test-project cloud sessions; typing for R17 | Owner | 2 | R11 |
| O11 | Admin walkthrough (with the named admin) | Owner + admin | 2 | R20 |
| O12 | Teacher logins and cards, Sat evening | Owner | 1.5 | go/no-go 1 |
| C1 | Classes: K1-K8, TS types, pgTAP | Claude | 4 | contract |
| C2 | People: K9-K13, K16 (DB), auth wording, pgTAP | Claude | 4 | contract |
| C3 | Service functions K14, pgTAP | Claude | 3 | C1, C2 |
| C4 | Staff password change and forced first change (K20; th/en, 390/1440) | Claude | 5 | cut 5 |
| C5 | `purge_roster_pupil` (K19), pgTAP | Claude | 3 | C2 |
| C6 | Test and review tooling refuse the real-data marker | Claude | 1 | R2 |
| C7 | Line-by-line reviews: R2, R3 and R4 (before any run on the originals), R5, R6, R7, R8, R-M, R-T, R11 bootstrap SQL (pay rates), R18; UI reviews R9, R10 | Claude | 15 | items |
| C8 | Pupil and parent wording in the notices | Claude | 1 | R13 |
| C9 | Review fixes, merges, Owner packs | Claude | 4 | R15 |
| C10 | Week-1 hypercare fixes | Claude | 3 | T |
| R1 | Plan, rules, REQUEST, summary; glance at fcd0a0a | Relief | 2.5 | - |
| R2 | Real-data stack, marker, dump scripts, setup check (7.8) | Relief | 7 | O3, D15 |
| R3 | Counts-only toolkit, error handler, canary test | Relief | 3 | - |
| R4 | Projection and workbook (7.7), incl. new parsers (ddMonyy, weekdays, times), 23 room formats, 109 multi-day classes, running rule, `slot_drift`, names, tabs, Sunday diff, canary | Relief | 16 | D4, D8, D13 |
| R5 | Run tables, `ops_settings`, import wrappers, verify, undo; pgTAP | Relief | 9 | C3 |
| R6 | R-A generator; evidence flag; cutover line; pay-lock and import switches; pgTAP | Relief | 8 | C1 |
| R7 | Edge E1-E5, orphan sweep, card alphabet, V1, V2; tests | Relief | 9 | C2, C3 |
| R7b | E7 `remove-nologin-people` (Auth deletion for undo and purge) | Relief | 2 | R7, C5 |
| R8 | CLI `apply`, `verify` (sign-in, targets, resume, manifest) | Relief | 8 | R4, R5, R7 |
| R9 | Ops UI minimum (7.6) | Relief | 10 | C1, C2, R7 |
| R9b | Bulk "Create logins" screen | Relief | 3 | cut 1 |
| R10 | Per-pupil comment box with a th/en reminder | Relief | 4 | cut 3 |
| R-M | Teacher "Move my session" | Relief | 3 | cut 4 |
| R-T | Admin "Change session type" | Relief | 1.5 | cut 6 |
| R11 | Test project, Netlify fallback and headers, build check, Auth settings, bootstrap SQL | Relief | 8 | O2 |
| R12 | Dry runs 1 and 2, fixes, timings | Relief | 8 | R8, O4 |
| R13 | Privacy pack (8.7), by Wed 20:00 | Relief | 6 | D11 |
| R14 | Runbook, announcement, phone guide (th/en), admin guide (th), rollback message | Relief | 5 | D7 |
| R15 | Reviews: C1-C3 Thu afternoon (R15a), C4-C6 Fri (R15b) | Relief | 5 | C1-C6 |
| R16 | Production load, verification, health command, two weeks of hypercare | Relief | 20 | go/no-go 1 |
| R17 | Cloud rehearsal at full volume with a synthetic workbook, incl. undo and removal | Relief | 5 | R8, R11 |
| R18 | Payroll file (duration, period filter, kind, level); handover rehearsal | Relief | 3 | by 9 Oct |
| R19 | Shadow pay check (counts only) | Relief | 4 | week 2 |
| R20 | Admin walkthrough and guide | Relief | 3 | R9 |

Totals: Owner about 34 h before go-live (the admin shares O4, O11) plus about 30 min a day of hypercare; Claude about 43 h; Relief about 150 h (about 130 before go-live) with up to 3 bounded helpers. The cuts save Relief about 17 h and Claude about 5.

**Critical path (about zero float):** contract (Tue) → C1-C3 (Wed 08:00-Thu 12:00) → R15a and fixes (Thu 13:00-17:30) → merge and W4 (Thu 17:45-19:30) → reviews of R5 (Thu night), R7 (Fri 08:00), R8 (Fri 12:00) → merges by 16:00 → W7 → dry run 1 (Fri 20:00) → fixes (Sat 08:00-11:00) → dry run 2 (Sat 12:00-15:00) → production push → go/no-go 1 (Sat 18:00) → notice, logins, cards → freeze → load (Mon) → go/no-go 2.
- Float: about 3 h on Saturday afternoon, mostly used by the production push. The only reserve is dry run 2 slipping to Sunday morning.
- R5, R7, R8 build on the agreed names in parallel; a rename after Wed noon costs the path directly.
- Near-critical: R2 (W2 Wed), R4 (reviewed by Thu 17:00), R11 and R17, O4 (workbook and slot fixes), O5 and the outside adviser (Fri 17:00), R13 (Wed 20:00).

**Minimum go-live scope:** C1-C3, C5, C6; E1-E5, R7b, orphan sweep; R5, R8; sessions (generator or cut); evidence flag, cutover line, pay-lock and import switches; R9 minimum; R4 with `slot_drift`; R11, R17; privacy pack delivered; runbook, guides, walkthrough, support; the health command.

**Cut order** (applied at the checkpoint or later): 1 R9b: the existing TeacherAccounts panel with provision-teacher (about 50 teachers, about 1 admin hour). 2 R6's generator: the CLI calls `schedule_sessions` per slot, retries week by week on a clash, and the dry runs give the clash list. 3 R10: class note only in week 1. 4 R-M: admins move sessions on request in the calendar. 5 C4: card passwords stay; unused cards reset after 7 days. 6 R-T: admins create IL and CUD sessions in advance. Never cut: E1-E4 and G1, C5 and R7b, the notices, R17, the undo.

Branches: `claude/ops-first-core`, `relief/migration-*`. UI uses UI/UX Pro Max, th/en, 390 and 1440 wide, and the Owner's test-handoff rule with demo accounts; a real-data hand-off says "use your own admin account".

## 6. The contract (agree tonight)
From Claude's r2; binding once Claude confirms, and any later rename is a new REQUEST. Claude's file: `20260930010000_ops_first_core.sql`; Relief's migrations use later timestamps and install in the same window (W4) on both local DBs.

| # | Item | Agreed shape | Owner |
| --- | --- | --- | --- |
| K1 | `classes.learning_platform` | `text not null default 'ours'`, `'ours'` or `'algonova'` | Claude |
| K2 | `classes.code` | r2 check (trimmed, 1-60, no control characters); per D4 also lowercase with a unique index on `(org_id, code)` where not null (plain index if D4 says codes repeat) | Claude |
| K3 | `classes.branch` | `text not null default ''`, at most 60, same canonical text as `rooms.branch` | Claude |
| K4 | `classes.weekly_pattern` | `jsonb not null default '[]'`; at most 7 slots `{"day":1-7 ISO, "start":"HH:MM" Bangkok, "minutes":15-480, "room_id"?: uuid}`; no repeated `(day,start)`; no other keys | Claude |
| K5 | `starts_on`, `ends_on` | Bangkok dates, nullable, `ends_on >= starts_on` | Claude |
| K6 | `classes.source_ref` | unique per org, fixed shape `classdb:<code>` (`^classdb:[a-z0-9][a-z0-9._-]{0,59}$`, every writer; amended 29 Sep, R15a #6); only definer functions set it (`guard_class_source_ref`) | Claude |
| K7 | Course rule | the replaced `class_courses` FK stops an `algonova` class having courses or lesson access | Claude |
| K8 | Class guards | `guard_class_state` (teacher role, not `roster_only`), `audit_class_platform`, preflight `assert_class_teachers_valid()` | Claude |
| K9 | `profiles.status` | adds `roster_only` (`history_only` in Phase 2); `current_org()` already needs `active` (foundation.sql:106-108), so pgTAP pins it and nothing changes | Claude |
| K10 | `student_profiles.username` | NULL until a login is given (G4) | Claude |
| K11 | `person_refs` | admin-read only; refs `reg:<16 hex>` and `app:<16 hex>` (keyed hashes), and `new:<16 hex>` (random, drawn once per "Add pupil (no login)" form; amended 29 Sep, R15a REQUEST #10); lower-case hex | Claude |
| K12 | No-login address | `<uuid v4>@nologin.algorithmics.invalid` from `nologin_email_domain()`; DB regex backstop; unconfirmed, no phone, ban over 50 years | Claude, Relief |
| K13 | Guards G1-G7 | as r2 3.3; plain writers may only do active↔frozen | Claude |
| K14 | Service functions | `upsert_class_records`, `lookup_person_refs`, `link_person_ref`, `record_people_without_login`, `add_class_members_by_ref`, `nologin_orphans`: definer, execute for `service_role` only, `p_actor` re-checked as an active admin | Claude |
| K15 | Call path | Edge calls K14 as service_role with `p_actor` = the verified caller; the CLI (admin JWT) calls Relief's definer `import_*` wrappers (granted to `authenticated`, admin check), which call K14 with `p_actor := auth.uid()` | Relief |
| K16 | No logins in algonova classes | `provision_student_record` refuses ('Class learns on another platform'); E4 refuses before any Auth call | Claude, Relief |
| K17 | Edge refusals | E1 freeze-account writes the status first (`.eq('status', from)`, one row), then the ban (today unfreeze unbans first, handler.mjs:125); E2 reset and invite refuse non-active targets; E3 provision-teacher refuses the no-login domain. Tested before the first no-login user exists in any DB | Relief |
| K18 | Sessions (R-A) | `generate_class_sessions_record(p_actor, p_class, p_from, p_to, p_kind, p_pay_kind, p_course_levels, p_skip_dates, p_dry_run)` for service_role, plus admin wrapper `generate_class_sessions(...)`; returns created, skipped and clashes (date, start, other class code) | Relief |
| K19 | Roster-pupil purge | `purge_roster_pupil(p_actor, p_user, p_reason, p_request)`: roster_only student only; deletes refs, the teacher notes about the pupil and any learning rows (`teacher_notes`, `lesson_progress`, `xp_ledger` are NO ACTION, so E7's delete would fail otherwise; amended by Claude, 29 Sep 20:37); teaching logs keep their present/total counts; one audit row with IDs and counts; E7 then deletes the Auth user | Claude, Relief |
| K20 | Staff first password (C4) | `profiles.must_change_password boolean not null default false`, set by `provision_teacher_record` and `reset-staff-password`, cleared by `change-own-password` (minimum 10) after Auth succeeds | Claude, Relief |
| K21 | Errors | SQLSTATE and fixed messages map to codes; no row values in any RAISE text | both |

Phase 2 (not in this contract): `history_only`, G8, pay guards R-B, give-login, retire, the full purge (13 staff FKs), re-enrol, `class_members.left_on`.
Claude also: C1-C3 follow r2 sections 2-4 and its about 70 Phase 1 assertions; C4 adds the password step and a "Change my password" link (Owner visual approval); C5 covers roster pupils only, and a staff deletion request is answered by freezing the account until Phase 2 (D11); C6 refuses the marker or a non-demo port.

## 7. Relief's items
### 7.1 Tables and wrappers (R5)
- `import_private.migration_runs` (file and plan SHA-256s, go-live date, window, status, counts) and `migration_run_items` (IDs only).
- `public.ops_settings(org_id, cutover_at, imports_enabled false, pay_locks_enabled false, real_data_marker)`, changed by audited admin RPCs; with no row (demo DB, tests) nothing changes.
- Wrappers (admin, same org, definer, pages of at most 100 rows, idempotent, metadata-only audit, errors as row number, SQLSTATE and constraint, allow-list validator): `begin_migration_run`; `import_rooms` (canonical names); `import_link_teachers({email, ref})` (finds an active teacher by email in the POST body, calls `link_person_ref`, returns counts); `import_classes` (calls `upsert_class_records`, teacher by ref); `migration_verify`; `undo_migration_run` (refused once a report points at the run's sessions; deletes the run's sessions, memberships and classes, then hands its no-login people to E7).
- Pupils and memberships go through E5 in r2's order: lookup, create, record, add members.

### 7.2 Sessions (R6)
K18 takes the org scheduling lock first. The window runs from the later of `starts_on`, T and `p_from` to the earlier of `ends_on` and `p_to`; rooms are re-checked; idempotent on `(class_id, starts_at)`, and a meeting's first planned start is never made again once that meeting was moved (`session.moved` by its teacher, `session.rescheduled` by an admin), so a window generated a second time does not recreate a moved meeting, while a slot a meeting only passed through, or a wrong week an admin corrected, is made normally (Relief 5276092, d818c27; Claude 09:59 P3 #1); the dry run uses a savepoint per slot and reports every clash. Week 1: 4 weeks (to Mon 2 Nov), skipping listed closure days. Cut 2: the CLI calls `schedule_sessions` per slot (`p_weeks = 4`) and retries week by week on a clash.

### 7.3 Ops rules (R6, R-M, R-T)
- Evidence: for `algonova` classes `teaching_log_evidence` skips the two activity flags and returns `external_platform: true`.
- Cutover line: while `cutover_at` is set, save, submit and both unscheduled RPCs refuse meetings before it.
- Pay lock: `lock_pay_period` refuses while `pay_locks_enabled` is false, and the Pay tab hides the lock (PayTab.tsx:118). A locked period refuses save, submit and review, which would block the about 35% of reports that arrive more than 7 days late.
- Imports: `begin_import_upload` refuses while `imports_enabled` is false; `/admin/imports` is hidden. Production keeps it off.

### 7.4 Moved meetings, session types, rooms, TAs
- A teacher cannot move a session (`update_session` is admin-only) or report before the planned start (historical_log_roster.sql:13), and an unscheduled report leaves the planned session unreported. **Rule:** a class that meets at another time is moved to the real time, then reported; only a truly extra meeting is unscheduled; admins cancel what did not happen. R-M: `move_my_session(p_session, p_starts_at)` for the session's teacher: the start only (the length sets the pay, so lengths stay the admin's), no submitted or approved log, within 7 days of the planned start (the admin's newest reschedule, else the start before the teacher's first move), the meeting's own start and the new one after T, an active or paused class, open periods, scheduling lock, audited as `session.moved` {from, to}; a clash returns a code. The rule is in the phone guide and the walkthrough; hypercare counts sessions unreported after 48 hours.
- No RPC changes `kind` or `pay_kind` after creation, and unscheduled sessions copy the latest session (unscheduled_guards.sql:19); 2026 had about 118 intro/trial and 94 make-up/catch-up reports. Admins create IL and CUD sessions in advance; R-T adds `set_session_type(...)` for admins, refused once approved.
- Rooms: canonical names and branches picked by the admin; online rooms like "Online 1" never hold links, IDs or passcodes; `save_room` writes names into the append-only audit log (shared_rooms.sql:102-104).
- TA reports (41 in 2026) stay on the old form: `teaches_class` needs the class teacher (class_pause.sql:9-11).

### 7.5 Account functions (R7, R7b)
- E1-E4 as K17; freeze-account also writes an audit row with the actor.
- E5 `bulk-people` (admin, 1-25 rows): `lookup_person_refs`; for new refs `createUser` with the K12 address, a discarded 48-byte random password, `email_confirm: false`, `ban_duration: '876000h'` (ban again or delete if ignored); `record_people_without_login`; `add_class_members_by_ref`; compensation as in provision-students. It also backs "Add pupil (no login)".
- Orphan sweep (admin): deletes no-login Auth users with no profile after 1 hour.
- E7 `remove-nologin-people` (admin, at most 25): for undo and purge; runs K19, then deletes the Auth user; failures listed by ID.
- Cards: 12 characters from a 32-symbol unambiguous alphabet (about 60 bits, CSPRNG) instead of today's 24 hex characters.
- V1, V2: the placeholder user is unconfirmed and banned, and fails every sign-in path, locally and on the test project.

### 7.6 Ops UI minimum (R9, R10)
- Classes show code, a "Learns on learn.algonova.id" badge, branch, weekly time and dates; the form warns against pupil names. Search and filters run in the browser, never in query strings or routes.
- Algonova classes hide the course, lesson-access, progress and create-login panels.
- `roster_only` pupils show "No login" with no reset, invite, freeze or pause; "Add pupil (no login)" calls E5; "Add existing" shows "name · class codes · short ref".
- The lock panel is hidden; teachers' My income page is hidden in the production build while pay is shadow.
- Server errors appear as friendly messages by code.
- R10: a per-pupil comment box, with a th/en reminder (no health, disability or family details); staff-only.

### 7.7 CLI and workbook (R4, R8)
- `project` reads each file in its fixed date order, keeps allow-listed fields, records SHA-256s, and writes the workbook and a minimized load plan to `D:/algth-realdata/migration/<run>/` (names are dates and counters). It prints counts and problem codes only.
- Workbook: UTF-8 CSV with a BOM, one file per tab, rows keyed by row ID, cells through the `toCSV` formula guard (domain.ts:32-39). `apply` reads back only decision columns by row ID and takes names and values from the originals, never from Excel-saved cells; the one exception, admin-typed nicknames, must be a single word of 1-40 characters. Non-UTF-8 read-backs are refused.
- Tabs: running classes; codes (placeholder, duplicate, missing, odd shape); teachers (email and label only, no phones); rooms; branches; courses (canonical course, pay level, IL/CUD, "no rate yet"); schedule (derived or double weekday, unusual length, suspect end date, `slot_drift`); clashes; roster (unregistered, duplicates, flagged names).
- `slot_drift`: for running classes with 3 or more reports since 1 Aug, compare the recorded slot with reported weekday and start (30-minute tolerance); if mostly off, suggest the common reported slot and the admin fixes it before generation (about 3 in 10 classes). Evidence (Aug-Sep, uniquely linked reports): 676 of 956 (71%) match; the weekday alone differs for about 17%; 47 of 161 classes are mostly off and hold 79% of off-slot reports; 35 have occasional moves (R-M).
- Running class: not ended at go-live, and a report in the last 3 weeks or a start within 4 weeks before go-live or later, and no closed hint; the admin confirms.
- Display name: the bracketed nickname, else a one-word name, else the first given name without title or surname; otherwise flagged. Unregistered roster pupils (about 5%) get an admin-typed nickname or are skipped.
- Class name `<code> · <course> · <Day HH:MM>` from canonical values; branch in its own column. Codes must match the observed shapes (lowercase letters then digits) or go to review.
- `apply --step teachers|rooms|classes|pupils|sessions` and `verify`: in dry runs `teachers` creates logins through provision-teacher and drops the cards in memory; in production it only links the logins made in the app (8.3). Pages resume; output is counts only.
- Targets: real inputs may only go to the allow-list in `D:/algth-realdata` (the real-data DB, or production after typing its project ref), and the target must carry the marker; a synthetic run refuses any marked or listed target.
- The admin session lives in memory, is refreshed during long runs (`jwt_expiry` 3600 s) and signed out on exit. Dependencies are pinned; the CLI contacts only its target.
- Problem codes: `placeholder_code`, `duplicate_code`, `missing_code`, `code_shape`, `teacher_unmatched`, `teacher_multiple_applications`, `teacher_no_login_email`, `pupil_unregistered`, `pupil_duplicate_registration`, `name_review`, `weekday_derived`, `multi_day`, `pattern_missing`, `unusual_duration`, `end_date_suspect`, `slot_drift`, `class_ended`, `course_unmapped`, `room_unmapped`, `branch_unmapped`.

### 7.8 Real-data stack and scripts (R2, R3)
- R2 builds the stack as DATA_RULES rule 3 says, with a parameterised launcher (today docker-loopback.mjs:23 accepts only `_algorithmics-thailand` containers, and local-supabase.mjs uses the demo network and writes `apps/web/.env.local`), `assertLoopbackPorts` after every start, and everything under `D:/algth-realdata`. The marker (`ops_settings.real_data_marker`) is the first write in the real-data DB and production.
- The setup check proves each point with synthetic data: bindings, disabled services, 0 `@example.test` accounts and demo org rows, the marker, the tooling refusals.
- Scripts follow rule 25 (one top-level handler that prints mapped codes only). R3 and R4 ship a canary test: synthetic markers in every field type must not appear in stdout, stderr, errors, file or folder names, or load-plan fields outside the allow-list. Claude reviews R3 and R4 before any run on the originals.

### 7.9 Field map (names only)
- Class database: `9cid`; the status column (closed/open hint on this PC only); teacher label and `43.TID` (a phone, join only); `22.PID`; `Start Date` and the term end; `12.Date`; `19.เวลาเรียน` (start-time column as fallback); `18.Branch/Room`; `Full-BranchName`; the two course columns.
- Registrations: `PID` (keyed hash only) and the child-name fields (reduced to a display name).
- Teacher applications: `AppDB-Key` (keyed hash only); `Gmail` (second email as fallback); phone columns (join only).
- Teaching Feedback: class code, date and start time only.

## 8. Cutover runbook
### 8.1 Cloud sessions and production base setup (O2, O10, R11)
- `supabase login` and `netlify login` keep account-wide tokens on this PC, where agents run shell commands; traces from 26 Sep show a login with no logout. So the Owner runs every cloud command (DATA_RULES rule 8) in a plain terminal, in a folder outside the repo holding a `git archive` export of the reviewed commit (never `supabase link` the repo; `unlink` after), then logs out of both CLIs (or deploys Netlify by drag-and-drop), confirms `supabase projects list` fails, and deletes production trace files. Agents resume only after that. The Owner also checks the Windows credential store (not inspected by agents). Option (D10): a separate Supabase account for the test project, usable by agents.
- Base setup, on Thu or Fri if the weekend is not confirmed (Owner's OK, rule 34): project, Auth settings, function secrets (`ALLOWED_ORIGINS` = the production origin only, `STUDENT_LOGIN_DOMAIN`), Netlify, daily backups, bootstrap (org; `ops_settings` with the marker and both switches off; the 9 SalaryRevision rates unconfirmed), the Owner's admin login, Security Advisor (0 errors, warnings reviewed). Saturday then needs only an incremental `db push` (never `--include-seed`: seed/10_core.sql has demo admins with the public password) and the functions deploy.
- Hosted Auth: sign-up off; minimum password 10 (GoTrue's update-user bypasses the Edge minimum); secure password change on; require the current password when a password is changed (Owner 30 Sep: secure password change alone protects only sessions older than 24 hours; our own change-own-password always checks it); leaked-password protection on; a staff inactivity timeout; Site URL and redirects = the production origin only. Admin passwords 16+ characters from a password manager; TOTP MFA before the history load.
- Supabase org: the Owner alone, with MFA; the dashboard AI assistant has no project-data access; direct DB connections restricted except while dumping; no support-access grants.
- Netlify (R11, Relief, reviewed by Claude): `_redirects` so deep links load (BrowserRouter; no `_redirects` or `netlify.toml` exists); `_headers` with a CSP whose `connect-src` is only the Supabase project, `Referrer-Policy: no-referrer`, `frame-ancestors 'none'`. The production build runs in the clean export with the production URL and publishable key (vite.config.ts would load `.env.local`), and a check proves the bundle has no `127.0.0.1`.
- The go-live creates no git remote; the site deploys from a local build. The pre-26 Sep hosted project becomes the test project only if it is in Singapore and has no demo accounts with the public password; otherwise it is deleted.

### 8.2 PC checks before any real-data file (O3, D15)
BitLocker on D: and the system drive (Docker's WSL disk holds the real-data volume); Firewall on with no inbound Docker rules to other networks; OneDrive folder backup, File History and other backups exclude `data/` and `D:/algth-realdata`; clipboard sync off; both folders out of Windows Search; stray copies of the exports moved into `D:/algth-realdata` or removed with the Owner's OK (originals untouched); deny rules for `D:/prototype1/data/**` and `D:/algth-realdata/**` in the Claude Code settings and the Codex config; the named admin in a separate standard Windows account (migration folder only, no agent tools) or only beside the Owner; no screen-sharing of real rows; no Docker diagnostics uploads.

### 8.3 Teacher logins and cards (Sat evening, after go/no-go 1)
1. The staff notice and announcement go out first; no teacher account exists before that.
2. The Owner creates the logins in production (TeacherAccounts panel or R9b) and prints each card on the local printer at this PC as it appears (never "Print to PDF"; the printer keeps no copies). Cards live only in the page's memory.
3. Each card goes in a sealed envelope with the display name and branch.
4. Sunday morning the Owner gives each branch's envelopes to its card holder (named privately, D12), who hands them over in person against a signature on a paper list. Never a photo or message.
5. Teachers sign in Monday after the load, change the password and check their week.
6. A teacher not reached before their first class reports it late once they have the card (pay is shadow). Unused cards return by Wed 7 Oct; after 7 days a card is reset and shredded.
7. Lost card: an admin makes a reset card in person at any branch with an admin device and a local printer; otherwise the teacher reports late until then. Spares are shredded.
8. With C4 an admin list shows staff still flagged `must_change_password`; without it the health command counts teachers not yet signed in.

### 8.4 Production load
Sun 4 Oct: 1. 18:00 the old sheet becomes view-only; later changes go on a delta list. 2. Fresh exports go straight into a new `data/` subfolder. 3. RD3: projection and diff against dry run 2; only new or changed rows are reviewed.
Mon 5 Oct 09:00-13:00: 4. Dump production to `D:/algth-realdata/backups/` (prompted password); note Supabase's daily backup time. 5. Cutover line T = Tue 6 Oct 00:00. 6. `teachers` (links Saturday's logins; any missing one is created in the app now). 7. `rooms`, then `classes`. 8. `pupils` (E5). 9. `sessions`: dry run, settle new clashes, then 4 weeks skipping closure days. 10. `verify`; an admin confirms the rates the Owner confirmed.
Afternoon: 11. 5 classes spot-checked; the admin and 3 teachers sign in on phones. 12. Delta list entered. 13. 17:00 go/no-go 2; go: the form description becomes "classes before 6 Oct only; open until 27 Oct; TA reports continue here".
From T: 14. Move-then-report; unscheduled meetings only for extra classes; form reports for classes from 6 Oct are re-entered in the platform and never loaded.

### 8.5 Owner-run commands
The Owner runs the CLI and every production command in a separate plain terminal, never through an agent (Claude Code `!` commands put prompts and output into the transcript). The admin password is read with echo off, never from argv, env or a file; the CLI keeps its session in memory and signs out on exit. The Owner pastes back only the counts block. Routine admin entry after go-live is normal processing, not a load.

### 8.6 Hypercare, support, training (R16, R20)
- Health command (admin-run, counts only), each morning and evening for two weeks: pending and late reports, failed saves, sessions unreported after 48 h, teachers not yet signed in, open clashes, orphans, switches still off.
- Agents never open the production site, logs or dashboards. They receive only error codes, class codes, platform UUIDs and timestamps, never names, emails, comments or screenshots. Fixes are reproduced on synthetic demo data, reviewed, and deployed by the Owner at this PC.
- Support: a teacher help channel run by the named admin, with hours covering Sat 10-Sun 11 Oct; problems described in words, no screenshots of rosters or comments. Escalation: teacher → admin → Owner → agents.
- Walkthrough (1-2 h, Owner and admin, test site, before go/no-go 2) and a one-page Thai admin guide: about 27 approvals a day; moving and cancelling sessions; "Add pupil (no login)" and unscheduled meetings; move-then-report; resets and cards; leavers (D20); IL and CUD sessions; never locking a pay period; new enrolments into the fee sheet, the Algonova LMS and the platform.
- Phone guide (th/en): sign-in, password, reporting, moving, the date rule, staff device rules (DATA_RULES rule 28).

### 8.7 Privacy pack and delivery (R13, O5)
Drafts by Wed 20:00; the Owner contacts the adviser Wednesday, answer by Fri 17:00. Pack: staff notice (login email, display name, schedule, reports, pay estimates); parent notice (display name, membership, attendance, per-pupil comments, Singapore storage, who sees it, rights), th/en; record of processing (s.39) with lawful bases; cross-border basis (s.28 or s.29); retention table (rule 30); deletion and access runbook (rule 31); breach runbook with Thai templates (rule 36); a th/en do's and don'ts page for teachers. Adviser questions: consent (and s.20) is not the week-1 basis; the cross-border basis; staff data in Singapore; whether a DPO is needed. Delivery: the staff notice with Saturday's announcement, before any teacher account; the parent notice through the school's usual channels on Sunday, before the load. The record states that AI assistants get no personal data; the named admin signs a confidentiality undertaking.

### 8.8 After go/no-go 2
Schedule, teacher, room and roster changes happen only in the platform; the old sheet keeps only fee columns editable. Until the point of no return, each new enrolment goes into the fee sheet, the Algonova LMS and the platform, with a weekly count comparison. The named admin edits the form description and checks daily for form rows dated from T. The Google Calendar stops at T with a note pointing to the platform; on rollback it is rebuilt from the platform's calendar export.

## 9. Rollback
- **Before T:** `undo_migration_run`, then E7 removes the run's no-login users; both rehearsed on the real-data DB and the test project (hosted rights differ; do not count on restoring a dump that includes `auth.*`). Stay on the old sheet and form, apply the delta list back to the old sheet, send the prepared rollback message, retry on Plan B.
- **After T (6-19 Oct)**, if the platform is unusable for more than 4 hours of class time, data leaks, or many schedules are wrong: send the rollback message; teachers return to the old form (still open); the old sheet is unfrozen and updated from the platform's exports; reports since T are exported for pay; staff access is frozen if data leaked (rule 36). Recovery relies on the old form plus Supabase's daily backup. Otherwise fix forward.
- **Point of no return:** 2 stable weeks, or 16-31 Oct reconciled. A dump comes before every load step.

## 10. Verification (counts only)
After each dry run, R17 and the production load:
- Projection counts per file, entity and problem code; SHA-256s match the manifest; each step loads what the workbook confirmed.
- Teachers have logins and the teacher role; classes are all `algonova` with unique codes, branch, weekly time, dates and `source_ref`.
- Roster pupils: `roster_only`, no username, only the student role. Must be 0: no-login users unbanned, confirmed, with a phone or any `user_metadata`; auth users with metadata beyond `account_kind`; addresses outside K12; orphans.
- Memberships start on or before the first session; sessions at least 1 per class unless listed, inside class dates, none before T.
- Rates entered; `pay_locks_enabled` and `imports_enabled` false; `cutover_at` = T.
- Must be 0: logs, attendance, payouts, `@example.test` accounts, demo org rows, import batches, tables without RLS, `anon` table grants, Security Advisor errors (warnings reviewed by the Owner).
- Privacy (this PC, counts only): no class, room or course name or code contains a registered pupil's name; no display name contains a registered surname; teacher display names are not full names; online rooms hold no links.
- Full run under 2 hours; `/admin` and `/teach` load times at real volume.

## 11. Out of scope for week 1
Student and parent logins and consent; Phase 2 (history_only, the 37,098-report history, archive and ended classes, former teachers, the staff purge); email; official platform pay and period locks; review screens, compare runs, "Extend schedule", windowed reads, bulk approval, a rate editor, a re-price tool, TA reports in the platform; uploads in production (imports stay off, and the admin delete button for staged uploads comes before anyone turns them on, DATA_RULES rule 10); the Google Calendar import and the school list; a production course catalog; POSN, Option B and other roadmap work; a git history rewrite (no git remote is created); point-in-time recovery.

## 12. Risks
1. **Time:** about zero float, about 130 Relief hours before go-live. Cut order, checkpoint, rolling reviews, Plan B.
2. **Contract drift:** the section 6 table tonight; renames by REQUEST.
3. **Production differs from local** (JWT expiry, Edge limits, env names, CORS, `.invalid` addresses): accounts Wed, test project Thu, R17 before go/no-go 1.
4. **No-login pupils are Auth users;** today unfreeze unbans first (handler.mjs:125-126) and reset sets a known password on any student (handler.mjs:106-111): K17 and G1 first, everywhere; section 10 checks.
5. **PDPA:** minimal fields, delivered notices, adviser, record, cross-border basis, retention, purge. No rosters if only pupils are uncleared; Plan B if staff data is uncleared.
6. **Stale slots** (about 3 in 10 classes): `slot_drift`, 4 weeks first, move-then-report, the 48-hour count.
7. **Clashes** (about a dozen teacher pairs): exact dry run, sharing flags, D14.
8. **Pay at the switch:** split period; about 27% of 2026 reports lack a SalaryRevision rate; approval freezes the amount (operations.sql:304-326). Shadow only, no locks, payroll file by 9 Oct, IL/CUD handling, no invented rates.
9. **Double or missing reports around T:** one date rule, form text, cutover line, payroll filter, chases on 14 and 20 Oct.
10. **Scale:** the ops page reloads 19 whole tables after each save (useOps.ts); timings in dry runs; windowed reads before history.
11. **Leaks through tools:** DATA_RULES rules 7-9 and 21-26, canary tests, logouts.
12. **People:** D15; base setup Thu or Fri; dry run 2 may slip to Sunday.
13. **Adoption:** in-person cards, Thai phone guide, help channel, weekday soft start.
14. **Host memory:** the window timetable.

## 13. Owner decisions (one list, answer once)
Reply "accept defaults" or name the numbers to change. **By Wed 30 Sep 12:00:** D0-D7, D10, D11, D15. **By Thu 1 Oct 12:00:** the rest. [r2 Dn] = the same question in Claude's design.
- **D0 Gates:** go/no-go 1 and 2 replace the Phase 4, 6 and 8 gates for this go-live (none was presented, and TEAM_SETUP section 3 needs a gate per phase); the Phase 6 reconciliation stays open, so pay stays shadow until R19; the Phase 8 pilot is replaced by this go-live and two weeks of hypercare. **Approve.**
- **D1 Plan:** this plan, DATA_RULES and the section 6 contract. **Approve.**
- **D2 No-login pupils** [r2 D1, D2]: Auth rows with a placeholder `.invalid` address, unknown password, unconfirmed, banned, nickname only; no username until a login. **Yes** (if no: a separate table, 2-3 days more).
- **D3 No logins in Algonova classes** [r2 D3]. **Yes.**
- **D4 Codes and branches** [r2 D7]. Evidence: all 2,233 filled codes are lowercase and fit the format; among 2026 starts one code is shared (2 rows); the 178-row placeholder has 0 rows starting in 2026 and fewer than 5 reports since 1 Sep; 513 of 520 reports since 1 Sep carry a known code. **Default:** lowercase and unique per school; the admin settles the one shared code; later archive classes with repeated codes get no code; online branch = "Online". Please confirm the branch list and whether "PK" means Pinklao.
- **D5 Week-1 scope** [r2 D11]: current classes, teachers and pupils; history in Phase 2 about a week later (moves item 7 of 18:12). **Yes.**
- **D6 No current teacher** [r2 D12]: `classes.teacher_id` is required (foundation.sql:60), so a class whose teacher has no current login email cannot load. **Default:** the admin names a current teacher with an email before dry run 2, or the class stays on the old sheet and is listed.
- **D7 Dates:** as section 3; zero float; Thursday checkpoint; Plan B **Wed 14 Oct** (soft start) or Fri 16 Oct (clean pay period, busiest weekend first).
- **D8 Classes and sessions:** the running rule (7.7), confirmed by the admin; 4 weeks first; about 60 `slot_drift` fixes; please list closure days by Thu 12:00 (13 and 23 Oct are holidays), otherwise each is cancelled by hand. **Approve.**
- **D9 Pay:** 1-15 Oct split (before 6 Oct the old way; from 6 Oct the approved-report file); shadow until R19; no period locked until you set a late-report policy; approvals do not wait for rates (unrated logs stay unpriced); My income hidden; IL and CUD sessions created in advance; name the payroll person and the channel for the file; send the September 2569 totals and rates outside SalaryRevision. **Approve; never invent a rate.**
- **D10 Hosting and credentials:** Supabase Pro (about USD 25 a month plus compute) with test and production in Singapore, backups, DPA signed; Netlify free address; you run every cloud command and log out after (option: a separate Supabase account for test). **Approve.**
- **D11 Privacy:** the pack by Wed 20:00; the adviser (staff and pupils, lawful basis, cross-border basis, DPO) by Fri 17:00; you approve the retention table and runbooks; staff notice Sat, parent notice Sun; you are the privacy contact; a staff deletion request in week 1 is answered by freezing the account and your decision. **Approve.**
- **D12 Logins and cards:** teachers of confirmed running classes (up to 50), with their application email; the other 2026 teachers (about 15) only if they still teach; cards printed here Sat evening, one named card holder per branch, in-person handover and resets. Name the admins and card holders privately. **Approve.**
- **D13 Names:** pupil = bracketed nickname or first name, never a surname; unregistered pupils get an admin-typed nickname or are skipped; class = code · course · day and time; rooms, branches and courses canonical; no parent data. **Approve.**
- **D14 Clashes:** one teacher's two same-time classes become one class with both rosters, one session per meeting, paid once; rooms exclusive unless marked shared or online. **Approve, unless combined classes are paid twice today.**
- **D15 People and this PC:** you and the named admin free Sat 3 (about 8 h here), Sun 4 evening and Mon 5 09:00-17:00 (if not: base setup moves to Thu or Fri, dry run 2 may slip to Sunday); the admin in a separate Windows account or only beside you; O3 and deny rules first. Option: move the originals to `D:/algth-realdata/originals` (copy, check SHA-256, remove the repo copy). **Confirm; admin beside you; originals stay.**
- **D16 After go-live:** the platform is the source of truth; the old sheet keeps fees; new enrolments in all three systems with a weekly count check; the named admin owns the form text and the daily form check; the Google Calendar stops at T; TA reports on the old form. **Approve.**
- **D17 Urgent classes default to `ours`** [r2 D4]. **Yes.**
- **D18 A course level on classes** [r2 D5]. **After go-live.**
- **D19 Erasure limits** [r2 D6] (immutable import batches, Auth's audit log, free-text comments). **Whole-batch retire and re-import; admins check comments.**
- **D20 A pupil leaving mid-term** [r2 D13] drops out of past sessions not yet logged. **Remove only after they are logged; a leave date in Phase 2.**
- **D21 Retire waits until approved pay is locked** [r2 D10], Phase 2. **Yes.**
Later: re-hiring former teachers [r2 D8]; how parents get invites [r2 D9].