# R18 payroll export — reviewed local candidate

Branch: `gpt/payroll-export`, based on reviewed class-browser `2d66cb8`. Both features remain candidates awaiting Owner merge approval. No database, pay-rate, approval, lock or payout rule changed.

## What changed

Admin → Classes → Income & pay now has a labelled payroll-export section above the class-report filters. Choose Bangkok teaching dates within one canonical half-month, inspect the selected-period counts and payable total, then download CSV. Partial cutover ranges are allowed; the filename records the selected dates and every row retains its full canonical period and payday. Report filters below do not narrow the export.

The file includes duration, teaching date, meeting timestamps, report/session/teacher/class IDs, class code/branch, session kind, pay kind, course levels, attendance totals, language/TA flags, meeting status, approved eligibility, recorded amount, reasons and approval time. It uses approved reports' stored pay snapshots; current rates do not recompute them. Imported history is excluded. Missing/invalid required meeting or payment data blocks download, and empty periods explain why no file is available.

Synthetic example, 1–15 October:

| Approved report | Payable | Recorded THB | Included in payable total |
| --- | --- | --- | --- |
| Taught | true | 125.35 | 125.35 |
| Cancelled | false | 42 | 0 |
| Unpriced (`no-rate`) | false | 0 | 0 |

The preview is three reports, two not payable, one unpriced and **125.35 THB payable**. The cancelled 42 is preserved in its CSV row, never added to the payable total. Null nonpayable amounts remain blank. Pupil names, contact details, report notes and pupil comments are omitted. CSV retains the existing UTF-8 BOM, RFC4180 quoting and spreadsheet-formula protection.

Export does not lock a period or confirm payment. Save only in the Owner-approved payroll folder and send only through the approved channel; remove the file when the period closes. R18 handover acceptance and R19 September reconciliation remain separate Owner/payroll-person gates.

## Verification

- 53 affected unit checks passed: payroll export/pay display 20; report/r9 view regressions 33. The old button-label assertion failed, was reproduced and updated to the new date/export contract while retaining its other history assertions; all 33 then passed.
- Final typecheck and production build passed. Final JS `/assets/index-CWfpH5Ld.js`; CSS `/assets/index-Bh_tLKaI.css`; both are served by the actual candidate.
- 21 distinct read-mocked payroll browser checks passed on PC, tablet and phone. Nine affected date/download/geometry checks passed again after the reviewed 12px focus-spacing correction; those reruns are not counted as additional distinct cases.
- Final TH/EN capture passed 6/6, producing 24 unique viewport PNGs. All summary values are asserted above fixed navigation. Earlier 0749/0752 packs are superseded by 0755.
- Independent UI/UX Pro Max source and final visual reviews Approved. The source path from admin gating through period validation and snapshot CSV was reviewed, including mock boundaries and actual downloaded bytes.
- All four shared roles passed eight actual, unmocked sign-in/page checks on desktop and phone against the final built asset. Operations/learning writes were blocked; local Auth bookkeeping was real. Student home, parent child/calendar, teacher income without admin export, and admin pay/date controls were checked.
- All 24 screenshot hrefs return the exact PNG bytes and documented viewport dimensions. The account card has zero horizontal overflow at 375px and 1440px. Details/hashes are in the pack's `verification.json`.

No SQL/schema change or fresh SQL replay was performed for this task. Existing W4 isolated 2093/2093 evidence is retained, including its separately documented demo seed assumptions. Browser-mocked operations prove date/CSV/UI behavior, not live RLS isolation or real payroll acceptance. No operations fixtures were written, no shared learning state reset and no private file or credential read. Physical devices, hosted deployment, robot upload and concurrent capacity remain unverified.

## Live review and accounts

- Candidate: http://127.0.0.1:5178/login . It includes the reviewed class browser and new payroll export.
- Final deck: http://127.0.0.1:5181/2026-10-01_0755_payroll-export/index.html . Local artifacts: `review/2026-10-01_0755_payroll-export/` in the main checkout, ignored by Git.
- Exact-build account card: http://127.0.0.1:5181/2026-10-01_0755_payroll-export/accounts.html . Existing approved baseline stays at http://127.0.0.1:5175/login .

| Role | Login choice | Username/email | Password | Inspect |
| --- | --- | --- | --- | --- |
| Student | Student | demo.student.ready | LocalDemo!2026 | Home/map; retained POSN state, no lesson completion |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | LocalDemo!2026 | Linked child and calendar |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | LocalDemo!2026 | Reports; admin export is absent |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | LocalDemo!2026 | Income & pay: dates, counts, total, validation and CSV; Classes: branch browser |

These are public local synthetic accounts. The live retained reports may be empty; populated capture rows exist only in browser read mocks. Check deck 01 for dates, 02 for all three summary values, 03 for invalid dates/disabled download and 04 for explicitly labelled evidence from the actual downloaded file. The dashed verification box in 04 is review-only, not a shipped product toast. Hosted TEST URL/accounts are unavailable/unverified.

## Next gate

Owner approves the class-browser/payroll candidates and the separate `gpt/test-preflight` documentation branch. Preserve master's canonical TEAM_CHAT/PROGRESS during integration. Freeze one reviewed combined commit before the Owner-led TEST/R17 session; do not use an unreviewed branch tip. Launch-date choice, private class facts, terminal availability, physical staff devices and payroll handover/reconciliation are still required. No push, cloud deployment or production operation was performed. Claude/Relief should read these takeover commits on return at 22:00.
