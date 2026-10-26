# Admin redesign (PLAN item 2): direction and M1 sketch

Relief's 07:50 PLAN, item 2: a real redesign of the admin legacy pages and the teacher view. The vision source is the admin Today page and the Calendar room board. Native static drawings only, with synthetic classes, teachers and pupils. These are not application, permission or browser evidence.

`python generate.py --out <dir>` draws 16 frames per language: EN and TH, PC 1440, tablet 820 and phone 390. `python ../class-monitoring-2026-10-24/verify.py <dir>` checks for overlaps and off-frame text. The result is 0 problems.

## Rules for every page

- **Every function and data path stays.** There is no change to any RPC, edge function, migration or seed.
  - Every write in the page inventory (GPT 25 Oct) keeps the same call.
  - Deep links keep working: `?class=`, `?view=register`, `?report=`, `#class-setup`, `#staff-accounts`, `#accounts`, `#families`, `#lesson-access`, `#pay-*`.
  - The focus targets in OperationsPage (`.report-picked …`) keep working too.
- **Where it shows.** The new layouts show when the admin "new workspace" is on. With it off, the admin pages stay exactly as they are. Teachers get the new layouts in M5, inside the teacher frame.
- **Do-not-touch pages are not edited.** Shared components are changed only behind the new-view class. Every handoff lists the pages it could reach.

## The page grammar, taken from Today and Calendar

Every page follows the same order from top to bottom:

1. **Head.** An h1 and one context line ("48 classes · all branches · 5 need you"), with one primary action on the right.
2. **Attention band.** Today's band:
   - a soft risk background with a 6px bar;
   - a heading "N need you · oldest first";
   - at most 4 cards, each with one action. The rest sit behind "Show N more".
   - When there are no problems, it becomes one calm line.
3. **Toolbar.** Status segments with counts (aria-pressed), branch chips like the Calendar's, and search. Rarer filters sit under "More filters". It is followed by a count line: "N shown · sorted: …".
4. **Content.**
   - PC and tablet: a table, where the whole row opens the item.
   - Phone: cards.
   - Detail opens either inline (the Calendar detail panel) or as its own page with section tabs. There are no stacks of nested `<details>` blocks.
5. **Secondary tools** become jump tiles at the bottom, not blocks always open under the list.

All three sizes use 44px targets, 8px controls, 12px panels, h2 at 1.125rem and tabular numbers. Colour is never the only signal: every state has a word, and has an icon where there is room. Light and dark are both supported.

## Pages and milestones

| Milestone | Page | Redesign |
|---|---|---|
| M1 | Classes `/admin/classes` | Head with **+ New class**. Attention band built from data already loaded: waiting review, no teacher, no pupils, no course. Status segments, branch chips, search, More filters (teacher, platform). Class table. Register, Staff accounts and Families become jump tiles. **New class** opens the setup wizard as its own view (`#class-setup`). |
| M1 | Class page `?class=` | Crumb, name, status, and a facts line with the branch chip. A review band (Confirm / Decline…) only when the class is waiting. Section tabs **Overview · People · Lessons · Meetings** replace the numbered jump buttons and the nested blocks. Overview is a grid of panels: details with Edit, course with Change, meetings, and Go to links. People: one **+ Add pupils** with a 3-way choice (existing / without login / new accounts). The roster shows a lessons-done meter instead of one column per lesson, so the table no longer grows sideways. **Manage** on each row holds reset password, invite parent, pause and remove. Lessons: bulk access, then one compact row per lesson. |
| M2 | Class register `?view=register` | The same list grammar with lifecycle segments. On PC the class record opens in a side panel (the Calendar detail pattern). On phone it opens as the next screen. |
| M2 | Courses | Attention band: courses without a pay rate, and courses with no teacher. A table with a rate column. The editors stay dialogs, using the new form layout. |
| M3 | Class log | Admin: a band for reports waiting review, oldest first. Then the monitor grid, and the review list with a detail panel (the approved row 4 sketch). Teacher: a band for reports to write or fix first, then the picker and forms. |
| M3 | Audit | One filter bar, and events grouped by day. Each row shows actor, action and target, and expands to the changes table. |
| M4 | Pay | A scope bar (period, branch, teacher), then a KPI row (payable, awaiting, excluded). The band covers undated meetings, unpriced meetings and unconfirmed rates. Steps run **Review → Rates → Lock → Download** as segments. |
| M4 | Imports | Steps **Upload → Map → Stage → Review**, a batch list, and the batch review panel. |
| M5 | Teacher view `/teach` | A Today-style home: a band for reports to write or fix, today's meetings, class cards and income at a glance. It reuses M1–M4 inside the teacher frame from 5f1d018f. |
| M6 | Families `#families` | Its own view, not a block under Classes. Search, a family list (parent and children), and the family record in a side panel on PC. Parent cards stay. |

## Frames in this sketch (M1)

- `a-classes-*`: the Classes list (PC, tablet, phone).
- `b-class-overview-*`: the class page, Overview tab, for a class waiting review (PC, tablet, phone).
- `c-class-people-*`: the class page, People tab (PC, phone).
