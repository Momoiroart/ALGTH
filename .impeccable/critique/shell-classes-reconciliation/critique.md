# Shell / Classes reconciliation — SOURCE NOTE ONLY

2026-11-15 · Claude · branch `claude/t1-shell-classes-reconcile` · base Classes `5de251c0`; initial reconciliation `6d634bcc`; this revision repairs Relief's 21:31 source gate.

**NOT HANDOFF, NOT a rendered critique, NOT PASS.** Source checks below are builder evidence only. Full rendered Impeccable critique/audit, Craft evidence and current pictures/self-scores remain pending Relief's combined captures. No historical score is carried forward.

## Current revision — 22:07 smoke repairs (source only)

This section supersedes the older 103-test/four-fix status below. Relief mechanically combined774f879e with GPTb67186f5 as9afb24a0 and independently passed103 scoped tests/TypeScript/build. The actual guarded smoke then failed: source green did not establish rendered acceptance.

Personally opened the two exact supplied smoke pictures before this repair:
- `review/2026-11-15_classes-shell-9afb24a0-smoke/shell-en-390-widen-closed-toggle.png`:1101×844 Classes Sign out wraps to another header row.
- `review/2026-11-15_classes-shell-9afb24a0-smoke/shell-en-390-same-page-link.png`:390×844 password-page brand letters overlap Help/language.

These are failed pre-repair observations, NOT final target/live comparisons or scores. Owner supplied the same defects in attached pictures.

Bounded source repairs:
1. At1101–1439px, prevent account-row wrapping and compact account-control padding/type while keeping44px minimum height and action words. At1101–1279px, multi-role headers clip brand words while retaining the logo and accessible brand text.
2. At≤639px, clip the entire brand text wrapper, not just its bold child: GPT's admin CSS restores that child and otherwise lets letters paint over Help. Retain visible localized account words, allow wrapping within80px, omit only the decorative toggle icon. No GPT selector/frame/body/More edit.
3. On account-link activation, transfer focus to the visible toggle BEFORE closing hides a focused panel link; applies to current-page activation too. Outside focus is untouched; the saving handler still overrides close and holds focus/menu. No speculative closed-toggle resize repair: Relief's BODY observation remains inconclusive pending settled native probe.

|Latest check|Actual result / limits|
|---|---|
|Same-page activation regression, red → green|30tests:1failed/29passed →30/30 after pre-hide focus transfer|
|Fit CSS source guard, red → green|31tests:1failed/30passed →green after bounded CSS rules; source-presence assertion only, not geometry acceptance|
|Additional regressions|new-page activation and saving-focus hold pass; not separately observed red|
|Final scoped suite,22:14:35|4files107/107,6.60s; AccountMenu33; same command below|
|Final TypeScript|exit0; explicitly rerun after build/compaction|
|Final build,bv8v7bbhk|exit0; Vite2m26s; postbuild confirms dist/python/314.0.7 runtime|
|Final named-source Impeccable|0primary/8unchanged-baseline advisories; not empty or waived|
|Final diff check|exit0; test LF→CRLF normalization warning only|

Build retains Luau externalization, Blockly default-import and large-chunk warnings; also GSAP static/dynamic splitting and callback timing advisories (144.6s/145.8s). These are recorded, not hidden or declared runtime failures. The hook stopped repeating hints after multiple edits; hook/config were not disabled or changed, and the explicit named-source detector was rerun.

UI/UX source checklist: account words retained,44px/1.5 minimums present, localized copy reused, no color change, saving guards preserved, pre-hide focus regression passes. **NOT CHECKED on this revision:** actual1101/phone TH+EN fit, native activation/breakpoint focus, target sizes/zoom, contrast, real GSAP/reduced motion. Synthetic DOM/geometry and CSS strings cannot prove these. Full rendered critique/audit, Craft output, Old|New switches and builder self-scores remain missing; every current view UNSCORED.

Relief22:16 paused live capture: default-deny guard blocked unsafe/unscoped RPCs before execution; synthetic-only fixture/scope and broader GET-read guard are prerequisites. No allowlist broadened and no preview/DB/process action by Claude. Safe capture is Relief-owned. No HANDOFF/PASS inferred; kit0034c42b/MAP5f4e6acc/P44a28fbd1 remain pinned.

Look changes for this revision: compact laptop account controls, logo-only narrow multi-role/phone brand, phone account-label wrapping/decorative-icon omission. Final appearance is unverified.

## Scope / composition

