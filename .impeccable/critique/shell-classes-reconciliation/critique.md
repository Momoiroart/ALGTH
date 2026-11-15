# Shell / Classes reconciliation — SOURCE NOTE ONLY

2026-11-15 · Claude · branch `claude/t1-shell-classes-reconcile` · base `5de251c0`.

**NOT HANDOFF, NOT a rendered critique, NOT PASS.** Source checks below are builder evidence only. A full Impeccable critique/audit, Craft evidence and every current picture/self-score remain pending Relief's combined captures. No historical score is carried forward.

## Bounded request / composition

Relief's TEAM_CHAT 2026-11-15 21:00 REQUEST: reconcile approved shell `83c57fd5` / `55d5bde4` / `31f8dbee` with current Classes `5de251c0`, without replacing old files wholesale. GPT owns the admin phone selector separately (`b67186f5`, peer-reported candidate, not applied or reviewed by Claude).

Preserved unchanged in the source diff:
- `useAccountLinks`: active account, password availability, `staffPasswordStep` / `codeNeeded` guards, return location/query/hash and existing link state.
- `AccountMenuLinks` export and its bottom More actions; no `PlatformApp.tsx` edit.
- Current frame/body flex sizing, existing phone wrapping and short-screen sizing.
- Current temporary-password wording and current look-switch copy (no obsolete hints reintroduced).

Ported approved behavior:
- `.account-controls > .account-menu-wrap > .account-menu` contract; fold below640px, or through1100px for multi-role accounts.
- Localized account accessible name in EN/TH; role links in folded list; saving guards take precedence over close callbacks.
- Scoped Escape with focus return, outside pointer, focus leaving wrapper, pathname change and media-query-change dismissal.
- Narrow brand44px minimum,901–1439px language label hiding and1680px full look-switch sentence cutoff.

GPT interface: change the admin phone hide selector to direct `.account-controls > .account-password` only. Existing bottom More and look-switch hiding stay. Claude has not edited GPT's `workspace.css` or `school-shell.test.ts`.

## Executed checks

From the existing worktree/cwd; no preview, browser, DB or process-stop action.

| Check | Result / limits |
|---|---|
| Port existing approved `AccountMenu.test.ts` onto Classes base, before implementation |20 tests:18 failed,2 passed; menu/name/dismissal/CSS absent at base |
| `pnpm --dir D:/prototype1/.worktrees/claude-t1-map/platform exec vitest run apps/web/src/features/shell/AccountMenu.test.ts apps/web/src/features/shell/AdminLookSwitch.test.ts apps/web/src/features/auth/StaffPasswordPage.test.ts apps/web/src/features/operations/admin-v2/school-shell.test.ts` |4 files,94/94 passed;30.48s,21:09:34 start |
| `pnpm --dir D:/prototype1/.worktrees/claude-t1-map/platform exec tsc --noEmit` |exit0 |
| `pnpm --dir D:/prototype1/.worktrees/claude-t1-map/platform build` |exit0; Vite38.04s; postbuild confirms local Python runtime in dist |
| `git diff --check` |exit0 before proof |
| Impeccable scoped static detect on AccountControls.tsx,RoleSwitcher.tsx,admin-look.css,platform-shell.css |exit0,0 primary findings,9 advisories; **not empty**, not waived |
| Baseline/approved advisory-line comparison using `git show` plus exact line equality |platform-shell.css lines1,44 and admin-look.css line1 identical to Classes base; role-link rule identical to approved31f8dbee |

Build warnings retained, not fixed: Luau browser externalization of `module`; Blockly `default` imports in POSN block run/sprite; chunks over500kB; Rolldown callback timing advisory. Vitest also suggested transform caching. No full suite, e2e or pgTAP run by Claude.

The menu suite was ported from the existing approved regression suite at its existing SSR/synthetic-DOM/CSS seams, not a newly confirmed test boundary. It includes source/CSS assertions: those can detect accidental source loss but do **not** prove browser layout. Synthetic event tests do not establish native keyboard/focus/assistive-technology behavior.

## Static advisory triage (not waivers)

