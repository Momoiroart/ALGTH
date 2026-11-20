# P4·C Class Page Overview & Wizard Step 1 CourseCard — UI/UX Pro Max Checklist (GPT self-check, 20 Nov)

Branch `gpt/t1-p4c-1120` @ `571a812f`. Skill: `ui-ux-pro-max` (Quick Reference §1–§9).
Measurements verified across 96 views in `capture.cjs` (`shots/report.json`), unit tests, and look sheets in `grids/`.

| # | Rule (skill id) | Result | Measured by |
|---|---|---|---|
| 1 | `color-contrast` 4.5:1 | PASS: lowest contrast 4.89:1 across all 96 views (AA compliant) | `report.json` minContrast |
| 2 | `focus-states` (visible 2-4px outline) | PASS: kit 3px primary outline with 4px offset on buttons, cards, boxes | `wizard.css`, `classPage.css` |
| 3 | `focus-not-obscured` (WCAG 2.2 AA) | PASS: Next button click scrolls to the targeted element; element sits cleanly in view | `report.json` next views |
| 4 | `keyboard-nav` / visual order | PASS: Tab order matches visual DOM order; headings receive focus when editor boxes open | `ClassOverview.test.ts` |
| 5 | `touch-target-size` (min 44px) | PASS: 0 targets under 44px across all 96 views; buttons, chips, fields meet or exceed 44px | `report.json` small[] |
| 6 | `touch-spacing` (min 8px gap) | PASS: 10-16px gap between all cards and buttons | `classPage.css`, `class-page.css` |
| 7 | `horizontal-scroll` (no overflowX) | PASS: `overflowX: false` in 96/96 views (375px to 3840px TV) | `report.json` overflowX |
| 8 | `readable-font-size` (min 14px small, 16px body) | PASS: 0 text elements below 14px; body text is 16px | `report.json` minFont |
| 9 | `line-height` (Thai body ≥1.5, headings ≥1.35) | PASS: Thai headings at 1.4-1.5, Thai body copy ≥1.5 | `report.json` thaiLow |
| 10 | `truncation-strategy` (no cut text) | PASS: 0 cut or overflowing text elements across all 96 views | `report.json` cut[] |
| 11 | `input-labels` (visible labels) | PASS: all form fields have visible `<label>` text; no placeholder-only inputs | code inspection |
| 12 | `progressive-disclosure` | PASS: add-pupil forms and class detail editors open inline on demand | `ClassOverview.tsx` |
| 13 | `primary-action` (one main CTA) | PASS: Status band owns the single Next button while setup steps remain; quiet when more urgent head action exists | `ClassSetupBand.test.ts` |
| 14 | `color-not-only` | PASS: Status indicators use icons (Check / CircleAlert), text labels, and color together | `classPage.tsx` |
| 15 | `error-prevention` | PASS: Focused 1-field teacher picker prevents accidental changes to class dates/status; honest band sub-line | `ClassOverview.tsx` |
| 16 | `responsive-layout` | PASS: 2-column on desktop (≥1100px); 1-column on tablet and mobile; tested on 12 screen sizes | `report.json` columns |
| 17 | `color-semantic` tokens | PASS: 0 raw hex/rgb in P4·C CSS; all colors use `--color-*` semantic tokens | `class-page.css` |
| 18 | `no-emoji-icons` | PASS: Lucide SVG icons only (stroke 1.75 for staff), aria-hidden | `ClassOverview.tsx` |
| 19 | `read-only-safety` | PASS: 0 database writes or mutating Edge Function calls during capture runs | `report.json` blocked |
| 20 | `dark-mode-contrast` | not checked (staff admin screens operate in light mode today) | - |
