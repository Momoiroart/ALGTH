# Class review corrections — 29 September 2026

Candidate: `gpt/class-review-actions`, follow-up to `cf83444`. This closes Claude's00:45 review of the decline workflow. The approved SQL and Edge implementation are unchanged. No master merge, push, reset or cloud write.

## Summary

Cancelled reports displayed “Needs changes” although they could never be resubmitted. A calendar link led to a queue that could not show an approved report, and decline/cancel errors did not consistently show beside the field or retain keyboard focus. The correction derives a neutral history state, links to the selected class's reports, and makes the destructive actions and their recovery explicit in English and Thai.

## Root cause and fix

| Review item | Cause and correction |
| --- | --- |
|1: cancelled report status|The UI used the stored rejected status without considering the cancelled session. `reportDisplayStatus` derives `cancelled-history` only for that combination; Pay and My logs share its neutral badge, filter and history guidance. Approved pay still uses its stored fields.|
|2: blocked calendar report link|The admin submitted queue cannot display approved logs. Calendar now opens `/admin/pay?class=…`, and Pay reads and preserves that filter in the URL. Inline links have visible underline/color/focus styling.|
|3: ambiguous class review copy|The report queue now says “Confirm or decline class”, matching the destination actions, rather than another generic “Review”.|
|4: invisible validation styling|The error class had no CSS in the dialog. Scoped light/dark danger tokens now style the text and invalid field border. Claude's shared theme files are unchanged.|
|5: lost focus after failure|Disabling the focused submit button moved focus away. A frame queued directly from the async handler could still run while the ancestor fieldset was disabled. A post-commit effect restores reason focus after the failed attempt and busy state change. Exact22023 failures mark the field invalid; generic server messages remain private.|
|6: browser-language cancellation errors|Native required/customValidity bubbles bypassed app localization. The cancel form uses noValidate, inline EN/TH errors, aria-invalid and aria-describedby.|
|7: ambiguous destructive actions|Decline and cancellation use a contrasting danger style. Calendar asks for a second tap before the write; editing the reason clears that confirmation.|
|8: closed class looked actionable|Declined class history and declined/archived badges now use neutral surfaces instead of the pending-review call-to-action fill.|
|9: locked-period recovery|Both locales explain that nothing changed and direct the admin to Income and class reports. Thai uses the consistent closed teaching-pay-period terminology.|
|10: fixture collisions|Actual decline tests now derive IDs/email from runner port plus project slot, refuse existing identities and clean only after successful fixture creation. They require `CLASS_DECLINE_DB_WINDOW=1`.|

## Reproduction and validation

The maintained browser tests reproduce cancelled-history labels, actual Calendar→Pay navigation, empty/whitespace reason validation, server22023, repeated refusal focus and double-submit prevention. Instrumenting the failing focus path reproduced three failures and showed the reason textarea still disabled when focus was attempted. The post-commit correction passes six repeated EN/TH desktop cases; twelve affected decline/calendar checks then pass at390,834 and1440. This is browser emulation, not physical-device testing.

The broader126-case intercepted run had122 passes and four failures while the final two fixes were being made: one decline focus failure and three copies of a corrupted Thai test selector. The final twelve-case rerun covers those four failures and the other affected locale/viewport combinations. Results are segmented; this is not described as a clean126-case run on one unchanged revision.

Actual local Supabase decline flows pass3/3, the requested concurrency regression passes12/12, and the requested rollback-only SQL suite passes59/59. All protected approved meeting/log fields remain identical. Final verification finds zero invitation/decline fixtures or named race workers; class/access fingerprint remains `7f41b88f667e15806f4a6e8b70350eec`. The GPT shared writer window is closed.

Final units:187 pass and one expected Windows skip; Luau27 and Robotics35 pass. Typecheck and production build pass. Existing large course bundle warnings remain outside this correction. Earlier full985-assertion DB and wide-layout results belong to the preceding checkpoint and were not unnecessarily rerun for this UI-only follow-up.

## Why earlier checks missed this

The earlier checks proved that resubmission was absent, but did not assert that the badge and recorded-pay wording agreed with that restriction. Link tests checked the target string without following it to an approved report. Focus was tested after successful writes, without repeated backend refusals under both disabled fieldsets. The new tests exercise those boundaries.

## Inspect the result

[Live candidate](http://127.0.0.1:5175/login) · [Correction review deck](http://127.0.0.1:5181/2026-09-29_class-review-corrections/index.html)

Admin: Classes → a pending class → Decline. Check the reason error, distinct danger action, Keep action and retry focus. Calendar → blocked approved meeting → Class reports should open its selected class in Income and class reports. Teacher: cancelled reports should read as retained history and offer no resubmission. The disposable classes in the actual screenshots were removed; the Owner's class was not declined.

All accounts are local synthetic accounts. Each password: `LocalDemo!2026`.

| Role | Login choice | Username/email |
| --- | --- | --- |
| Student | Student | `demo.student.ready` |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` |

Student and parent flows are unchanged by this correction. Actual iPad/iPhone/Android, hosted deployment, load and pilot use are unverified. Claude's short source re-review and the Owner's merge decision remain separate from these test results.
