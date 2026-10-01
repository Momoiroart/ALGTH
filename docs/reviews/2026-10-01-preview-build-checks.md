# Preview build checks — builder validation, 1 October 2026

## Summary

The synthetic preview web build succeeded, but `bundleProblems` rejected it with
`["local address", "secret key"]`. The matches were three dependency URL defaults and
Supabase's bare key-prefix classifier. The fix in `gpt/boss-preview`,
[`cloud-build.mjs`](../../platform/scripts/cloud-build.mjs), masks only the URL token in
three exact pinned constructs and requires a nonempty secret-key suffix. This is GPT's
builder record, not an independent review or a hosted deployment result. Relief must
review the deployment-guard change before the release gate passes.

## Reproduction and root cause

Root built `@algorithmics/web` with explicit synthetic process values:

```text
VITE_SUPABASE_URL=https://prevprevprevprevprev.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_syntheticpreviewkey
```

The helper reproduced the failure by reading that build's `apps/web/dist` text files,
adding `headersFor` for the synthetic URL, and calling the pure `bundleProblems`
function. No cloud-build `main`, `.env`, cloud, DB or browser operation was used.
The build contained 52 files; the scanner selected 38 text files. A debugger was not
attached; exact bundle contexts were traced to the installed dependency sources.

| Match | Actual source mechanism |
| --- | --- |
| `http://localhost:9999` in `assets/dist-DvjAMUvs.js` | `@supabase/auth-js` 2.117.2, `src/lib/constants.ts:24`, defines `GOTRUE_URL`. `GoTrueClient.ts:418` spreads supplied options over defaults. `@supabase/supabase-js` 2.117.2, `src/SupabaseClient.ts:328,654`, derives the Auth URL from the supplied project URL and passes `url: this.authUrl.href`. |
| Two `http://localhost` literals in `assets/index-FccqJQPr.js` | `react-router` 8.4.0, `dist/production/lib/router/history.js:369`, replaces the parsing base with `window.location`; `navigation.js:12` supplies a base for route URL resolution. The traced constructs do not send requests. |
| `startsWith("sb_secret_")` in the SDK chunk | `@supabase/supabase-js/src/lib/fetch.ts:31` recognizes key types. The bare prefix contains no credential, but the original detector rejected any occurrence. |

All four matching contexts were accounted for. The existing unit snippets covered
forbidden values but omitted these emitted dependency constructs; the actual synthetic
bundle scan exposed that coverage gap. No assertion about a prior hosted deployment is
made.

## Fix

`localAddressScanText` recognizes the three exact emitted constructs, including their
surrounding code. It substitutes only each URL token for scanning. Each construct may
occur once across the complete bundle: duplicate or changed constructs remain visible
and fail the loopback check. Every other byte is still scanned; there is no file or host
allowlist. The secret detector now requires at least one `[A-Za-z0-9_-]` character after
`sb_secret_`. Service-role JWT, other-project, missing-project and loopback checks remain.

The exact emitted shapes deliberately pin this dependency/minifier output. If a future
update changes these constructs while retaining loopback literals, the build fails
closed and needs fresh source tracing and Relief review. Do not broaden the exceptions
merely to make a new build pass.

## Differential ledger

| Experiment | Observed result | Conclusion |
| --- | --- | --- |
| Original scan of actual synthetic build | `local address`, `secret key` | Deterministic reproduction. |
| In memory, remove only the bare-prefix classifier marker | `local address` | Prefix match independently explains the secret failure. |
| In memory, remove only the three exact URL-default tokens | `secret key` | Those constructs independently explain the loopback failure. |
| Apply both in-memory changes | No problems | No additional offending token remained. |
| Inject concrete fetch, WebSocket or SDK loopback endpoints | `local address` | Concrete endpoints remain rejected. |
| Inject `sb_secret_syntheticActualCredential` | `secret key` | A nonempty secret value remains rejected. |
| Final scanner on all 52 build files / 38 selected text files plus generated headers | No problems | Original workload passes with both configured synthetic TEST/PROD refs included in the scan. |

## Validation and limits

At 23:05 Bangkok, `pnpm exec vitest run scripts/cloud-build.test.mjs` passed **13/13**
tests in one file. Tests read the actual SDK classifier source and cover concrete
one-character and longer key suffixes; changed vendor versions/storage markers;
removed router reassignment; request-producing mutations; duplicate constructs within
and across chunks; and injected request endpoints. Existing target/configuration,
source-parity and error-redaction cases also pass. `git diff --check` passed, with only
Git's normal LF-to-CRLF notice.

