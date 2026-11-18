# Restricted test "not open yet" copy (Owner 18 Nov 10:06, Relief 82501/82526/82550)

Method: ⚠️ DEGRADED: single-context. Copy-only change, live capture held (app servers stopped under the memory hold), so there is no browser Assessment B overlay. The detector ran on the source.

Target: `platform/apps/web/src/features/student/players/RestrictedTestPlayer.tsx`, the `<p role="alert">{t.restrictedUnavailable}</p>` branch.
Layout: unchanged (same element, same role, same place). Only the i18n strings changed.

## Copy sheet

| Key | Old | New |
|---|---|---|
| EN restrictedUnavailable | This test could not be opened. Return to your class lessons and try again. Your saved choices are kept. | This test is not open yet. Go back to your class lessons for now. Your saved choices are kept. |
| TH restrictedUnavailable | ยังเปิดแบบทดสอบนี้ไม่ได้ กลับไปหน้าบทเรียนของห้องแล้วลองอีกครั้ง ตัวเลือกที่บันทึกไว้ยังอยู่ | แบบทดสอบนี้ยังไม่เปิดนะ กลับไปทำบทเรียนของห้องก่อน ตัวเลือกที่บันทึกไว้ยังอยู่ครบ |

Why each part is there:
- **Where you are:** "This test is not open yet" / "แบบทดสอบนี้ยังไม่เปิดนะ". This is a calm state. It does not say something broke and does not blame the child.
- **What to do next:** "Go back to your class lessons for now" / "กลับไปทำบทเรียนของห้องก่อน". It gives one action. "Try again" was removed: retrying cannot open a test that is not set up, so it would loop the child.
- **Reassurance:** saved choices are kept. This line is the same as before.
- **No detail:** the same line shows for every failure (function missing, network, 401, 403, 5xx, storage miss, bad payload). The server code and body never reach the screen; tests assert this.
- **Thai:** it reads like a teacher speaking. "นะ" softens it and "ก่อน" means "for now". There are no word-for-word calques. Sarabun line height is unchanged, from the existing paragraph style.

## Detector (Impeccable 4.9.0 `detect --json` on RestrictedTestPlayer.tsx)
`[]` exit 0: no findings.

## UI/UX Pro Max checklist (ux domain, "error message recovery empty state calm")
- Error messages announced (High): PASS. `role="alert"` is kept.
- Error recovery, clear next step (Medium): PASS on copy. The next step is "go back to your class lessons". No new button was added; the page's existing back route is the action. A button would be a layout change, outside this bounded task.
- Empty state, helpful message + action (Medium): PASS (not open yet + where to go).
- No hard-coded strings: PASS. Both strings are in student.en.ts / student.th.ts, and the StudentCopy type keeps key parity (tsc exit 0).
- Contrast / size / line height: unchanged element and CSS. Not re-measured live (server hold).

## Self-score sheet (rule 11/25)
| View | Mock picture | Live picture | What is wrong | Score |
|---|---|---|---|---|
| Restricted test, unavailable, EN + TH, 1920/1440/1366/768/375 | none (fallback state, no mock) | not captured (app servers held) | not checked live; copy-only change in an unchanged element | not scored live |

Live pictures are owed when the hold lifts. Ask Relief to capture the alert state in TH + EN at the rule 11 sizes.
