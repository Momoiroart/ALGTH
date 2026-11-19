# P4 + P4·B wizard: look changes for the Old | New switch (rule 16)

Old = master's admin-v2 class wizard (home-made cw-* pieces). New = gpt/t1-p4-finish-1119 @ bd6bdf54.

| # | Part | Old | New | Commit |
|---|---|---|---|---|
| 1 | Whole wizard | home-made cw-* rail, cards, buttons, summary | P4 kit pieces: StepRail, WizardFrame, WizardNav, ChoiceCard/Chip/Group, ModeCard, DateField, TextField, SummaryPanel, PayPreview, ClashWarning, Confirmation, OrbitalLoader, Skeleton | f058d210 |
| 2 | Length, meetings a day, break | drop-down selects | chips (90 minutes ticked as usual) | f058d210 |
| 3 | Phone footer | one row, Save icon only | two rows: Save with its words + status, then Back + Next | 3a13cefa |
| 4 | Very wide screens (2560, TV) | wizard stretched to ~1880 px | capped at 1480 px | 3a13cefa |
| 5 | Done page | buttons briefly disabled | Add pupils (big), Open the class, Set up another class, never disabled | 3a13cefa |
| 6 | Problems after Next | first problem words could sit under the footer | focus + words scrolled above the footer; group problems get the warning picture | f28e07c3 |
| 7 | Date boxes on narrow fields | date cut ("23 Nov 20") | Pick a date wraps under the box; whole date shows | 99d9415c, cf62d358 |
| 8 | Flexible slot Length column | "90 minutes (usual)" cut | wider column; own row on phones | 99d9415c |
| 9 | Thai day-off placeholder | "เลือกวันที่" (same as its button) | "ยังไม่ได้เลือกวันที่" | 99d9415c |
| 10 | A schedule that makes no meetings (e.g. 22:00, 2 a day) | silent until Next | reason in red, time box marked, "1 thing to fix" at once | 08302597 |
| 11 | Schedule step footer (laptops) | "All set for the next step." | "All set: 4 meetings from Mon 23 Nov" (phones keep the short words) | 08302597, bd6bdf54 |
| 12 | Start time, counts, flexible rows, The meetings | home-made boxes and a plain list | kit SelectField (chevron), NumberField with - / +, MeetingList table (Day / Starts / Length) | da6f2d5e, 46fb3cae |
| 13 | Footer problem count + Next with a problem | plain words; Next focused the first problem, which could stay under the footer on phones | the count is an underlined button that goes to the first problem; Next brings the box and its words above the footer on every size | 40bcc7e0 |