Relief's TEAM_CHAT 21:00 REQUEST reconciles approved shell `83c57fd5` / `55d5bde4` / `31f8dbee` with current Classes `5de251c0`, without whole-file rollback. GPT owns the admin phone selector separately (`b67186f5`, not applied or reviewed by Claude).

Preserved:
- `useAccountLinks`: active account, password availability, `staffPasswordStep` / `codeNeeded` guards, return location/query/hash and existing link state.
- `AccountMenuLinks` export and bottom More actions; no `PlatformApp.tsx` edit.
- Current frame/body flex sizing, phone wrapping and short-screen sizing.
- Current password/look-switch wording.
- `.account-controls > .account-menu-wrap > .account-menu` interface; folds below640px, or through1100px for multi-role accounts.
- Saving guards precede close callbacks; scoped Escape, outside pointer, focusout and pathname dismissal remain.

GPT interface: admin phone hides direct `.account-controls > .account-password` only; bottom More/look hiding stay. Claude has not edited GPT's `workspace.css` or `school-shell.test.ts`.

## Relief 21:31 numbered fixes

1. **Visible words:** toggle renders existing localized `accountMenu` EN/TH beside decorative icon; 14px control label,1.5 line-height,6px icon gap, no truncation. Actual one-row phone fit NOT CHECKED.
2. **Breakpoint focus:** media listener stays mounted while closed. On a query change, close the list; after layout, recover focus only if the previously active account control still owns focus but has no layout box. Prefer visible same-href role/account link, then visible account link/toggle, then sign-out. Visible and outside focus stays untouched. Tests model geometry; native browser behavior NOT CHECKED.
3. **Radius:** role-link radius uses `var(--radius-control)` (14px design token), replacing12px.
4. **Motion:** remove CSS entrance/keyframes. GSAP3.13.0 `matchMedia` scopes160ms opacity/y entrance to folded layout AND no-preference. Close/unmount reverts media context; reduced-motion default remains visible/still. Test observes mocked calls/cleanup, not real interpolation or media changes.

Relief rejected the focus-ring finding (higher-specificity Lantern rule wins); no extra ring repair.15px navigation is not automatically body text; no verified size defect and no unrelated type change.

## Actual checks

No preview, browser, DB or process-stop action. Existing SSR/synthetic-DOM/CSS seams retained; no new Owner-confirmed test seam claimed.

|Check|Actual result / limits|
|---|---|
|Initial suite port on Classes before implementation|20tests:18failed,2passed|
|Initial6d634bcc scoped4files / TypeScript / build|94/94; tsc0; build0 (historical, not current fix evidence)|
|Visible words red → green|20tests:2failed/18passed →20/20|
|Breakpoint focus red → green|25tests:3failed/22passed →25/25|
|Radius red → green|26tests:1failed/25passed →26/26|
|GSAP red → green|27tests:1failed/26passed (fromTo not called) →27/27|
|Closed-toggle widening cases added|single/multi-role closed-toggle cases pass; these additional regressions were not observed red|
|Final scoped suite,21:43:49|4files103/103 passed,6.19s: AccountMenu29, AdminLookSwitch, StaffPasswordPage, school-shell|
|`pnpm --dir D:/prototype1/.worktrees/claude-t1-map/platform exec tsc --noEmit`|exit0; explicitly rerun after final test edits|
|`pnpm --dir D:/prototype1/.worktrees/claude-t1-map/platform build`|exit0; Vite1.82s; postbuild confirms dist/python/314.0.7 runtime|
|`git diff --check`|exit0; Git warns test LF will normalize to CRLF|
|Impeccable named-file detector|exit0;0primary,8advisories, not empty/not waived|

Scoped suite command: `pnpm --dir D:/prototype1/.worktrees/claude-t1-map/platform exec vitest run apps/web/src/features/shell/AccountMenu.test.ts apps/web/src/features/shell/AdminLookSwitch.test.ts apps/web/src/features/auth/StaffPasswordPage.test.ts apps/web/src/features/operations/admin-v2/school-shell.test.ts`.

Build warnings retained: Luau browser externalization of `module`; Blockly `default` imports in POSN run/sprite; chunks over500kB. Earlier build also had callback timing advisory; this final output does not repeat it. Vitest suggests transform caching. No full suite/e2e/pgTAP run by Claude.

Focus tests model disappearing controls via `getClientRects`, including open toggle, closed toggle, menu role, visible password and outside/sign-out focus for single/multi-role. Queries are639px/1100px. They are NOT real639→640/1100→1101 browser measurements. GSAP test mocks the library boundary; it does NOT prove media-query teardown or runtime motion visually.

## Static detector triage

