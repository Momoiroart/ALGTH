# P4 kit follow-ups · 15 November 2026

Status: **source corrections checked; final rendered evidence BLOCKED; NOT HANDOFF**.
Branch `claude/t1-p4-kit-followups`, base `5f4e6acc` (pinned MAP repair candidate). Scope: `gate-P4kit-bcb67faf-code.md` follow-ups 1–3 only. Full kit approval and GPT product swap remain blocked.

## Changes

1. Nine reading/outcome rules use the existing 16 px `--type-body` token and 1.7 leading: choice hints, mode descriptions/examples, summary notes, pay source, help, errors, footer status and copy outcome. Shared small token unchanged. Other prose retains the existing body token/leading; no broad typography redesign.
2. P4-i TextField / DateField / CodeField added to the design-library index and kit provenance with both approved mock links and an adaptation note. Duration choices reuse P4-b ChoiceGroup / ChoiceChip.
3. DateField reuses WizardButton with the existing localized `pickLabel` as visible words and accessible name. Decorative calendar icon stays hidden to assistive technology. One date display and one native calendar retained. Existing phone stacking applies to the date row as well as code; unused icon-button CSS removed. No new translation/API prop or product-screen swap.

Look changes for eventual Old | New: reading/outcome text sizing/leading; visible calendar button and phone-stacked date action.

## Checks actually run

All commands from the chart working directory with explicit roots.

| Check | Command / scope | Result |
|---|---|---|
| Shared UI | `npx vitest run --root D:/prototype1/.worktrees/claude-t1-map/platform/packages/ui` | **293/293**, 8 files, exit 0; 16:12:21, 1.03 s |
| Web kit integration/theme | `npx vitest run --root D:/prototype1/.worktrees/claude-t1-map/platform/apps/web src/dev src/features/shell/themeColors.test.ts` | **37/37**, 2 files, exit 0; 16:13:02, 614 ms |
| Platform TypeScript | `npx tsc --noEmit -p D:/prototype1/.worktrees/claude-t1-map/platform/tsconfig.json` | exit 0 |
| Production build | `pnpm --dir D:/prototype1/.worktrees/claude-t1-map/platform/apps/web build` | exit 0, Python runtime pre/post checks passed |
| Impeccable static | `impeccable.cmd detect --json <absolute wizard.tsx> <absolute wizard.css>` | `[]`, exit 0; not a rendered audit |
| Diff hygiene | `git diff --check` | exit 0; CRLF conversion notices only |

Build warnings: Luau module externalization, Blockly missing-default-export diagnostics in `sprite.ts:4` / `run.ts:6`, chunks >500 kB. Not warning-free; no baseline comparison certifying them unchanged.

Regression sequence: body-floor check first failed (48/49), then passed after sizing corrections. Visible calendar words first failed (48/49); follow-up failures exposed an attribute-order-coupled assertion and a helper selecting the first of two 480 px media blocks. Assertions corrected to inspect button content and the intended field-stack block. Final full UI suite passed. Earlier focused failing runs also emitted a React ChoiceGroup list-key warning; no claim it was fixed.

Detector invocation initially failed because `--target` selects a CDP page, not source files. Help inspected; corrected positional source-file invocation returned `[]`.

## Impeccable / UI-UX Pro Max checklist and evidence limits

- Hook enabled; root design reads Lantern Isles, verified before edits.
- Both approved target pictures opened personally: `docs/plan/pictures/mock/t1-wizard.png`, `w11-wizard.png`. Current plan rules override mock-only words/three-mode/pupil-roster content.
- Source: 16 px reading floor, 1.7 leading, visible action words, native controls, localized date display, existing focus and target rules, no new raw colors or motion. Unit assertions are not actual computed browser measurements.
- **Not checked on current render:** all required EN/TH sizes/themes, text wrapping/overflow, date button and field fit at phone/tablet/zoom, keyboard/native picker behavior, copy success/failure, busy/live-region announcement timing, contrast, actual target sizes, reduced motion and motion clips.
- No new FigCraft/PhotoCraft frame, captures or motion output produced under the preview restriction. Earlier Craft output is not current proof.
- Old critique/scores explicitly SUPERSEDED. Every current view **UNSCORED**; no current picture opened, no visual PASS or HANDOFF.
- Kit pieces used: P4-i DateField + P4-d WizardButton; reading styles span P4-b/c/d/e/f/i. Duration references P4-b ChoiceGroup/ChoiceChip.

## Remaining gate work

Relief owns captures after Classes and legitimate preview coordination. Required views: 1920×1080, 1440×900, 1366×768, 768×1024, 375×812, 390×844; staff laptop sizes 1366×657, 1280×609, 1536×753 and 110% zoom; EN/TH; light/dark and relevant states. Recheck native calendar, keyboard, busy announcements, copy outcomes and calm motion. Record/watch motion clips. Open both target and every final picture; builder fills defect-first per-view scores before HANDOFF, then Relief independently gates.

Gallery route for later reproduction: `http://127.0.0.1:5175/kit.html?lang=en` or `?lang=th`, no login/database; currently stopped and not verified live. No server restarted, no alternate stop of 5183, no change to 5176. No DB/e2e run.

Matches the plan? **Source follow-ups implemented; full match not verified without final render.** In Owner's order? **Bounded T1 kit corrections only; no later tranche.**
