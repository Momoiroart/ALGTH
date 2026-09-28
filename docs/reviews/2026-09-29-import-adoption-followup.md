# Import pre-adoption follow-up

Source base: `982e494`, after Claude's 29 September 04:34 source approval with
three required pre-install corrections and eight nonblocking findings.
Status: source correction and affected validation complete; peer/Owner adoption
gate pending. The shared import
schema remains uninstalled; no real history or shared fixtures are changed.

## Scope

- Retired batches receive a distinct terminal error on every mutation path.
  The browser must not restore their old mapping or offer Resume.
- SQL tests cover wrong-batch maintenance flags, reuse of the original upload
  key, retired begin/finish-stage calls and deduplication against the corrected
  generation. The unapplied migration moves from version `20260929010000`
  to `20260929060000`, after the installed `20260929050000` data update.
- Explicit TRUNCATE guards retain append-only batch metadata. The design
  documents that a trusted postgres operator can set the maintenance flag;
  it is not a security boundary against the database owner.
- Pause retains focus; locked fields do not receive impossible validation
  focus; one polite summary replaces simultaneous per-field alerts.
- CSV syntax, year ambiguity and purged-name labels use accurate EN/TH copy.
- A linear JSON scan avoids stack exhaustion on a very large source cell.

## Experiment ledger

1. Added API and byte-counter regressions before the correction: four fail,
   23 pass. Discarded/purged resume incorrectly returned `settings_pinned`,
   the retirement SQL error returned generic `conflict`, and a nine-million-
   character cell exhausted the regex stack. Non-retirement conflict and
   ordinary pinned-setting behavior are counterexamples retained in tests.
2. Replaced the repeating quoted-string regex with a linear scan that skips
   escaped string characters, counts structural separators and expands numeric
   exponent sizes. Added exact retirement error mapping and terminal receipt
   handling before staging. API/model/worker focused checks: 31/31 pass.
3. Added an actual 9 MB CSV worker-boundary regression. The first run exceeded
   the default five-second unit-test budget. With a dedicated 20-second limit
   for this large-fixture case, it passes in a 6.4-second run and returns
   `row_too_large`. Ordinary unit and application timeouts are unchanged.

4. Final scoped API/model/worker/parser suite: **81/81 pass**. The large-fixture
   test is included in that combined run, not reported only as a separate pass.
5. Final isolated SQL suite: **190/190 pass**, with `ROLLBACK_CONFIRMED|0`;
   both real concurrent retirement/retry checks pass. Tests catch both deliberate
   in-memory guard weakenings (wrong-batch maintenance flag and retired-key
   lookup). The initial ID-only retry assertion depended on row order; the final
   regression additionally requires an unambiguous active match using PostgreSQL's
   `plpgsql.extra_errors=too_many_rows` diagnostic. Working source was never
   weakened. The clone schema was restored and no fixture batches/connections
   remain; nine synthetic race audit entries remain only in that scratch clone.
   See [lifecycle evidence](2026-09-29-import-lifecycle-design.md).

6. Frozen UI typecheck and production build pass. Six focused desktop cases
   passed before the final freeze; the final concurrent-retirement focus change
   passed its EN/TH desktop recheck. A proposed blank-field fixture was removed
   because the existing normalizer requires all 36 mappings; its rejection was
   expected parser behavior, not a product defect.

7. Browser matrix: first run **92 passed, 4 deliberate layout skips, 9 failed**.
   All nine failures were an outdated expectation that role denial redirects.
   `RoleGate.tsx:16` intentionally renders its denial screen at the requested
   URL. The corrected test asserts that heading, no import workspace and zero
   import RPCs. Its focused rerun passes **9/9**. Combined unique coverage is
   **101 applicable cases passed + 4 expected skips**, across desktop/tablet/
   phone with English/Thai import workflows. This is not a single all-green
   full-run transcript. Only the test assertion changed after the build.
8. Parent inspected fresh tablet Pause, Thai phone retirement and Thai phone
   pupil-field-error captures: readable guidance, visible invalid-field focus
   and no changed-content horizontal clipping. Both live/deck URLs return200.

The browser window was released to Claude after the role rerun. Earlier
staging results remain historical. Axe did not complete in the previous gate;
direct changed-control checks are not a full accessibility scan. Logs preserve
failed and corrected attempts in the linked review deck.

## Review access

Live: http://127.0.0.1:5178/login, admin route `/admin/imports`. The shared
backend reports imports unavailable until reviewed adoption. Review deck:
http://127.0.0.1:5181/2026-09-29_import-corrections/index.html.
Inspect Pause focus, one validation summary, wrong-file recovery, retired
batch guidance, localized purged names and accurate parser messages.

All accounts are synthetic and local; every password is `LocalDemo!2026`.

| Role | Login choice | Username or email |
| --- | --- | --- |
| Student | Student | `demo.student.ready` |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` |

Import browser requests are intercepted. SQL checks use a disposable clone.
Physical devices, cloud, real history and installed browser-to-database import
remain unverified by this source correction.

## Next gate

After Claude reviews this follow-up and the Owner approves local adoption:
back up the local database and migration ledger, apply the reviewed 60000
migration incrementally in an agreed writer window, then verify a synthetic
browser-to-database upload, resume and row review. Check that operational and
pay records remain unchanged. This gate does not authorize a real-history
upload, cloud deployment, automatic retention or historical materialization.
