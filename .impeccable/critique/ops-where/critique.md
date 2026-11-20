# Ops style fix: Impeccable critique (GPT, 20 Nov)

Branch gpt/t1-ops-where-1120 from gate b44f4693. Owner approval 20 Nov 05:22 (TEAM_CHAT): operations.css page element
defaults must stop beating the kit, ops sweep TH+EN at the rule-11 sizes, then drop the wizard's own reset.

## What changed
- operations.css: `.ops-page` button / select / input / textarea / h1-h3 defaults now end in
  `:where(:not([class^='kit-'], [class*=' kit-']))`. Kit pieces (every kit element carries a `kit-*` class) skip them;
  every other ops element keeps the same weight, so nothing else moves.
- Tried first and rejected: Claude's pure zero-weight recipe `:where(.ops-page) ...` (21:49). style-diff.cjs measured 26
  kinds of non-kit element changing (band headings lost their 28/12 px margins, payroll tabs dropped to 14 px, dialog
  close buttons lost padding), because page rules written against these defaults then won. A `body :where()` variant
  still changed 12 pages. The kit-skip keeps the old pages exactly as they were.
- class-wizard.css: the scoped host reset is gone (no computed change). The kit's own bold buttons then widened the footer:
  two layouts were re-fitted (110% laptop after Save; 375 phone with a problem). Footer heights now equal r9 in 240/240 views.
- class-wizard.th.ts: the confirm status keeps "สร้างคลาส" whole on phones (word joiner, written as code per the
  hidden-characters rule).

## Detect (impeccable-detect.txt)
- 1 anti-pattern + advisories, all on lines this change did not touch (operations.css L29/36 red refresh-error edge
  `#b3261e`, 13/18 px font sizes, 18 px radii). The one touched line with an advisory is the h3 default (17 px), whose
  value is unchanged. Left standing: outside this task (rule 1); noted for an ops tokens pass.
- class-wizard.css: no findings.

## Looks (both mocks opened: w11-wizard, t1-wizard)
- The wizard now matches the mocks more closely: the mocks' footer buttons are bold; before this fix the ops page forced
  them to normal weight. No layout, colour or wording change elsewhere.
- Score: lowest 91 (score-sheet.md, 176 views). Every other ops page: 0 changed pixels, so the approved sheets stand.

## Not checked
- Dark mode (no admin dark switch in this build); full keyboard walk of every ops page (no focus code changed).
