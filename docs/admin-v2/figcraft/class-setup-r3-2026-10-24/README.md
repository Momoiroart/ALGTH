# Rework row 5 · guided class setup · FigCraft r3

Third and last sketch round before the build. It answers Relief's r2 must-fix list (TEAM_CHAT 20 Oct 14:34, items 1–8) over redraw 5ffc8434.
All classes, teachers, pupils, families and requests are invented. No browser, network, database or school records.

- Source: `generate.py` (frames) and `verify.py` (bounds check, copied from row 4).
- Rebuild: `python generate.py --out D:/prototype1/review/2026-10-24_class-setup-r3-figcraft`, then `PYTHONIOENCODING=utf-8 python verify.py <same dir>`.
- Output: 28 frames (14 screens × EN/TH) with native `.figcraft`, `.png`, `.commands.json` and `native-manifest.json` (sha256 per PNG). verify.py finds 0 problems.

## Frames

| # | Frame | Viewports | Must-fix items |
|---|---|---|---|
| s1 | Course, branch, teacher | PC, phone | 3 (teacher free/busy on the card), 8 (Duplicate / From Inbox / Blank at the top) |
| s2 | Room and dates | PC, tablet, phone | 1 (fix names EK3, free on 7 Nov), 2 (state per date chip, opens that date; not checked never reads free), 3 (teacher band on the grid), 4 (day chips, start date, ± weeks, time from the grid, 4 weeks = 4 dates) |
| s3 | Pupils | PC, phone | 5 (grid with empty next row, paste result with row count and the bad row, remove icon, Add existing / From Inbox, consent per family unticked, family match with "Not this family · create new") |
| s4 | Requests → class prefill | tablet | 7 (what R-001 and R-002 fill in, both linked after Create) |
| s5 | Review | PC, phone | 6 (Edit per section, the list of stages Create runs) |
| s6 | Create running | tablet, phone | 6 (per-stage progress) |
| s7 | Created | PC, phone | 8 (done stepper state, all steps ticked) |

Item 8 copy: no developer words (no RPC, payload, row id), Thai values translated (ครูตัวอย่าง A, เอกมัย, วันที่ไทย พ.ศ.).

## Synthetic plan in the frames

Python Start · Ekkamai · Teacher A, Saturdays 08:30–10:30, 24 Oct – 14 Nov (4 weeks, 4 dates). 7 Nov: EK2 is taken 08:00–10:00 by Visual Coding C, EK3 is free, so the fix is "Use EK3 on 7 Nov". 14 Nov is still checking, so Next stays off. Teacher A is busy 10:45–12:15. Five pupils in three families; row 5 has a bad username; Family C matches an existing family.

## Recommendation (what I build unless the Owner picks otherwise)

One page at `/admin/classes/new` with the 4-step stepper, state kept in the URL step and in memory; Back never loses input. Next on step 2 waits until every date is checked and clear. Step 3 lets the admin go on with open problems; Review lists them and Create stays off until they are fixed.

## Existing contracts the build uses

| Stage | Existing call |
|---|---|
| Class + pupil accounts | edge action `setup-class` (`setup-class.mjs`): class id, name, teacher, code, branch, platform, start/end; up to 25 pupils; one `parent_consent_confirmed` flag; retry-safe by `request_id` |
| Course link | `class_courses` insert (audited by `audit_class_course`) |
| Clash check, then booking | `prepare_session_batch`, then `book_session_batch` |
| Request link | `link_parent_registration`, one call per request |
| Calendar reads for the grid and teacher band | `get_calendar_sessions` |

The stages run in that order from the browser. A stage that fails leaves the earlier ones saved; Retry starts at the failed stage.

## Differences and proposals (not in the contracts today)

1. **Consent per family.** The contract has one consent flag for the whole setup. The build asks for a tick per family and sends `true` only when all are ticked. Recording who ticked which family (s3 "Ticked by Admin A · 08:31") needs a new field: proposal.
2. **"Not this family · create new".** `setup-class` links a parent by email, so the same email cannot become a second family. The build shows the match and "Use this family" only; the "create new" path is a proposal.
3. **Teacher free/busy** is read from loaded calendar meetings in the browser. shortcut: covers only meetings the admin can read; a server free/busy check is the upgrade.
4. **Resume from Inbox** after leaving a running Create: stage 1 already resumes by `request_id`; the later stages have no server record. The build shows a "finish setup" banner on the class instead. A setup record across stages is a proposal.
5. **Class code** is stored lower case (`py-ek-sat-02`); the frames show it upper case. The build shows what is stored.
6. **Duplicate last setup** prefills from the chosen class (course, branch, teacher, day, time, room); it never copies pupils.
7. The paste limit stays at 25 rows, the contract limit.
