# Learner heading font

Owner decision: TEAM_CHAT 2026-10-10 14:53, acknowledged by GPT 14:54.
Nunito 800 remains the default; learners can select Mitr 600 in Me → Make it yours,
inside the existing appearance card. Both Thai and English labels explain that this
choice affects headings and is saved for this account on this device. It does not
sync to another device. No backend, course package or SDK changes are involved.

The choice is stored under `algth.heading-font.<user id>` in localStorage. Missing
or malformed values use Nunito. Account switching reads the destination account's
choice; login and adult frames have no font override. Storage events refresh the
relevant account. When storage is unavailable, the page remembers the choice in
memory and explicitly describes it as temporary.

Mitr's self-hosted Thai/Latin weight-600 CSS is dynamically imported only when Mitr
is selected or restored. The loader waits for glyphs before applying the heading
token. Concurrent loads share one promise. Failure retains Nunito, announces the
failure and provides Retry. Retry moves focus back to the select before its button
disappears. Body text, editor text and form typography retain their existing styles;
page heading sizes and line heights remain owned by the page.

Builder evidence: store tests cover account separation, reload, malformed storage,
cross-tab invalidation, blocked storage, concurrent loading and retry. Native DOM
component tests cover Thai/English labels, selection, loading/error fallback and
retry focus. Typecheck, production build and full unit/runtime suite are required
on the committed candidate; these are not browser or device acceptance evidence.

Relief review: Me appearance card in Thai/English on PC/tablet/phone, keyboard-only
selection/retry, live heading fit and contrast, reload and account/role switching,
blocked storage, failed font request/retry, no initial Mitr request with the default
choice, and unchanged body/code/editor typography. Inspect course headings for
wrapping with either font; this preference must not alter lesson results, inputs,
correctness timing or course state. Use the standard numbered review deck.

Relief 10 October 16:01 copy/accessibility return: the ready status previously
claimed a saved choice even when the default had never been saved. TH/EN now
announce readiness; the existing hint still explains device/account storage and
blocked storage retains its explicit temporary notice. The preview label moved
from an unnamed paragraph role to a named group containing the sample text.
Both locale regressions fail on the old ready message, then pass with the named
preview. Existing selection, blocked-storage, loader/error and retry-focus cases
remain. No font-loading, storage, heading scope or lite behavior changed.

Integration return, 10 October 16:43: replayed the approved shared art, font choice
and ready/preview polish onto master source `ef9cdf87` after the calendar, catalog,
tour and approved-overlap merges. The `PlatformApp` conflict keeps the current
`PageTourProvider`, `TourHelp`, navigation and password gates, then adds only the
learner heading hook and frame attribute. Course/SDK and operations sources remain
identical to that master base. The approved scenery hash guard is included.

The Owner's 16:43 relay confirms that the learner's font choice still applies in
Lite mode, including loading Mitr when chosen. Lite remains static and minimal;
this integration adds no animation, decorative effects or new font scope. Original
art/font previews are preserved. Relief must review this combined master-based
candidate before integration; earlier browser evidence is not a new browser pass.
