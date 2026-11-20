# P4-j critique + UI/UX Pro Max checklist (Claude, 2026-11-19 21:47)

Piece: SelectField, TimeField, NumberField, MeetingList (+ formatKitTime, kitTimes) for GPT's P4 schedule.
Pictures opened: `capture/shots-p4j/sheet-1..5.png` (22 views), the two 390 error pictures, both mocks.

## Impeccable critique (mode: Operate; staff, people who hate new software)
Heuristic score 35/40.
- Visibility of status 4/4: the number box shows its range under it, the problem line under it on a bad count, + / −
  turn off at the ends; the plan line restates the count and start date.
- Match to the real world 4/4: Thai times "10:00 น.", Thai dates "ส. 22 พ.ย.", Buddhist year; English "Sat 22 Nov".
- Control and freedom 4/4: every value can be typed or stepped; a bad value never wipes the plan.
- Consistency 5/5: same box, radius, label/help/error stack and focus ring as P4-i; same card as P4-e SummaryPanel.
- Error prevention 4/5: digits only, maxLength from max, steppers clamp; typing past max is still possible (shown as a
  problem, not silently clamped, so a person sees why).
- Recognition over recall 4/4: start times are a list, never typed; day and length are lists.
- Flexibility 3/4: the device list is the phone's own wheel; no type-to-filter on desktop beyond the browser's own.
- Aesthetic / minimal 4/5: one table, six rows, "and 6 more". 375 EN in the kit column wraps Length under Day.
- Help 3/4: help lines are short and plain.
Detector (live, `detector-p4j-live.txt/.json`): the only P4-j hit is `nested-cards` on `section.kit-wz-meetings`
inside the kit page's demo frame. Kept: on the P4 screen it is the side summary card (same as SummaryPanel, P4-e),
not a card in a card; the kit page frame is only the showcase. No other P4-j selector is named.

## UI/UX Pro Max checklist (priority order)
1. Accessibility: PASS. Every control has a visible <label for>; help + problem joined by aria-describedby; the unit is
   read with the box; − / + have names ("One class fewer"); the table has th scope=col; focus ring 3 px solid
   (measured); contrast uses the kit input border token (P4-i), checked light and dark by eye.
2. Touch: PASS. 44 px boxes and 44 x 44 step buttons on every view (measured); 8 px+ gaps.
3. Performance: PASS. Native select, no library; kitTimes builds 65 options once per render.
4. Style: PASS. Tokens only; lucide Minus/Plus passed in by the caller (stroke from the caller, 1.75 staff).
5. Layout: PASS. No overflow at any of the 11 sizes (measured `outside: 0`); compact selects wrap rather than clip.
6. Type: PASS. 16 px reading text, 1.7 leading (EN table cells 1.6), Thai 1.7; no tight Thai letter spacing.
7. Motion: n/a (no motion in these pieces).
8. Forms: PASS. Visible labels, help under the box, problem right under it with an icon + words (not colour only),
   input-type-keyboard: inputMode numeric + pattern [0-9]* gives the phone number pad.
9. Navigation: n/a.
10. Data: PASS. Real table, column heads, tabular numbers in the box.

Craft tool output: not applicable (no audio, image, video or document asset in this job).
