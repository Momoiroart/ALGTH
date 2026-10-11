# Operations baseline return — 11 October 2026

Builder: GPT. Branch: `gpt/baseline-ops-11oct`, from master `7bba8edf`
(application baseline `ff3ab4d6`). Relief's 11:02 comparison reproduced
13 GPT-owned PC failures both with and without the boat journey. Claude owns
the separate POSN failures. This return does not include either lane.

## Findings and changes

| Evidence | Source trace and correction | Preserved check |
| --- | --- | --- |
| `calendar-cancel`, EN/TH: invalid reason border was `rgb(140,133,118)` rather than the danger color | `lantern.css`'s neutral input border has higher specificity than `calendar.css`'s invalid-field border. Neutral borders now exclude `aria-invalid=true`; the shared radius still applies. This is the only runtime change. | Existing browser assertions still require the red 2px border, visible keyboard ring, field description and error message. |
| `calendar-errors`, `calendar-navigation`, paused-teacher and cutover checks wait for the removed “Change this session” disclosure | `SessionChangeWorkspace` now shows `SessionEdit` directly, followed by a server preview and an explicit save. Tests use those controls. | Conflict remains inside the modal; the save button is absent for a conflicting preview; both stored sessions stay unchanged. Metadata failure disables checking and preserves the draft. Paused teacher marker and changed-start cutover minimum remain checked. |
| `dense-calendar`, EN/TH expects a summary-only Month | The approved Month board shows at most three blocks per day and a View all action. Tests exercise View all 70 and then the complete Day agenda. | All 70 identities, branch totals/filtering, full-ID search, modal focus return, narrow layout/axe, limited calendar reads and atomic shared-room refusal remain checked. |
| Teacher move keeps the dialog open with “within 7 days” | `fixtureId` reuses a session ID, while `move_my_session` intentionally consults append-only audit history for its original planned time. Old runs survive session cleanup. This fixture now gives the session a fresh UUID. | The teacher changes only the start; the saved target time, unchanged 60-minute duration and exact-ID cleanup remain checked. No audit deletion or backend rule change. |
| Print tests resolve two `.ops-tabs`; selected-class path hides the teacher accounts area | Check that zero navigation strips are visible in print. Create the teacher card in the class list, then open the synthetic class through its browser action; verify the retained card is still mounted. | Selected teacher card/password prints alone, afterprint clears the mark, pupil passwords print and retained teacher cards do not. Fixture account cleanup remains unchanged. |
| Me theme selector resolves both colors and device preferences | Scope to the accessible “Your colors” region. | Explorer ordering, arbitrary color save/reload, persisted accent and accessibility checks remain. |
| Recovery report note never appears | The mock answers only `select=*`, but `useOps` deliberately reads sessions by named columns to exclude private cancellation reasons. Answer the existing selected reads for the synthetic fixture tables. | Recovery must focus the selected note, show the refresh error and issue no writes. No application focus change. |

## Builder validation

- Full unit run: 220 files, 5,443 passed and one existing skipped test.
- Luau runtime: 37 passed. Robotics runtime: 35 passed.
- Typecheck and production build passed. Diff whitespace check passed.
- First build refused the fresh worktree's missing local environment. Reusing
  the existing local demo configuration resolved it; no credential was changed.
- Source/cascade tracing was cross-checked against Relief's saved browser error
  contexts. No browser, axe, database, pgTAP or deck run was performed by GPT.

## Relief gate still required

Rerun `calendar-cancel`, `calendar-errors`, `calendar-navigation`,
`dense-calendar`, `ops-first-w4`, `recovery-focus`, and the Me theme case in
`foundation`. Start with the failed PC cases, then affected EN/TH tablet/phone
flows using the accepted review harness. The unchanged conflict, privacy and
print assertions are acceptance criteria, not claimed passing browser results.

The P1 skip-link timing correction is a separate commit, `5bbd8b98`, on
`gpt/boat-journey-v3`; do not replace its sign-in helpers when composing these
test changes. The Owner still controls merges.

## Return after Relief's 11:48 browser review

Relief ran the seven affected specs on `87db6f99`: 52 passed, five failed,
two skipped. The initial cancellation, conflict-preview, outage, teacher-move
and single-card print failures passed. The remaining evidence is in
`.worktrees/relief-baseops/platform/test-results` (read only).

| Reproduced failure | Trace and correction |
| --- | --- |
| EN/TH dense calendar: 4.16:1 muted text on Samyan's tint | `.dense-day-identity` overrides the block ink with `--color-muted`. It now inherits the contrast-tested block ink on all branch tints, hover and cancelled blocks. The existing all-branch light/dark contrast unit check covers the corrected pairing. Axe remains unchanged. |
| Me colors: two status elements | `HeadingFontPreferences` is nested inside the colors region and has its own live status. Check the colors form's status, preserving the save/reload checks. |
| Pupil cards hidden in print | Class setup now wraps the cards in `.ops-class-manage`, which the old direct-child print rule hides. The Print cards action marks its pupil card section for the print lifetime; CSS restores that section's ancestors and hides every unrelated subtree. Existing teacher-card print behavior is unchanged. |
| Recovery note missing, account unavailable | The saved failure snapshot shows the account-unavailable screen. The widened mock also answered AuthProvider's single-row profiles and user_roles reads with empty arrays. Restrict it to ordered, limited operations reads; auth identity reads continue to the local synthetic backend. Named session columns remain supported. |

P3 follow-ups: the pupil print test explicitly reveals the retained accounts
area before printing and requires its teacher password to be visible on screen,
hidden in print, and visible again after printing. This makes the privacy check
independent of the normal hidden class-list area. It also checks the pupil mark
clears on `afterprint`. The cutover test locates Starts by its exact accessible
label. Invalid controls now have a low-specificity red 2px fallback, with a dark
pair; feature-specific validation borders still take precedence.

No browser or database run by GPT. Relief must rerun dense-calendar EN/TH,
foundation Me, pupil-card print and recovery-focus, plus cancellation and
single-card print checks affected by the CSS. Builder results and exact live
head are recorded in the master coordination handoff after validation.

Final builder checks: 220 unit files passed (5,443 passed, one existing skip),
Luau 37 passed, Robotics 35 passed, typecheck passed and build passed. The first
unit run rejected the new generic validation selector in the existing recovery
CSS guard; typed input/select/textarea selectors resolved that without changing
the guard. The sandbox also refused Vite's child process before tests began;
the authorized builder run outside that restriction completed successfully.