The helper reran the actual synthetic bundle scan after the fix. Appended fetch,
WebSocket, SDK endpoint and concrete-key probes still failed with their expected problem
names. No generated bundle bytes were edited. This proves the bounded static check for
this synthetic build; it is not complete JavaScript data-flow analysis, network proof,
hosted role verification or evidence of an approved release SHA. Relief owns those
applicable review and hosted gates. No additional tests were run to write this record.

Existing local inspection URL: <http://127.0.0.1:5175/login>. These are public local
synthetic accounts, not hosted credentials; no fresh sign-ins were performed here.

| Role | Login choice | Identifier | Password | Inspect |
| --- | --- | --- | --- | --- |
| Student | Student | `demo.student.ready` | `LocalDemo!2026` | Home and course map |
| Parent | Parent, teacher or admin | `demo.parent.a@example.test` | `LocalDemo!2026` | Linked child and calendar |
| Teacher | Parent, teacher or admin | `demo.teacher.a@example.test` | `LocalDemo!2026` | Classes and reports |
| Admin | Parent, teacher or admin | `demo.admin.a@example.test` | `LocalDemo!2026` | Classes and pay; known payroll findings remain separate |

Hosted URL/accounts and hosted flows remain unavailable or unverified in this builder
record. The immediate follow-up is Relief's exact-head review, including this guard
adjustment; root records the final commit in the canonical handoff.

## Reservation-format correction — 2 October, Relief 00:04

Relief reproduced a preview target equal to PROD being accepted when the supplied
PROD assignment used spaces, mixed case, an export prefix, a slash or an inline
comment. No hosted deployment or real configuration was needed to reproduce it.
The fix stays on `gpt/boss-preview`; the final source SHA is recorded in TEAM_CHAT.

The fail path is `buildProject` → reserved URL extraction → separation comparison
and `bundleProblems`' other-project list. Canonical target selection succeeded,
but the anchored, case-sensitive reservation expression either skipped the line or
rejected its decorated value with `HOSTED.test`, silently leaving `others` empty.
Target selection, a missing companion publishable key and downstream bundle
scanning were alternative explanations. The synthetic canonical-vs-spacing/slash
probe ruled them out: all three selected the same preview, no companion PROD key
was present, the canonical line refused, and both variants had zero reservations
and zero contamination findings. Source tracing was sufficient; no debugger was
attached and no application instrumentation was added.

Reservation parsing now removes an optional export prefix, recognizes TEST/PROD
URL assignments regardless of case and spacing, and reserves every hosted reference
from their lower-cased values, including comments and duplicate assignments. A
recognized URL line without a reference raises a fixed diagnostic, never its value.
The selected target still requires canonical syntax and a valid publishable key;
TEST/production build selection and the pinned bundle exceptions are unchanged.

| Experiment | Result | What it establishes |
| --- | --- | --- |
| Add supplied-text regressions, unchanged builder | 10 failed / 14 passed | Formatting bypass and invalid-reservation acceptance reproduced |
| Canonical vs spaces/slash with the same synthetic selected target | Canonical refused; variants reserved 0, scan found 0 | Reservation extraction is the gap; key completeness and target selection are not the cause |
| Correct reservation parsing, rerun the complete affected test file | 24/24 passed | Original refusals plus formatting, all-reference scanning and fixed-error cases pass |

The earlier tests only used canonical reserved assignments, so they missed the
formatting used in the Owner's reported configuration. New tests cover each shape
for both TEST and PROD, including incomplete key pairs, same-target refusal and
other-reference contamination in a distinct preview. Commented-out assignments and
unrelated names remain ignored; missing preview configuration still cannot fall back.

Validation was the pure supplied-text unit path only: no `.env`, `main()`, cloud,
database, browser or new hosted build ran. The earlier app typecheck/build evidence
is unchanged and is not claimed as a rerun. Relief owns the independent fix review,
final combined artifact check and hosted acceptance. Lower-priority builder issues
from Relief00:04 remain explicitly deferred; this correction does not claim to fix
retry artifacts, test/production reservation of PREVIEW, or add an end-to-end main test.
