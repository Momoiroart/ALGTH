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

## 1b. POSN topic modules (P2): after `content.sql`, or at the next preview update

`content.sql` loads the 20 POSN lessons in seven paper units (one per exam year). P2 (2 Oct) regroups them into topic
modules, each easy to hard: **Loops** (9), **Nested loops and patterns** (10) and **Arrays and strings** (1). On a
preview that already has content, the student map changes as soon as this runs, because the app reads the units from
the database. Run it only when the Owner updates the preview.

In the SQL editor, as ONE run: the same `preview` line first, then the whole of
`platform/supabase/bootstrap/posn-topic-modules.sql` pasted below it.

What it does:
- adds the three topic modules
- moves the 20 lessons into them, in the new order
- deletes the paper units once they are empty

Lesson ids and the content version stay, so lesson access, saved work and progress are kept.

It refuses:
- a run without the `preview` line
- a database that is not exactly one school with its settings
- a database marked real-data or production
- POSN content other than `content.sql`'s 20 lessons

Nothing is printed, and it is safe to run again.

Check (paste only the rows back):

```sql
select m.slug, count(l.id) lessons, min(l.sort_order) first, max(l.sort_order) last
from public.modules m join public.courses c on c.id = m.course_id left join public.lessons l on l.module_id = m.id
where c.slug = 'posn' group by m.slug, m.sort_order order by m.sort_order;
```

Expected rows, and no others:

| slug | lessons | first | last |
|---|---|---|---|
| posn-loops | 9 | 1 | 9 |
| posn-nested-loops | 10 | 10 | 19 |
| posn-arrays-strings | 1 | 20 | 20 |

The section 1 check then shows 8 modules instead of 12.

## 1c. POSN P3 lessons: after 1b, at the next preview update

`posn-p3-lessons.sql` adds the lessons P3 has built so far (now 2564 Q7, 2566 end-of-camp Q6, 2566m Q4, 2567m Q6,
2566m Q3, 2567m Q3, 2567m Q4, 2564 Q3, 2564 Q4, 2565 Q3, 2561 Q5, 2566m Q2, 2567m Q5, 2567m Q9, 2566m Q1, 2567m Q8 and 2562 Q3) to their topic modules, and puts every POSN lesson at its number in the course order, as the local seed has them.
As in 1b, the student map changes as soon as it runs, so run it only when the Owner updates the preview.

In the SQL editor, as ONE run: the same `preview` line first, then the whole of
`platform/supabase/bootstrap/posn-p3-lessons.sql` pasted below it.

It refuses:
- a run without the `preview` line
- a database that is not exactly one school with its settings
- a database marked real-data or production
- a database without 1b's topic modules
- an unexpected number of POSN lessons

Nothing is printed, and it is safe to run again. Lesson ids and the content version stay, so saved work and progress are
kept.

The new lessons get no access row, so the map shows them only once they are opened: in **Classes › Lesson access**, or
by running section 3 again (which also undoes any other change made in Lesson access since).

Check with 1b's query. Expected rows, and no others:

| slug | lessons | first | last |
|---|---|---|---|
| posn-loops | 16 | 1 | 16 |
| posn-nested-loops | 20 | 17 | 36 |
| posn-arrays-strings | 1 | 37 | 37 |

The section 1 check then shows 55 lessons instead of 38 (37 POSN).

## 1d. HKICO courses (Python, Blockly, Scratch): after 1c, at the next preview update

Three add-ons, one per course, each with its modules, its lessons and their server keys, as the local seed has them:

| File | Course | Modules | Lessons |
|---|---|---|---|
| `platform/supabase/bootstrap/hkico-python-course.sql` | HKICO Python | 5 | 29 |
| `platform/supabase/bootstrap/hkico-blockly-course.sql` | HKICO Blockly | 1 | 4 |
| `platform/supabase/bootstrap/hkico-scratch-course.sql` | HKICO Scratch | 1 | 4 |

Run them only together with the Netlify upload of the build that has these lessons. No class gets a course and no lesson
gets an access row, so nobody sees them until an admin pins and opens them (below).

For each file, as its own query in the SQL editor:
1. Open the file **in Notepad** (never through PowerShell: its Thai titles would arrive as `?`), select all and copy.
2. In a new query, type this line first:

   ```sql
   select set_config('algth.preview_target', 'preview', true);
   ```

3. Paste the file right below it and run both together as **one** query.

It refuses:
- a run without the `preview` line
- a database that is not exactly one school with its settings
- a database marked real-data or production
- a database without the step-key migrations (`Needs migrations 20261016110000 and 20261016130000`)

Nothing is printed, and it is safe to run again (the rows are skipped, the keys are written again). If it shows an
error, stop and tell Relief the error text only.

Check (paste only the rows back):

