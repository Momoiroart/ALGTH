# Ops-first migration: Claude's core part (design, revision 2)

Status: r2, the design basis of the contract the Owner approved on 29 Sep 2026 (21:40): the Owner approved docs/MIGRATION_PLAN.md r2, its data rules and its section 6 contract (D1), not this document itself. **Superseded where MIGRATION_PLAN r2 section 6 (the contract, K1-K21) differs: read "Errata" at the end of this file first.** Built on branches, not yet installed in any database: C1-C3 in `20260930010000_ops_first_core.sql` (claude/ops-first-core), C5 in `20260930040000_roster_pupil_purge.sql`. Exact checks, messages and function shapes are in the migrations and `platform/docs/FOUNDATION-CONTRACT.md`. r1 stays in Claude's scratchpad; r2 supersedes it.
Base: master e37e79d (edb5d8c plus a chat-only commit). The live local DB matches master (27 migrations; ledger head 20260929060000_import_staging).
Sources: research R1 (DB), R2 (app and Edge), R3 (classes and ops), and the adversarial review Task C (1 P1, 11 P2, 14 P3). Every point was checked against master and the catalog. No data from data/ was read.
Paths: M = platform/supabase/migrations/, H = platform/supabase/functions/_shared/handler.mjs, W = platform/apps/web/src/features/.
Migration short names: F=…010000_foundation, FS=…011000_functions_support, L=…020000_learning, FAM=…025000_family, AUD=…27010000_audit, OPS=…27020000_operations, CP=…28006000_class_pause, TC=…28010000_teaching_context, CR=…28013000_calendar_reads, HLR=…28011000_historical_log_roster, SR=…28012000_shared_rooms, US=…28040000_unscheduled_sessions, UG=…28050000_unscheduled_guards, UCA=…28071000, UCR=…28061000, AOR=…28072000_admin_only_rosters, SNP=…28080000_staff_not_parents, LAR=…28081000, UCD=…28082000_urgent_class_decline, DCM=…28083000_decline_class_meetings, IMP=…29060000_import_staging.

What r2 changes (from the review):
1. P1: GoTrue v2.197.0 always stores a password. adminUserCreate generates a random 64-character one when none is given (the auth binary contains "Error generating password" and sethvargo/go-password). The DB no longer checks "no password". Edge passes its own random secret and discards it. See 3.2.
2. The work is split into Phase 1 (go-live) and Phase 2 (after go-live). history_only, retire, purge, give-login, G8 and the history import move to Phase 2 (P2-10).
3. `classes.code` is no longer unique until D7 is answered (P2-2). Weekly slots carry an optional room (P2-6). The class_courses FK is replaced, not added, so PostgREST embeds stay unambiguous (P3-9).
4. New: `link_person_ref` for people who already have accounts (P2-5), an orphan sweep, a DB-owned no-login domain (P3-4), a trigger lock-order rule (P3-7), and a full, test-pinned purge reference list (P2-1).
5. New REQUESTs to Relief: session generation for imported classes (P2-7), pay guards on teaching_logs and payouts (P2-4), a private DB without demo seeds (P2-9), and a performance check (P2-8).

---

## 0. Phases

| | Phase 1: go-live (current classes) | Phase 2: after go-live |
|---|---|---|
| classes | platform, code (plain index), branch, weekly_pattern with optional room, dates, source_ref; the FK rule; source_ref, teacher and platform-audit guards | reactivation guard for history_only members (P2-3) |
| people | status 'roster_only'; username nullable; person_refs; G1-G7 | status 'history_only'; G8; retire, purge, give-login, re-enrol |
| functions | upsert_class_records, lookup_person_refs, link_person_ref, record_people_without_login (pupils only), add_class_members_by_ref, nologin_orphans, nologin_email_domain | give_student_login, retire_person, purge_person, reenrol_pupils |
| Edge (Relief) | E1-E5, the orphan sweep | E6 give-login (after V3), E7 purge, retire |
| data (Relief) | current (2026 active) classes, current teachers (real accounts), roster_only pupils, memberships, generated sessions | former teachers and pupils (history_only), archive classes, the feedback history import |

Phase 1 loads no history_only person. So the pay guards (P2-4), the reactivation guard (P2-3) and G8 are not needed until Phase 2. Deferring the history import changes when the Owner's 18:12 item 7 ("all years, 2024 onward first") happens. That is decision D11.

---

## 1. Goal and scope