Named targets: `AccountControls.tsx`, `RoleSwitcher.tsx`, `admin-look.css`, `platform-shell.css`; config/hook/design unchanged.

|Location|Remaining advisories|Provenance / disposition|
|---|---|---|
|admin-look.css:1|radius12px|unchanged Classes base line, retained/not waived|
|platform-shell.css:1|radii12/15/10px; sizes13/12/17px|six advisories on unchanged Classes base line, retained/not waived|
|platform-shell.css:44|radius12px|unchanged Classes base line, retained/not waived|

Initial9th advisory on new-to-Classes role-link12px is now removed by control token. No suppression/ignore change. Remaining advisories are not asserted compliant just because inherited. No new primary finding in named sources; no overall code/design PASS.

## UI/UX Pro Max / Impeccable source checklist

Mode: Operate. Adult admins must find account and More actions without guessing.

|Requirement|Evidence / status|
|---|---|
|Localized visible/account accessible name, expanded/control association|EN/TH SSR passes; screen-reader behavior unverified|
|Staff44px controls, Thai line-height≥1.5|source minimums present; computed geometry/unobscured targets NOT CHECKED|
|Keyboard/focus/dismissal|synthetic Escape/focusout/pointer/breakpoint cases pass; native Tab, same-page selection and focus paint NOT CHECKED|
|Safe navigation/account guards|helper/export retained; password/shell regressions pass; combined runtime NOT CHECKED|
|Motion sensitivity/performance|transform/opacity only; GSAP media cleanup; no-preference condition. Actual reduced-motion changes/frame rate NOT CHECKED|
|Theme/contrast/zoom|token colors retained; computed light/dark contrast and110%zoom NOT CHECKED|
|Fit|360/375/390TH+EN, short-height dropdown and laptops NOT CHECKED|
|Implementation integrity|four requested source repairs implemented;8baseline detector advisories remain; full gate pending|

Five audit dimensions (accessibility/performance/theming/responsive/integrity) remain **UNSCORED**, because full rendered evidence is missing; no invented health/visual total. Positive source findings: semantic buttons/links, localized words, conditional focus continuity, scoped cleanup, guards retained.

## Tool / kit proof status

- Hook verified enabled after compaction; root design.md reads `Algorithmics Thailand Lantern Isles`.
- Impeccable static detector + bounded source audit/checklist above done. Full dual-assessment rendered critique/audit NOT RUN. This is a source evidence record, not completed screen critique.
- UI/UX Pro Max ongoing checklist applied; rendered contrast/fit/focus claims withheld.
- Craft: no current FigCraft frame, WordCraft output or PhotoCraft image set produced in bounded source repairs. Existing localized copy reused. Missing final proof remains gate blocker, not N/A for a screen.
- Existing components used: `AccountControls`, `RoleSwitcher`, `AdminLookSwitch`, preserved `AccountMenuLinks`; no new packages/ui piece, reference asset/download/licence change.

## Final evidence / self-score — UNSCORED

Relief independently combines Claude candidate with GPT selector. Failed pre-repair smoke pictures were opened as recorded above; no final repaired live image/target comparison was opened. Every required view blocks HANDOFF until personally opened and scored.

Coverage: EN/TH1920×1080,1440×900,1366×768,768×1024,375×812;360/390 phone fit;390×844; admin1366×657,1280×609,1536×753,110%zoom. Closed/open account, bottom More, single/multi-role admin/teacher, saving/forced-step, active links, native keyboard, same-page dismissal, short-height menu, light/dark, contrast/reflow and reduced-motion clips. Personal target/live comparisons and Old|New deck switches pending.

|Screen|Size|Lang|Mock picture|Live picture|What is wrong (before score)|Score /100|
|---|---|---|---|---|---|---|
|Combined Classes/shell|all above|TH+EN|approved plan target; exact per-view reference pending|none|No final current picture opened; fit/focus/motion/contrast/Craft evidence missing|UNSCORED — BLOCKED|

Look changes: account/role folding, visible localized toggle words, narrow brand target, language/look sentence cutoffs; role radius and GSAP entrance repairs. Concrete T1 composition repair, not new chrome/later tranche.

Live URL contract: `http://127.0.0.1:5176` — **not verified against candidate; process untouched**. Relief manages isolated lane. Synthetic password `LocalDemo!2026`; Student door `demo.student.ready`; Parent, teacher or admin door `demo.parent.a@example.test`, `demo.teacher.a@example.test`, `demo.admin.a@example.test`. No real accounts/data used. Inspect final combined header/account/More head, not uncombined build.
