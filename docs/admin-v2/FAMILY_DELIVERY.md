# Family records: bounded delivery

The first slice extends the opted-in parent account view with a read-only,
parent-centred record. A linked parent is not an inferred household. Current
membership and past membership must remain distinct, and an unverified link must
never appear verified. Existing password-card actions remain available.

## Database and release boundary

The Owner's 20 October 05:11 clarification allows Relief's local synthetic
database testing. Hosted/preview database changes and new schema, RPCs or indexes
wait for explicit approval after the Owner accepts the complete experience.
This slice uses existing contracts only. No deployment or master merge is implied.

## Next payment slice

Reuse the reviewed SlipRow extraction (`claude/slip-row-extract`, `aeb6d224`)
after its authorized integration; do not maintain a second copy of its actions.
The existing `list_payment_slips` RPC accepts exactly one session or class scope.
The browser API currently exposes session scope only. A class-scoped adapter can
reuse that contract without a migration, but a period-wide queue cannot.

Load a selected class on demand, not all of a family's classes automatically.
Identify the displayed scope and filter by the selected parent's linked pupil
when presenting a pupil-specific section. Keep payment and QR feature gates,
account-scoped query keys, explicit error/retry, and existing per-slip decisions.
Do not add contact reveal, rejection text, inferred amounts, automatic rejection,
bulk acceptance or a claim that QR verification establishes payment correctness.
Invalidate affected session/class views after any existing review action.

Global family search, cross-class period queues and unified person history stay
in the query proposal. Do not substitute unbounded client scans for those gates.

## Relief inspection request

Inspect Thai/English at 1440, 834 and 390 pixels using the existing numbered deck.
Check opt-in only; original parent-card behavior; keyboard opening/closing and
focus return; parent changes during loading; sign-out/account switching; empty,
error and retry; verified/unverified child links; current versus former classes;
and no contact/password leakage in the read-only record.

Candidate URL: not served by the builder. The existing local
`http://127.0.0.1:5177` is a prior Relief gate, not this candidate. Hosted
`https://algth-preview.netlify.app/login` remains unchanged. Relief must identify
the actual candidate URL and build in the delivered pack.

Local synthetic accounts (password for each: `LocalDemo!2026`):

| Role | Login choice | Account | Inspect |
| --- | --- | --- | --- |
| Admin | Parent or teacher | demo.admin.a@example.test | Opt-in family record and existing account actions |
| Teacher | Parent or teacher | demo.teacher.a@example.test | Family admin entry unavailable |
| Parent | Parent or teacher | demo.parent.a@example.test | No admin record access; original family view |
| Student | Sign in now | demo.student.ready | No admin record access; original learning view |

All browser role flows for this candidate remain unverified until Relief's gate.