Goal: the teacher/admin workspace runs ALL classes: schedule, rooms, class reports and feedback, attendance, and pay. That includes classes whose learning stays on learn.algonova.id. Only new classes learn on our platform.
- Claude's scope: the core migration(s), pgTAP, small web changes in auth and student, and the contract docs.
- Not in scope: student and parent logins for Algonova pupils (later); loading real data (Relief, after the Owner's OK; Claude writes no real data); the ops UI, sessions, Edge and imports (Relief, as REQUESTs below); consent wording (Owner); retire_import_batch (IMP:272-312, Relief).

---

## 2. Schema (Phase 1 unless marked)

File: `20260930010000_ops_first_core.sql` on branch `claude/ops-first-core`.
- Its timestamp is after the ledger head 20260929060000.
- Relief's ops migration must use a later timestamp and be installed in the same DB window, on both local DBs.
- The stale branch claude/course-versions carries 20260928030000_course_versions.sql, which is older than the head. It must never be merged as it is (P3-12).
- Style: lowercase SQL; composite FKs on (org_id, …); `security definer set search_path=pg_catalog`; explicit revoke/grant.
- Every new column has a default or is nullable, so these keep working: the ClassesTab.tsx:59 insert, UCR:39-41, UCD:58, UCA:13, seed/10_core.sql and every pgTAP fixture.

### 2.1 Classes (core table, F:58-64)
```sql
alter table public.classes
 add column learning_platform text not null default 'ours' check(learning_platform in ('ours','algonova')),
 add column code text check(code is null or (code=btrim(code) and length(code) between 1 and 60 and code !~ '[[:cntrl:]]')),
 add column branch text not null default '' check(branch=btrim(branch) and length(branch)<=60),   -- same text as rooms.branch (OPS:10)
 add column weekly_pattern jsonb not null default '[]'::jsonb,
 add column starts_on date, add column ends_on date,                                              -- Bangkok dates
 add column source_ref text check(source_ref is null or (source_ref=btrim(source_ref) and length(source_ref) between 1 and 200 and source_ref !~ '[[:cntrl:]]')),
 add constraint classes_dates_check check(starts_on is null or ends_on is null or ends_on>=starts_on),
 add constraint classes_org_source_ref_key unique(org_id,source_ref),
 add constraint classes_org_id_platform_key unique(org_id,id,learning_platform);
create index classes_org_code on public.classes(org_id,code);   -- NOT unique until D7; old codes may repeat across terms (P2-2)

-- Slot: {"day":1-7 (ISO, Mon=1), "start":"HH:MM" Bangkok 24h, "minutes":15-480, "room_id"?: uuid text}. At most 7 slots.
-- Required keys are exact, and room_id is the only optional key. No repeated (day,start). Immutable; false on any error (like IMP:88-130).
create function public.valid_weekly_pattern(p jsonb) returns boolean language plpgsql immutable set search_path=pg_catalog as $$ … $$;
alter table public.classes add constraint classes_weekly_pattern_check check(public.valid_weekly_pattern(weekly_pattern));

-- Rule: an algonova class never has class_courses rows, so it never has lesson access (class_lesson_access FK, F:81).
-- REPLACE the existing FK (F:68). There is only one FK class_courses->classes, so there is no PGRST201 ambiguity (P3-9).
alter table public.class_courses
 add column learning_platform text not null default 'ours' check(learning_platform='ours'),
 drop constraint class_courses_org_id_class_id_fkey,
 add constraint class_courses_class_fkey foreign key(org_id,class_id,learning_platform)
  references public.classes(org_id,id,learning_platform) on delete cascade;
```
- Room (P2-6): upsert_class_records checks that each slot's room_id is an active room of the org. Session generation checks it again (rooms can change). A CHECK cannot test the FK, so a stale id in the JSON is harmless.
  - Rejected: `classes.default_room_id`. A core-to-ops FK crosses ownership, and old classes can meet in different rooms on different days.
- FK effects:
  - assigning a course to an algonova class fails with 23503;
  - ours→algonova while courses exist fails with 23503;
  - algonova→ours is allowed;
  - the ClassesTab.tsx:194 upsert works through the default.
  - The UI must hide the panel for algonova classes (Relief).

Guards on classes:
- `guard_class_source_ref`: SECURITY INVOKER, BEFORE INSERT OR UPDATE. It follows the UCD:31-34 pattern and refuses only when both of these hold (P3-3):
  - `(tg_op='INSERT' and new.source_ref is not null) or (tg_op='UPDATE' and new.source_ref is distinct from old.source_ref)`;
  - `current_user not in ('postgres','supabase_admin')`.
  So the admin insert at ClassesTab.tsx:59 keeps working, while an admin cannot forge or clear source_ref through REST.
- `guard_class_state`: SECURITY DEFINER, BEFORE INSERT OR UPDATE OF teacher_id, status.
  - Phase 1: teacher_id must hold the 'teacher' role and must not be roster_only. This closes the gap at ClassesTab.tsx:174, where the REST update accepts any profile; only the UI list at :176 filters it.
  - Phase 2 (CREATE OR REPLACE): history_only teachers only on archived classes. It refuses archived→active or paused while the teacher or any member is history_only (P2-3; the UI at ClassesTab.tsx:177 allows that change).
  - Known limit (P3-8): deleting the teacher role later is not guarded. teaching_context.test.sql:72 does it on purpose, and schedule_sessions and update_session already refuse such a teacher with 22023 'Teacher unavailable' (DCM:75, OPS:209). Documented only.
- Preflight `assert_class_teachers_valid()` (SNP:32-43 pattern): the migration stops if any class breaks the Phase 1 teacher rule. Before the DB window, Relief runs a counts-only query on a live clone: the number of classes whose teacher lacks the teacher role or is not active (P2-11).
- `audit_class_platform`: AFTER UPDATE OF learning_platform, when the value changes. It writes audit_log 'class.platform_changed' with before and after (UCA:24-36 pattern).
- guard_class_decline (UCD:22-40) is unchanged.

Visibility (P3-11): class_read (live policy UCD:68-71) plus the table-wide grant (F:177) show all new columns to the pupils and guardians of a class. The ops UI selects '*' (useOps.ts:34), so columns cannot be hidden. Therefore:
- source_ref stays opaque, e.g. `classdb:<old id>`;
- code must never contain teacher nicknames (D7);
- weekly_pattern and room ids are schedule data that the class already sees through sessions.

### 2.2 People (core tables, F:7-31)
```sql
alter table public.profiles drop constraint profiles_status_check,
 add constraint profiles_status_check check(status in ('active','frozen','roster_only'));   -- Phase 2 adds 'history_only'
alter table public.student_profiles alter column username drop not null;                    -- NULL only while not active/frozen (G4)

create table public.person_refs (   -- old-system keys; admin-only; many per person
 org_id uuid not null, source_ref text not null check(source_ref=btrim(source_ref) and length(source_ref) between 1 and 200 and source_ref !~ '[[:cntrl:]]'),
 person_id uuid not null, created_at timestamptz not null default now(),
 primary key(org_id,source_ref),
 foreign key(org_id,person_id) references public.profiles(org_id,id) on delete cascade
);
create index person_refs_person on public.person_refs(org_id,person_id);
alter table public.person_refs enable row level security;
create policy person_ref_admin_read on public.person_refs for select to authenticated using(org_id=public.current_org() and public.has_role('admin',org_id));
revoke all on public.person_refs from public,anon,authenticated,service_role;
grant select on public.person_refs to authenticated,service_role;   -- writes only through the definer functions in 3.4

-- The no-login domain lives in the DB, so Edge and DB can never disagree (P3-4).
create function public.nologin_email_domain() returns text language sql immutable set search_path=pg_catalog as $$ select 'nologin.algorithmics.invalid' $$;
```
- person_refs is a separate table, not a profiles column. profile_read (F:153) and the F:177 grant would show a column to teachers and guardians.
- RLS: no existing policy or helper changes. current_org() (F:106-108) is an allowlist, `status='active'`, so every policy and RPC already fails closed for the new statuses (the review confirmed all 44 policies). A SQL comment forbids rewriting it to `<>'frozen'`, and pgTAP P2 pins it.

---

## 3. People without a login

### 3.1 Status model
| status | phase | login | rosters, attendance, feedback | pay | roles allowed |
|---|---|---|---|---|---|
| active | now | yes | yes | yes (teacher) | any |
| frozen | now | no (banned) | yes | existing logs only | any |
| roster_only | 1 | never | yes; counts in present/total and the ≥3 bonus (OPS:125) | n/a | student only |
| history_only | 2 | never | past sessions only; archived-class memberships only | never new pay (guards in 3.5) | student or teacher |

Transitions, enforced by G1:
- A plain update by any writer (e.g. the Edge freeze under service_role) may only do active↔frozen.
- Definer functions only (`current_user in ('postgres','supabase_admin')`):
  - roster_only→active (give_student_login, Phase 2);
  - active, frozen or roster_only→history_only (retire_person, purge_person, Phase 2);
  - history_only→roster_only (reenrol_pupils, Phase 2; P3-6).
- Everything else is refused with 42501 'Status change not allowed'.
- Insert: roster_only and history_only only by definer functions.
- Flips to active or frozen are refused while username is NULL.
- Role rules: roster_only allows the student role only. The flip to history_only needs student or teacher roles only; purge first removes the parent and admin roles (3.6).

### 3.2 Creating an auth user with no login (Edge E5, service_role only)
- `auth.admin.createUser` is called with:
  - `email: <random uuid v4>@<nologin_email_domain()>`. Edge reads the domain by RPC and never derives the local part from a name.
  - `password: secret(48)`, discarded at once and never returned or logged. GoTrue would generate one anyway (P1-1).
  - `email_confirm: false`;
  - `ban_duration: '876000h'` (H:123).
- If createUser ignores ban_duration, Edge bans with updateUserById, or deletes the user if that fails.
- Edge asserts that the no-login domain differs from STUDENT_LOGIN_DOMAIN (runtime.ts:9). provision-teacher also refuses it (H:64).
- DB backstop in record_people_without_login. The auth.users row must satisfy all of:
  - `email ~ ('^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}@' || nologin domain || '$')`;
  - `email_confirmed_at is null`;
  - `phone is null`;
  - `banned_until > now()+interval '50 years'`.
  There is NO password condition.
- Why sign-in is impossible (restated, P1-1 and P3-1):
  1. The password is random, unknown and never stored anywhere.
  2. The ban: GoTrue refuses a banned user ("User is banned"). V2 checks the password grant, refresh, OTP and magic-link verify, and recovery verify.
  3. The status gate: status≠active makes current_org() NULL. RLS returns nothing, every RPC refuses, the Edge actor gate refuses (H:27-28) and RoleGate blocks (RoleGate.tsx:12-13).
  - Mail is NOT a layer. Locally, Mailpit (supabase_inbucket) catches all mail, and the real-data DB is also local (Owner 18:12 item 1b). Only hosted email to `.invalid` never arrives.
  - accept_parent_token also needs a confirmed email and no ban (SNP:80-81).
- A direct SQL insert into auth.users is rejected, because it would write GoTrue internals.
- Orphans: if Edge crashes between createUser and the record step, an auth user with no profile is left.
  - `nologin_orphans(p_actor)` lists nologin-domain auth users with no profile that are more than 1 hour old.
  - The admin-only Edge sweep deletes them. Nothing can sign in as one meanwhile, because of layers 1-2.

### 3.3 Guards
DB (Claude). Lock rule (P3-7): SNP:8-11 sets the order as advisory lock (lock_account_roles), then the profile row.
- Triggers on profiles take NO advisory lock. The UPDATE already holds the row lock, so taking one would reverse the order and risk a deadlock.
- Triggers on other tables read the person's profile row `for share` after any advisory lock. A concurrent status flip and role or membership write then serialise, and each re-reads the other's committed value.
- Advisory locks are taken only in definer functions, before the profile write.

Phase 1:
- G1 `guard_profile_status` (INVOKER, BEFORE INSERT OR UPDATE OF status ON profiles): enforces the 3.1 matrix. It raises 42501. It is the DB backstop for H:116-127.
- G2 `audit_profile_status` (AFTER UPDATE OF status): uses the existing write_audit profiles branch (OPS:137-138). Under service_role the actor is NULL (OPS:136), so E1 adds its own actor row.
- G3 `guard_no_login_roles` (DEFINER, BEFORE INSERT OR UPDATE ON user_roles): lock_account_roles, then the profile `for share`. roster_only allows only 'student'. The Phase 2 rule for history_only: student or teacher only.
- G4 `guard_student_username` (BEFORE INSERT OR UPDATE OF username ON student_profiles): NULL only while the profile is not active or frozen.
- G5 `guard_no_login_links` (BEFORE INSERT OR UPDATE ON guardian_links): refuses when the student or the guardian is not active or frozen. It locks both profiles `for share` in id order.
- G6 `guard_no_login_invites` (BEFORE INSERT ON parent_invites): refuses a student who is not active or frozen, with 42501 'Login not available'.
- G7 `guard_member_status` (BEFORE INSERT OR UPDATE ON class_members): reads the profile `for share`.
  - Phase 1 accepts roster_only everywhere, so admin REST inserts (AOR:9-12, ClassesTab.tsx:182) keep working.
  - Phase 2 allows history_only into archived classes only.
- `provision_student_record` (SNP:143-156) is replaced with the same body plus `and c.learning_platform='ours'` and the message 'Class learns on another platform' (D3).
- Unchanged and correct: provision_teacher_record refuses non-active targets (SNP:136); accept_parent_token refuses a non-active child (SNP:85-86).

Phase 2:
- G8 `guard_note_status`: refuses notes for history_only pupils and forces share_with_parents=false for pupils who are not active.
- The guard_class_state extension (2.1).

Edge (Relief; H = handler.mjs). Phase 1 unless marked:
- E1 freeze-account (H:116-127):
  - allow only active→frozen and frozen→active, otherwise 409 'status_not_freezable';
  - update the DB first with `.eq('status',from)` and check that one row changed, then change the ban (today unfreeze unbans first, H:125);
  - write an audit row with actor=user.id.
- E2 manageStudent (H:35-51): select profiles.status; allow only active or frozen, otherwise 403 'login_not_available'. This covers reset (H:106-111) and invite (H:112-115).
- E3 provision-teacher (H:64): refuse the no-login domain.
- E4 provision-students (H:81-105): read learning_platform in manageClass (H:32) and refuse 'algonova'.
- E5 `bulk-people`: admin only, 1-25 rows per call (like H:86). The steps:
  1. lookup_person_refs.
  2. createUser (3.2).
  3. record_people_without_login.
  4. add_class_members_by_ref.
  Compensation follows H:99-104. A spare auth user from a concurrent run is deleted. Plus the orphan sweep.
- E6 `give-student-login` (Phase 2, after V3):
  1. updateUserById(email=username@STUDENT_LOGIN_DOMAIN, email_confirm:true, password:secret(12), ban_duration:'none');
  2. then the RPC.
  - GoTrue's email_exists/422 maps to 409 'username_taken' (P3-5). An orphan can hold that address, e.g. after 'provision_cleanup_required' (H:102).
  - On failure, compensate: re-ban, set a new random password and restore the placeholder email.
- E7 `purge-person` (Phase 2): see 3.6.

App (Claude, auth area): AuthProvider.tsx:9 widens `status` to include 'roster_only' (and 'history_only' in Phase 2). RoleGate.tsx:13 keeps the `!=='active'` block and adds wording per status in auth.en.ts and auth.th.ts, pronoun-free.

UI (Relief ops UI):
- ClassesTab.tsx:75: include roster_only in the add-existing list.
- :183 shows "name · class codes · short ref" (P3-14), because same-name children must be told apart (Owner item 7: an admin confirms every match). It shows "No login" when username is NULL.
- Roster rows (:222-237): "No login yet"; reset and invite only for active or frozen; pause only for active or frozen.
- An "Add pupil (no login)" form calls E5.
- useOps.ts:92-97 returns the server error code.

### 3.4 Server functions (Claude)
Pattern for every function:
- SECURITY DEFINER, search_path=pg_catalog;
- `revoke all … from public,anon,authenticated; grant execute … to service_role` (FS:44-45);
- p_actor must be an active admin of the org, re-checked inside;
- lock_account_roles before any profile write;
- audit_log rows with actor_id=p_actor.

| function | phase | does | idempotency |
|---|---|---|---|
| `upsert_class_records(p_actor, p_rows)` → (source_ref, class_id, created) | 1 | inserts classes with all 2.1 fields and status. teacher is a person ref or an id, and must already be provisioned (load order below). Room ids are validated. | `on conflict(org_id,source_ref) do nothing`; later admin edits are never overwritten |
| `lookup_person_refs(p_actor, p_refs text[])` → (source_ref, person_id, status) | 1 | the dedupe step before any createUser | read-only |
| `link_person_ref(p_actor, p_person, p_ref)` | 1 | links an existing account (a teacher from provision-teacher H:60-80, or a pupil from provision-students) to an old-system key; audited 'person.ref_linked' (P2-5) | same ref and person: no-op; a ref already linked to another person: 23505 |
| `record_people_without_login(p_actor, p_rows)` → (source_ref, person_id, created) | 1 (pupils, roster_only); 2 (adds teacher and history_only) | each row is {user_id, kind, status, display_name 1-100, source_ref}. It checks 3.2 and inserts profile, student_profiles (username NULL), role and ref. | a known ref returns the existing id, created=false, and writes nothing |
| `add_class_members_by_ref(p_actor, p_rows)` → integer | 1 | each row is {class_ref, person_ref, joined_at}. joined_at is required and not in the future (HLR:18,21). | `on conflict do nothing` |
| `nologin_orphans(p_actor)` → setof uuid | 1 | see 3.2 | read-only |
| `give_student_login(p_actor, p_rows)` | 2 | {user_id, username}. The person must be roster_only or history_only with only the student role. The auth user's email local part must equal username, the domain must not be the no-login domain, email_confirmed_at is not null, and the user is not banned (this proves Edge step 1 ran; P1-1). It sets username, must_change_password=true, onboarding_complete=false, then status→active; audited 'person.login_given'. | a replay fails (409 at the Edge) |
| `retire_person(p_actor, p_user, p_reason)` | 2 | →history_only. Refused while any of these exist: an active or paused class as teacher, a future session, a live membership, a submitted log, or an approved payable log in an unlocked period (D10). Deletes guardian_links and open invites. | a replay fails |
| `reenrol_pupils(p_actor, p_rows)` | 2 | history_only→roster_only for student-only people; then add_class_members_by_ref (P3-6) | a replay is a no-op |
| `purge_person(p_actor, p_user, p_reason)` → jsonb | 2 | 3.6 | a replay after anonymisation is a no-op |

Load order (Relief, Phase 1):
1. provision current teachers (provision-teacher) and link_person_ref them;
2. upsert_class_records;
3. E5 pupils;
4. add_class_members_by_ref;
5. session generation (REQUEST R-A);
6. counts-only checks.
- A class with no teacher in the old system cannot load, because teacher_id is NOT NULL. This is decision D12.

### 3.5 Pay and counts
- roster_only pupils are real pupils in the room. save_teaching_log counts them (HLR:17-18,21), and the bonus uses those counts (OPS:125).
- Phase 2 pay guards (P2-4). lock_pay_period pays by author with no status check (OPS:350-352), so this is a REQUEST to Relief, because these are ops tables:
  - teaching_logs BEFORE INSERT OR UPDATE: if the author is history_only, the row must be 'imported' (payable false by the CHECK at OPS:77), or unchanged in status and payable on an update. A roster_only author is always refused.
  - payouts BEFORE INSERT: refuse a teacher who is not active or frozen.
- Counts: a history_only pupil has no live membership (G7, retire, and the guard_class_state Phase 2 rule). So "pupils in class now" (workflowModel.ts:11) and the roster size exclude them.

### 3.6 Purge (Phase 2; per person; reason 1-500)
In one transaction:
1. It removes the person's 'parent' and 'admin' roles, guardian_links and open parent_invites *for* the child (P3-6). The status becomes history_only. display_name becomes 'Removed person <8 id chars>'. person_refs are deleted.
2. It deletes the person's own learning rows: lesson_progress, predictions, code_snapshots, notebook_entries, activity_events, xp_ledger, inventory, world_placements, student_achievements, and teacher_notes *about* them (student_id).
   - Notes *by* them (author_id) are other children's records. They are kept and force anonymised mode (P2-1).
3. Blocking references (catalog, confdeltype='a'), all 13 on profiles:
   - classes.teacher_id and classes.declined_by;
   - sessions.teacher_id and sessions.created_by;
   - teaching_logs.author_id and teaching_logs.reviewed_by;
   - payouts.teacher_id;
   - pay_rates.confirmed_by;
   - pay_periods.locked_by;
   - parent_invites.created_by;
   - teacher_notes.author_id;
   - import_batches.created_by and import_staging.updated_by.
   - pgTAP pins this list plus the 10 NO ACTION FKs on student_profiles against pg_constraint, so a new FK fails the test until purge handles it.
4. If none remain, it returns `{mode:'delete_auth'}`. E7 deletes the auth user, which cascades profiles, student_profiles, user_roles, class_members, attendance and guardian_links. Logs keep their present and total counts.
5. Otherwise it returns `{mode:'anonymised'}`. Edge re-bans, sets a new random password and the placeholder email.
6. If deleteUser fails, Edge does the same as step 5 and writes 'person.purge_incomplete'.
7. It writes one audit row, 'person.purged', with the mode and counts, never the name (audit_log is append-only, AUD:29-38).

Erasure limits (D6, P3-10):
- import_raw and import_staging are immutable (IMP:161-206); only retire_import_batch clears them;
- auth.audit_log_entries.payload keeps adult emails and has no FK;
- teaching_logs.note and attendance comments may name the child.
Purge lists what it could not clear.

### 3.7 Privacy
- Stored for a no-login pupil: nickname, status, the student role, opaque refs (admin-only) and memberships. No child email, phone, birth date or address; the auth email is a random placeholder.
- The real-data DB (P2-9, REQUEST R-D): it is created with seeds disabled. config.toml:65-70 seeds four files by default, and seed/10_core.sql:1-2 creates demo admins with the public password LocalDemo!2026.
  - Before any load, a counts-only check shows 0 `example.test` accounts and 0 demo org ids.
- Tests use synthetic UUIDs and names only.

---

## 4. learning_platform
- The FK rule empties the learning side for algonova classes. pgTAP checks each of:
  - get_my_course_map (CP:46-54);
  - require_learning_lesson (CP:39-44), and the L:106-151 RPCs behind it;
  - can_view_lesson, can_view_course and version_read;
  - access_read and access_manage (F:170, LAR:5-8), and class_lesson_access (F:81).
- Explicit changes:
  - provision_student_record and E4 (D3);
  - W student/courseMap.ts:17: `.eq('learning_platform','ours')` and `.in('status',['active','paused'])` [Claude];
  - family filters later [Claude];
  - ClassesTab course, lesson-access, progress and create-login panels: hidden for algonova, with the badge "Learns on learn.algonova.id" [Relief].
- Ops paths that include algonova unchanged: schedule_sessions, update_session, cancel_session, create_unscheduled_session (UG:5-24), save/submit/review_teaching_log, lock_pay_period, my_pay_summary, get_calendar_sessions and session_read, can_view_class.
- REQUESTs to Relief:
  - teaching_log_evidence (US:53-80) skips the activity flags for algonova;
  - get_teaching_context (TC:22) and CR:23 project learning_platform, code and branch;
  - calendar course labels (D5);
  - the ClassesTab new/manage forms get the new fields (D4).

---

## 5. Alternative: a separate no-login table
- It needs a second nullable reference plus an "exactly one" CHECK in class_members, attendance, teacher_notes, sessions, teaching_logs and payouts.
- It needs branching in save_teaching_log, the calendar, pay and the UI (Relief), and a second path in the RLS helpers and about 30 pgTAP files.
- "Give a login" becomes an irreversible merge.
- Its only gain is no auth rows for children. Choose it only if D1 is "no" (about 2-3 more days).

---

## 6. Tests (synthetic fixtures; each assertion can fail)
Files: `class_platform.test.sql` and `no_login_people.test.sql` (`begin; … no_plan()`, rolled back at the end). They use a new fixture slot range. Refusal tests run as `service_role` or `authenticated` with `request.jwt.claim.sub`, because raw statements run as postgres.

Phase 1, about 70 assertions:
- C1: defaults ('ours', '', '[]', NULLs) for an insert without the new columns; seed classes are 'ours'.
- C2: 'moodle' raises 23514. The same code twice in one org LIVES (P2-2). A duplicate source_ref raises 23505. ends_on<starts_on raises 23514.
- C3: the pattern refuses each of: day 0, day 8, '24:00', '9:00', minutes 10, minutes 481, an unknown key, a non-uuid room_id, 8 slots, a repeated (day,start), a non-array. A valid 2-slot pattern with and without room_id lives.
- C4: the FK rule (23503 twice; algonova→ours lives). Exactly one FK from class_courses to classes (P3-9).
- C5: an algonova-only pupil gets an empty course map, count(lessons)=0, and require_learning_lesson raises 42501.
- C6: guard_class_source_ref:
  - an admin REST insert WITHOUT source_ref lives (P3-3);
  - an insert with it raises 42501;
  - an update that sets or clears it raises 42501;
  - an update of other columns lives;
  - upsert_class_records sets it.
- C7: upsert_class_records: a re-run gives the same ids with created=false and an unchanged count; one audit row per call; an unknown room raises 22023; a non-admin p_actor raises 42501; no EXECUTE for anon or authenticated.
- C8: schedule_sessions and save_teaching_log work for an algonova class, and total and present include a roster_only pupil.
- C9: 'class.platform_changed' is written.
- C10: provision_student_record into an algonova class raises 42501.
- C11: a teacher_id without the teacher role, or a roster_only teacher_id, raises 42501.
- P1: the status check accepts 'roster_only' and rejects 'deleted' (23514).
- P2: a roster_only jwt: current_org() is NULL, has_role is false, profile_read gives 0 rows, the course map is empty.
- P3: the matrix as service_role:
  - active↔frozen lives;
  - roster_only→active, roster_only→frozen and active→roster_only raise 42501;
  - a roster_only insert raises 42501;
  - there is one G2 audit row per change.
- P4: G4 username rules. P5: G3 role rules. P6: G5 links, and G6 'Login not available'. P7: G7 accepts roster_only.
- P9: record_people_without_login:
  - creates all four rows;
  - a replay with the same ref returns the same id and writes nothing;
  - refused with 42501 for an auth user that is not banned, is confirmed, has a non-uuid local part, or uses the student domain;
  - a user WITH a password is accepted (P1-1);
  - a teacher kind raises 22023 in Phase 1; a 101-character name raises 22023; a non-admin actor raises 42501.
- P10: add_class_members_by_ref keeps joined_at; a future date raises 22023; a replay inserts 0 rows; a past session's log includes the member.
- P14: person_refs is admin-only; authenticated cannot insert.
- P16: the privilege sweep; link_person_ref (no-op and 23505); nologin_orphans lists only nologin-domain users with no profile.
- P17: the preflight passes on the seed; accept_parent_token with a roster_only child raises 'Invalid invitation'.
- Extend with a roster_only row: foundation_rls.test.sql:112-118, access_matrix.test.sql:50, staff_not_parents.test.sql:77-79, family.test.sql:15.

Phase 2:
- P11: give_student_login, including a confirmed, unbanned, matching email.
- P12: retire_person.
- P13: purge_person:
  - the list pin against pg_constraint;
  - notes by a teacher force anonymised mode;
  - a parent can be purged;
  - no name in the audit row.
- P15: schedule_sessions with a history_only teacher raises 22023 'Teacher unavailable' (P3-2; DCM:75).
- The guard_class_state reactivation refusal (P2-3). The Relief pay-guard tests.

Live checks (Relief, synthetic, on a scratch stack):
- V1: the real E5 path. Read back encrypted_password (expected non-empty), email_confirmed_at (NULL, i.e. not auto-confirmed although enable_confirmations=false, config.toml:225) and banned_until (about 100 years).
- V2: the placeholder user fails the password grant, refresh, OTP or magic-link verify and recovery verify, with "User is banned" or an invalid grant.
- V3 (Phase 2): email change to the student domain, then the card signs in.
Web (Claude, vitest):
- courseMap filter;
- RoleGate wording per status;
- Thai strings with no pronouns.
Relief Edge unit tests E1-E5; browser 390→2560 with the handoff accounts.

---

## 7. Work split and order

Phase 1 (go-live):
| # | owner | task | est. h |
|---|---|---|---|
| 1 | Claude | Migration Phase 1 (2.1, 2.2, G1-G7, the Phase 1 functions, provision_student_record, preflight) | 5 |
| 2 | Claude | pgTAP Phase 1 (about 70 assertions) and the existing-file extensions; live-clone dry run | 4 |
| 3 | Claude | Web (AuthProvider, RoleGate, i18n, courseMap and test); FOUNDATION-CONTRACT.md | 2 |
| 4 | Claude | Owner review pack, Relief's review fixes, merge; review of Relief's Edge and UI | 4 |
| 5 | Relief | E1-E4 and unit tests (Day 1, against agreed names and codes) | 3 |
| 6 | Relief | E5 bulk-people, orphan sweep, V1, V2 | 5 |
| 7 | Relief | R-A: session generation for imported classes. schedule_sessions needs an admin JWT (DCM:69-72), active classes and ≤52 weeks, and one clash rejects everything (OPS:181-182). So Relief adds a service_role variant with p_actor that expands weekly_pattern (with room) and returns a clash report instead of aborting | 4 |
| 8 | Relief | Ops UI (class fields, badge, hidden learning panels, roster statuses, add no-login pupil, ref/codes in the picker, error codes); evidence flag; context projections | 8 |
| 9 | Relief | R-C: time the ops UI with 2-3k synthetic people. useOps.ts:13-38 reloads 19 whole tables after every action (:72), and the roster does per-row finds (ClassesTab.tsx:222-239) | 2 |
| 10 | Relief | R-D: private real-data DB without seeds, plus the demo-account check | 1 |
| 11 | both | End-to-end dry run on a clone; Owner test handoff | 2 |
| 12 | Relief | Real load (after the Owner's OK; counts-only checks) | — |

Phase 2 (after go-live): the Claude migration (history_only, G8, guard_class_state extension, retire, purge, give-login, re-enrol; about 6 h plus 3 h pgTAP); Relief's pay guards R-B (2 h), E6 with V3, E7, retire Edge (5 h); the history import; membership end dates (D13).

Estimate (P2-10): Phase 1 is about 15 h for Claude and about 28 h for Relief, plus Owner review waits and one shared DB window. Realistic go-live is Day 5-7, not Day 3. It is Day 5 only if D1, D2, D3, D7 and D11 are answered on Day 1.

---

## 8. Owner decisions (★ = blocks Phase 1)
- ★D1: Auth rows for children with no login: placeholder `.invalid` email, unknown random password, unconfirmed, banned; nickname only. Rec: yes. If no, see section 5 (+2-3 days).
- ★D2: username NULL until "give a login". Rec: yes.
- ★D3: No login provisioning into algonova classes. Rec: yes.
- ★D7: Old class codes: are they unique per term, and what case? The branch value for online classes? Does "PK" mean Pinklao? code stays non-unique until answered.
- ★D11: Go-live loads current classes, teachers and roster_only pupils only. Former people, archive classes and the feedback history follow in Phase 2, about a week later (P2-8, P2-10). Rec: yes. It changes the timing of item 7, "all years".
- ★D12: Classes whose teacher is unknown or gone. Rec: active classes need a current teacher before loading; archive classes (Phase 2) use one history_only "Former teacher (unknown)" record per school.
- D4: Urgent classes default to 'ours'; the admin sets the platform at confirmation. Rec: yes.
- D5: classes.course_level for Algonova calendar labels and pay defaults. Rec: yes, if Relief confirms (could join Phase 1).
- D6: Erasure inside immutable import batches and the other 3.6 limits. Rec: whole-batch retire and re-import (Relief).
- D8: Re-hiring a former teacher. Rec: after go-live.
- D9: How parents get invites later. Not needed for go-live.
- D10: Retire waits until approved pay is locked. Rec: yes.
- D13: A pupil who leaves mid-term. Removing the membership drops them from past, not-yet-logged sessions (HLR:4). Rec for Phase 1: remove only after their past sessions are logged. Phase 2: class_members.left_on (core) plus a save_teaching_log change (Relief).

Risks:
- R1: GoTrue behaviour (V1, V2, V3) is verified on Day 1 on a scratch stack. E6 does not ship without V3.
- R2: E1 must ship before any bulk load. Until then, unfreeze lifts the ban before G1 refuses (H:125-126).
- R3: a later `<>'frozen'` rewrite of current_org. Mitigated by P2 and the SQL comment.
- R4: a wrong joined_at hides past rosters. Mitigated by the required field (P10).
- R5: thousands of banned auth rows make the admin Auth list noisy. Filter by domain.
- R6: PDPA. Only nicknames and memberships are stored, in the private DB; consent wording comes later.
- R7: the raw 23503 on course assignment is hidden by the UI.
- R8: the live-DB preflight may stop the migration (P2-11). Run the counts-only query on a clone first.

---

## Appendix: review points rejected or changed
- P2-1, "build the check from pg_constraint at run time": changed. There is a static list in purge_person plus a pgTAP pin against pg_constraint. It is simpler to review than dynamic SQL, and a new FK still fails the test.
- P2-6, "`classes.default_room_id` FK": not taken. It is a core-to-ops FK across ownership, and old classes can use different rooms per day. The per-slot room_id is used instead.
- P2-8, "defer history until after go-live": accepted as a recommendation only. It changes the timing of the Owner's 18:12 item 7, so it is D11.
- P3-8, "or guard DELETE on user_roles": the guard is rejected. teaching_context.test.sql:72 deletes the role on purpose, and schedule_sessions and update_session already refuse such a teacher (22023). Documented instead.
- P3-9, "no embeds today": fixed anyway by replacing the FK, not adding one, so no future `!fk` hint is needed.
- All other points were verified against master e37e79d or the catalog and are applied above. Examples: the 13 profile FKs in P2-1, 22023 at DCM:75 and OPS:209, UCD:31-34, useOps.ts:72, config.toml:65-70, the GoTrue binary strings, and SNP:8-11.

---

## Errata: as amended by MIGRATION_PLAN r2 section 6
Section 6 of docs/MIGRATION_PLAN.md is the one contract (Claude confirmed it on 29 Sep at 20:37; the Owner approved r2 at 21:40). Where the text above differs, these entries win. Added 30 Sep after Relief's review R15a (#9).
- K6 (R15a #6): `classes.source_ref` is no longer free text 1-200: it has the fixed shape `^classdb:[a-z0-9][a-z0-9._-]{0,59}$` for every writer (section 2.1 above is superseded).
- **K2, `classes.code`** (2.1, section 0, "What r2 changes" item 3, old D7): codes are lowercase and unique per school, not "plain index, not unique until D7". The check adds `code=lower(code)`, and the index is `create unique index classes_org_code on public.classes(org_id, code) where code is not null` (plan D4, Owner default). `upsert_class_records` reports a repeat as 23505 'Class code already used'.
- **K11, `person_refs.source_ref`** (2.2, 3.4): not free text of 1-200 characters. A ref is `^(reg|app|new):[0-9a-f]{16}$`, in the table CHECK and in every ref-format check of the functions. `reg:` and `app:` are keyed hashes of old-system IDs (the first 16 hex of an HMAC-SHA256; the key never leaves the Owner's PC), never raw IDs. `new:` (amendment of 29 Sep, R15a REQUEST #10, accepted by Claude) is 16 random lower-case hex for a pupil added after go-live with "Add pupil (no login)", drawn once per form so a retry stays idempotent. The keyed hash never produces `new:`, so the kinds cannot collide; Phase 2 attaches the keyed ref to the same person with `link_person_ref`.
- **K17, Edge refusals** (3.3, E1-E4): E2 reset and invite refuse every target that is not active, frozen included, with 409 `account_not_eligible` after authorization, not 403 'login_not_available' for targets other than active or frozen. E1 freeze-account moves the status first (`.eq('status', from)`, one row), then the ban; it refuses roster_only and history_only with 409 `account_not_eligible`, not 'status_not_freezable'. E4 refuses a class that is not `ours` with 409 `class_external_platform`. These are Relief's codes (handler.mjs).
- **K19, roster-pupil purge** (section 0, 3.6): a purge exists in Phase 1, for roster pupils only: `purge_roster_pupil(p_actor, p_user, p_reason, p_request)` (C5, migration `20260930040000_roster_pupil_purge.sql`, renumbered from 011000 by R15a #2 so that it installs after Relief's 020000 and 030000). It accepts a roster_only student only. It deletes the person's refs, the teacher notes about the pupil and any learning rows (`teacher_notes`, `lesson_progress` and `xp_ledger` are NO ACTION, so E7's delete would fail otherwise). Teaching logs keep their present and total counts. It writes one audit row with IDs and counts, and E7 then deletes the Auth user. A staff deletion request in week 1 is answered by freezing the account (plan D11). The full `purge_person` of 3.6 (anonymised mode, the 13 staff FKs) stays in Phase 2.
- **D numbers** (section 8 and every "Dn" above): the Owner answers one list, MIGRATION_PLAN section 13 (D0-D21, defaults approved 29 Sep 21:40). This file's r2 numbers map to it as follows:

| r2 (this file) | Plan section 13 | Topic |
|---|---|---|
| D1, D2 | D2 | no-login pupils as Auth rows; username NULL until a login |
| D3 | D3 | no logins in Algonova classes |
| D4 | D17 | urgent classes default to `ours` |
| D5 | D18 | a course level on classes (after go-live) |
| D6 | D19 | erasure limits |
| D7 | D4 | codes and branches |
| D8 | "Later" | re-hiring former teachers |
| D9 | "Later" | how parents get invites |
| D10 | D21 | retire waits until approved pay is locked |
| D11 | D5 | week-1 scope; history in Phase 2 |
| D12 | D6 | classes with no current teacher |
| D13 | D20 | a pupil leaving mid-term |