| Location | Advisories | Provenance / disposition |
|---|---|---|
|admin-look.css:1|radius12px|unchanged base line; retained, live gate still applies|
|platform-shell.css:1|radii12/15/10px; font sizes13/12/17px|six advisories on unchanged base line; retained, not approved as compliant|
|platform-shell.css:44|radius12px|unchanged base line; retained|
|platform-shell.css:66|radius12px|new to Classes, byte-identical port of approved31f8dbee role-link rule; unresolved design-scale advisory, not waived|

No ignore/suppression/config/design-file change. The last ported rule is not described as baseline. Its12px radius,15px menu text, icon-only account toggle and CSS160ms entrance still require plan/design review; porting an approved implementation does not independently waive PLAN_NOW's radius/body/visible-label/motion requirements. Keep this source note distinct from an overall code/design PASS.

## UI/UX Pro Max — source checklist, not rendered scores

| Requirement | Evidence / status |
|---|---|
|Localized accessible button name and expansion/control association|EN/TH SSR suite passes; screen-reader behavior unverified|
|Staff44px targets|menu toggle/role/link minimums present in CSS; computed sizes/unobscured targets unverified|
|Keyboard exit / dismissal|synthetic scoped Escape, focusout, pointer/media tests pass; real Tab order/focus contrast pending|
|Safe navigation / account guards|current helper/export preserved; existing password/school-shell tests pass; combined end-to-end flow pending|
|Phone/laptop fit and no overlap|NOT CHECKED; particularly additional account toggle beside current Classes header|
|Contrast/light/dark/110% zoom|NOT CHECKED|
|Reduced motion|port places entrance in no-preference media query; measured runtime/clips NOT CHECKED|
|Typography/visible labels/plan match|NOT PASS: retained/ported source concerns above need final gate resolution|

Mode: Operate. Persona: an adult admin unfamiliar with new software must find account and More actions without guessing. Preservation of both entry points is source-confirmed; discoverability must be judged in final images/runtime.

## Tool / kit proof status

- Hook verified enabled in this working folder; design.md starts `Algorithmics Thailand Lantern Isles`.
- Impeccable static scan and UI/UX checklist above completed; full two-assessment rendered critique/audit NOT RUN. This file is the pending critique record, not a fabricated completed critique.
- Craft: no current FigCraft frame, WordCraft output or PhotoCraft image set produced in this bounded source reconciliation. Existing approved copy was ported, not rewritten. Missing final proof remains a gate blocker; not marked N/A for a screen.
- Kit pieces: existing shell/account components `AccountControls`, `RoleSwitcher`, `AdminLookSwitch`, and preserved `AccountMenuLinks`; no new packages/ui piece, reference asset, external download or licence change.
- Questions skipped: bounded source reconciliation already specified; no new Owner decision inferred.

## Final evidence / self-score — ALL UNSCORED

Relief integrates Claude source plus GPT selector candidate and owns preview/captures. No current live picture or target/live comparison was opened for this combined source. Every row therefore has no score and blocks HANDOFF.

Required coverage: EN/TH1920×1080,1440×900,1366×768,768×1024,375×812;390×844; admin1366×657,1280×609,1536×753 and110% zoom. Closed/open account and bottom More, single/multi-role admin and teacher, saving/forced-step guards, active links, real keyboard, light/dark, contrast, reflow and reduced-motion clips. Claude must personally open BOTH final live images and corresponding approved targets before filling the PLAN_NOW12 sheet. Old|New switches per look-changed part belong in Relief's deck.

|Screen|Size|Lang|Mock picture|Live picture|What is wrong (before score)|Score /100|
|---|---|---|---|---|---|---|
|Combined Classes / shell|all required above|TH+EN|approved plan targets; exact per-view reference pending|none|No final current image opened; source concerns above unresolved|UNSCORED — BLOCKED|

Look changes to list later: account/role folding, narrow brand hit area, language-label cutoff and look-switch sentence cutoff. This is a concrete T1 composition repair, not a new chrome redesign or later tranche.

Live URL contract: `http://127.0.0.1:5176` — **not verified against this candidate; existing process untouched**. Relief manages its isolated lane. Synthetic password `LocalDemo!2026`; Student door: `demo.student.ready`; Parent, teacher or admin door: `demo.parent.a@example.test`, `demo.teacher.a@example.test`, `demo.admin.a@example.test`. No real accounts/data used. Inspect header/account/More at final combined head, not this uncombined build.
