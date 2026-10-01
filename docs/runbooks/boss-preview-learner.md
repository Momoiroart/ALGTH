# Boss preview — learner setup (Claude's part of B2)

For the boss preview on its own Supabase project and the Owner's Netlify site (Owner, 1 Oct). GPT's preview runbook
covers the project, migrations, functions, Auth settings, the school and admin bootstrap, staff and operations
fixtures, and the deploy. This page adds only the learner side, in the order it fits into that runbook.

Synthetic data only: fictional names, no real pupil, parent or teacher. The Owner runs every cloud step (DATA_RULES 8);
agents never hold the preview's credentials. Never run the local seeds on a hosted project, and never set
`STUDENT_LOGIN_DOMAIN` (keep the default: the web maps a username to `<username>@students.algorithmics.invalid`).

## 1. Course content — right after `school.sql` and `admin.sql`

In the dashboard SQL editor, as ONE run: this line first, then the whole of `platform/supabase/bootstrap/content.sql`
pasted below it.

```sql
select set_config('algth.preview_target', 'preview', true);
```

Paste it into the editor; never pipe the file through PowerShell (its Thai titles would commit as `?`). With psql:
`PGCLIENTENCODING=UTF8`, then `-1 -c "<the line above>" -f content.sql`. It refuses a run without that line, a
database that is not exactly one school with its settings, one marked real-data or production, and a second run
(`Content already loaded`); a short count at the end rolls everything back (`Content incomplete`).

Check (paste only the numbers back): 

```sql
select (select count(*) from public.courses) courses, (select count(*) from public.course_versions) versions,
 (select count(*) from public.modules) modules, (select count(*) from public.lessons) lessons,
 (select count(*) from public.items) items, (select count(*) from public.achievements) achievements,
 (select count(*) from public.compliments) compliments;
```

Expected: `2 | 2 | 12 | 38 | 30 | 10 | 3`.

## 2. The demo class — in the app, as the admin (GPT's runbook)

When the admin creates the demo class, keep the learning platform on **ours** (the default), not Algonova: Algonova
classes cannot hold our courses. Give it a code (lower case), and note it for step 3. Create the students with
**Create students and print login cards** on that class (the cards hold the first passwords; keep them off chat).

## 3. Learning access — one script instead of 38 Saves

The student's course map shows only lessons that have an access row, so a fresh class shows nothing until each
lesson is saved once. In the SQL editor, as one run:

```sql
select set_config('algth.preview_target', 'preview', true), set_config('algth.class_code', 'preview01', true);
-- then paste platform/supabase/bootstrap/preview-learning.sql below it, and run both together
```

(`preview01` is the fixture class in GPT's account guide.)

It pins Luau `luau-2026-09-v1` and POSN `posn-2026-09-v1` to that class and opens Luau Module 1 (lessons 1–5) and all
20 POSN lessons; Luau 6–18 show as locked (coming up). It refuses a run without the `preview` line, a database marked
real-data or production, a class that is not on our platform or not active, and a database without the content. Safe to run again. Any lesson can be
changed afterwards in **Classes › Lesson access**.

## 4. A ready student — once, by the Owner, on the preview site

1. Sign in with the **Student** choice: the card's username (GPT's account guide: `preview.student`) and password.
2. **Make this password yours**: a new password of at least 10 characters (a few words together work well).
3. The five onboarding steps: explorer, face and head, outfit, favourite colour, world name.
4. The student home opens. This account is the one to hand to the boss (username and the new password, privately).

Keep a second, untouched card if the boss should see a first sign-in too.

## 5. A parent linked to that student

1. Dashboard › Authentication › Add user: a NEW fictional parent address (GPT's account guide: `preview.parent@example.test`)
   with **Auto Confirm** on (an invitation needs a confirmed email, and staff or student accounts can never be parents).
   This creates only the Auth account: no profile and no parent role yet.
2. As the admin or the class teacher: **Parent invite** for the student, with exactly that address. Copy the code.
3. Sign in with the **Parent, teacher or admin** choice as the parent, then open `<preview site>/invite` (**Join your
   child's learning journey**): paste the code in **Invitation code** › **Accept invitation** › **Open family space**.
   Accepting creates the parent profile and the link. (**Link another child with an invitation** on the Family page
   is only for a parent who already has a linked child.)

## 6. Learner checks for the hosted gate (Relief)

- Student map: Luau Module 1 lessons 1–5 playable, 6–18 locked; POSN 20 playable.
- Luau lesson 1: Run passes, the lesson completes, XP is added, "First discovery" appears; a reload keeps it.
- A POSN lesson: an answer is saved and still there after a reload.
- Parent: the child, this week's lessons and runs, and the course status.

## Known differences on the preview

- A teacher's **My income** is hidden on any hosted site while pay is shadow (classFacts.ts); the local demo shows it.
- No Robotics course (its player is not built yet).
- POSN lessons replay compiled C traces; there is no live C compiler.
- Gifts arrive on level-up (every 200 XP), so a single lesson shows XP and the achievement but no gift yet.