```sql
select c.slug, v.version, (select count(*) from public.modules m where m.course_id = c.id) modules,
 (select count(*) from public.lessons l where l.course_id = c.id) lessons,
 (select count(distinct k.lesson_id) from public.lesson_step_keys k join public.lessons l on l.id = k.lesson_id
  where l.course_id = c.id) lessons_with_keys
from public.courses c join public.course_versions v on v.course_id = c.id
where c.slug like 'hkico-%' order by c.slug;
```

Expected rows, and no others:

| slug | version | modules | lessons | lessons_with_keys |
|---|---|---|---|---|
| hkico-blockly | hkico-bl-2026-10-v1 | 1 | 4 | 4 |
| hkico-python | hkico-py-2026-10-v1 | 5 | 29 | 29 |
| hkico-scratch | hkico-sc-2026-10-v1 | 1 | 4 | 4 |

Then, once the class `preview01` exists (section 2), as the admin on the preview site, for each HKICO course:
1. **Classes** › the class `preview01` › **Overview** › **Change course**.
2. **Add a published course version**: choose **HKICO Python · hkico-py-2026-10-v1** (then **HKICO Blockly ·
   hkico-bl-2026-10-v1**, then **HKICO Scratch · hkico-sc-2026-10-v1**) › **Add**.
3. **Lessons** › **Open on a set date, or change many at once** › **Change several lessons**: **Course** = that course ›
   **Select all lessons in this course** › **Open now** › **Confirm change**. One lesson at a time works too, in the
   **Lesson access** list above it.

Section 3's script does not touch these courses, so a rerun of it keeps their pins and access.

## 2. The demo class — in the app, as the admin (GPT's runbook)

Follow GPT's accounts guide, section 2 steps 3–4: the class `preview01 · Luau + POSN` with **Code** `preview01` and
**Where pupils learn** › **On this platform** (Algonova classes cannot hold our courses). On a completely empty school
the first create form may show only the name and the teacher: after creating it, open the class › **Teacher and
student assignments**, check or set **Code** and **Where pupils learn** there, and press **Save class settings**. The
student comes from that guide's step 6 (exactly one line in **Create students and print login cards**; the card
holds the first password, so keep it off chat).

## 3. Learning access — one script instead of 38 Saves (55 after 1c)

The student's course map shows only lessons that have an access row, so a fresh class shows nothing until each
lesson is saved once. In the SQL editor, as one run:

```sql
select set_config('algth.preview_target', 'preview', true), set_config('algth.class_code', 'preview01', true);
-- then paste platform/supabase/bootstrap/preview-learning.sql below it, and run both together
```

(`preview01` is the fixture class in GPT's account guide.)

It pins Luau `luau-2026-09-v1` and POSN `posn-2026-09-v1` to that class and opens Luau Module 1 (lessons 1–5) and all
the POSN lessons (20, or 37 after 1c); Luau 6–18 show as locked (coming up). It refuses a run without the `preview`
line, a database marked real-data or production, a school without settings, a class that is not on our platform or not
active, and a database without the content. Any lesson can be changed afterwards in **Classes › Lesson access**.

If it says `No such class on this platform`: the class has no code `preview01`, or **Where pupils learn** is not **On
this platform**. Fix both in the class's **Teacher and student assignments** › **Save class settings**, then run the
same query again.

Safe to run again, but a rerun restores exactly this layout (Luau 1–5 and POSN open, Luau 6–18 locked), so it also
undoes any change made in **Lesson access** since.

## 4. A ready student — once, by the Owner, on the preview site

1. Sign in with the **Student** choice: the card's username (GPT's account guide: `preview.student`) and password.
2. **Make this password yours**: a new password of at least 10 characters (a few words together work well).
3. The five onboarding steps: explorer, face and head, outfit, favourite colour, world name.
4. The student home opens. This account is the one to hand to the boss (username and the new password, privately).
   GPT's accounts guide (section 4) then has the Owner complete Luau lesson 1 once, so the boss sees saved progress.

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

- Student map: Luau Module 1 lessons 1–5 playable, 6–18 locked; POSN 20 playable (37 after 1c).
- Luau lesson 1 (completed by the Owner during setup): after signing in again its completion is retained — the
  lesson shows as completed, the XP is kept and "First discovery" is there.
- A POSN lesson: an answer is saved and still there after a reload.
- Parent: the child, this week's lessons and runs, and the course status.

## Known differences on the preview

- A teacher's **My income** is hidden on any hosted site while pay is shadow (classFacts.ts); the local demo shows it.
- No Robotics course (its player is not built yet).
- POSN lessons replay compiled C traces; there is no live C compiler.
- Gifts arrive on level-up (every 200 XP), so a single lesson shows XP and the achievement but no gift yet.
