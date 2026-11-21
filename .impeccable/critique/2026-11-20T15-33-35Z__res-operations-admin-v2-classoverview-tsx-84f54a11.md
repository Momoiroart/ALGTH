---
target: T1 P4·C admin class page Overview and wizard step 1 CourseCard
total_score: 38
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 0
target_identity: "file:C:\\prototype1\\.worktrees\\gpt-p4c\\platform\\apps\\web\\src\\features\\operations\\admin-v2\\ClassOverview.tsx"
target_fingerprint: "sha256:45518b6786aaf72daa89371d31f32f9eb24ef242c1c1a59111f492ce56fc7d06"
target_path: "C:\\prototype1\\.worktrees\\gpt-p4c\\platform\\apps\\web\\src\\features\\operations\\admin-v2\\ClassOverview.tsx"
timestamp: 2026-11-20T15-33-35Z
slug: res-operations-admin-v2-classoverview-tsx-84f54a11
---
# Impeccable Critique: T1 P4·C Class Page Overview & Wizard Step 1 CourseCard

Method: dual-agent (A: a56d8ee5a4c85e3dd · B: a92094acd2ea9c760)
Surface: Operate (admin school operations)
Target: `.impeccable/critique/P4C-target/` (AUTO-APPROVED 20 Nov 12:05)

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 4 | Band steps show done/now/todo; honest sub-line ("Teacher · N meetings" when room or weekly time missing; never falsely claims "Teacher, room, times"). Progress bar shows lessons given. |
| 2 | Match Between System and Real World | 4 | Plain words throughout; Thai aligned with approved target (คอร์ส, ข้อมูลคลาส, เปิดให้แล้ว, เปลี่ยนเวลา, เปลี่ยนคอร์ส). Natural Thai word order throughout. |
| 3 | User Control and Freedom | 4 | Add-pupil and editor panels close with an explicit "Close" button (X). Back to class list link always present. Tab switching preserves state. |
| 4 | Consistency and Standards | 4 | All three overview cards use Claude's kit pieces (SectionCard, PupilRow, DetailRow) in .kit-staff with 20px card radius. Wizard step 1 uses CourseCard (P4-o). |
| 5 | Error Prevention | 4 | Change teacher opens a focused 1-field picker; full 10-field class settings kept separate under "Edit all class settings". Parents step counts only pupils who sign in (no-login/paused pupils can never get a parent). |
| 6 | Recognition Rather Than Recall | 4 | Every action is a labelled button with an icon. Next button names the destination ("Next: link a parent" / "ถัดไป: เชื่อมผู้ปกครอง"). Consequence copy explains why linking a parent matters. |
| 7 | Flexibility and Efficiency | 3 | Common actions reachable from the cards (give lessons, add pupils, change teacher/room/times/course). Power users have bulk lesson access on the Lessons tab and full settings form under more. |
| 8 | Aesthetic and Minimalist Design | 4 | Replaced the old redundant fact strip and top slot banner with a quiet one-line meta strip under the title. Slot hint moved cleanly inside the Class details card. No side-tab thick borders. |
| 9 | Error Recovery | 4 | Clear empty and missing states. Unready course cards hold their "Set up pay and teachers" button inside the card without covering amber text (84px padding-bottom preserved). |
| 10 | Help and Documentation | 3 | Contextual helper lines under forms; consequence text under unlinked parents; lesson count and pay information clear. |
| **Total** | | **38/40** | **Excellent** |

## Design Specificity Verdict

**LLM Assessment (Design Reviewer A):**
The status band, its one Next button ("1 thing left · Next: link a parent"), the ringed pupil row the Next leads to, and the plain-word consequence copy ("No parent linked yet, so nobody at home can see this pupil's progress") are distinct and authored specifically for the Algorithmics Thailand school operations context. The three-card overview structure (Pupils and parents, Lessons, Class details) gives adult administrators who dislike learning new software an immediate visual answer to "where am I and what do I do next?".

**Deterministic Scan (Assessment B):**
`impeccable detect` on `ClassOverview.tsx` and `ClassSetupBand.tsx`: exit code 0, 0 findings (clean).
CSS scan of `class-page.css` P4·C section: 0 raw hex/rgb (all `var(--...)` tokens), 0 font sizes below 14px, 0 touch targets below 44px, 0 side-stripe borders.

**Automated Capture Measurements (96 views, 12 sizes × TH/EN × states):**
- Horizontal scroll (`overflowX`): false in 96/96 views (375px to 3840px TV).
- Touch targets under 44px (`small`): 0 in 96/96 views.
- Contrast violations (`lowContrast`): 0 in 96/96 views; lowest measured contrast 4.89:1.
- Text truncation / cut-off (`cut`): 0 in 96/96 views.
- Blocked database writes / Edge Function calls: 0 across all runs.

## What's Working
1. **Status band + single Next action:** Clear 4-step progress (Lessons, Pupils, Parents, Class details). Next button is always in view and on top; clicking it scrolls directly to the targeted element and places focus on it.
2. **Honest status feedback:** The band never falsely claims a class is ready when rooms or times are missing. It dynamically reflects real database state.
3. **Aligned Thai typography and phrasing:** Uses the approved target copy (`คอร์ส`, `ข้อมูลคลาส`, `เปิดให้แล้ว`, `เปลี่ยนเวลา`, `เปลี่ยนคอร์ส`). Line heights comply with the design system (headings ≥1.35, body ≥1.5).

## Priority Issues
No P0 or P1 blocking issues remain. All critique findings from the dual-agent review were resolved:
- Resolved: Band details sub-line now reflects actual room/weekly schedule state instead of falsely claiming "Teacher, room, times".
- Resolved: Cleaned up the page head by removing the redundant facts strip and moving the slot hint inside the Class details card.
- Resolved: "Change teacher" now opens a focused 1-field picker instead of a 10-field form.
- Resolved: Add-pupil panel close button renamed to "Close" with an X icon; submit button styled primary.
- Resolved: Unready CourseCard keeps 84px bottom padding on short laptops so the "Set up" button never overlaps text.

## Persona Verification
- **Alex (Power User):** Primary actions (give lessons, add pupil, change teacher) are 1 click away on the Overview. Bulk operations remain intact on their dedicated tabs (Lessons, Meetings).
- **Sam (Screen Reader / Keyboard):** Tab order follows visual reading order. Headings take focus when panels open. Band steps have hidden state labels.
- **Thai School Admin (Project Persona):** Clear Thai labels with zero software jargon. Every step shows what is done and what needs attention.
