# W9 crowded-day return

Scope: the four already-approved P3 observations recorded in `DAY-LANES.md`, after S2 and on the current operational foundation. No SQL, payroll, booking permission or course-player changes.

## Behaviour and acceptance

1. At timeline widths (768px and above), activating a compact meeting first opens an in-flow inspection panel. Its separately labelled Open meeting action opens the existing detail workflow. Close/Escape returns to the original card. Large cards and phone chronological cards retain direct opening. Hover/focus never widens a chip over a neighbouring target. Warnings, sharing, cancellation, clock and report badges stay visible before inspection.
2. A clipped overnight tail does not force autozoom across the entire day. Its true clipped times and overnight annotation remain. A minimum-size hit target reserves a separate visual row when needed; this is spacing, not an invented booking conflict. Actual intervals continue to determine conflicts and same-time counts. Ordinary short meetings keep the existing uniform autozoom.
3. An expanded round list and its pagination remain mounted during a background refresh. A loading indication remains available. Initial pending/error states still fail closed; refreshed results replace the rows when ready.

The fifth historical report-summary/snapshot observation is a separate runtime question. The current calendar stores a meeting ID and resolves the selected row from the current authorised operations snapshot; the report summary is a separate query. Source inspection cannot prove both requests settle together. Relief should reproduce with delayed/refetched operations data before a further fix is claimed.

## Validation boundary

### Relief 10 October 15:25 follow-up

The deleted-preview focus failure is reproduced in a React unit harness both with other meetings remaining and with an empty day. Removing the preview unmounts its focused Open meeting button; the existing effect only cleared the selection, leaving focus on body. The corrected effect focuses the named calendar region when focus has been lost. A counterexample with an external focused input stays on that input, so a background refresh does not interrupt someone using a filter. Restored data does not reopen the deleted selection. Existing Escape/Close behavior stays intact.

The legacy help text still described hover expansion and automatic widening, contradicting the approved in-flow preview. Thai/English help now describes activation and direct phone opening; the Thai preview heading names the meeting details. Local preview heading/paragraph margins replace inherited section spacing. Status, sharing, class-state, conflict and report text use 14px wrapping within the existing chip width; icons may wrap onto their own line. These CSS changes require Relief's visual check for dense rows, Thai text and light/dark contrast; source/unit checks do not prove readability in a browser.

Builder unit regressions cover compact inspection/opening, neighbour expansion, clipped-tail scale/visual separation with unchanged conflict flags, and round-list DOM/focus continuity. Typecheck/build and the full unit suite are required on the exact final head. These checks do not establish browser layout, touch, assistive-technology or database acceptance.

Relief: inspect 834px touch and 1440px keyboard/hover; 390px direct chronological opening; Thai/English and light/dark; compact conflict/cancelled/shared/report labels; one-minute overnight tail plus a meeting beginning directly after it; many adjacent/overlapping meetings; background round refetch with pagination focus; filter/date/scale changes and changed/deleted inspection rows. Use the standard deck and synthetic accounts only. Staff calendars are silent under S2. The operational components apply equally to HKICO, Python, POSN and Algorithmics classes.
