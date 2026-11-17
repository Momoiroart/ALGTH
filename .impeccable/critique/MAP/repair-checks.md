# MAP repair checks · 2026-11-15

Status: **working candidate; final evidence BLOCKED; NOT HANDOFF**.
Branch `claude/t1-map-fix`, base HEAD `bcb67faf`. Prepared for a source/proof-only capture-candidate commit per Relief's 15:55 ANSWER; exact resulting head is posted as NOTE in TEAM_CHAT, not a HANDOFF. Gate being addressed: `D:/prototype1/docs/design-library/notes/gate-MAP-fc9a7c4b.md`.

## Current checks

Commands ran from the chart working directory, with explicit worktree roots.

| Check | Exact scope / command | Result |
|---|---|---|
| Web unit tests | `npx vitest run --root D:/prototype1/.worktrees/claude-t1-map/platform/apps/web src/features/student/chart src/features/student/expedition src/dev src/features/student/navLabels.test.ts src/features/shell/themeColors.test.ts` | 23 files, **210/210**, exit 0; 15:45:50, 4.03 s |
| Shared UI unit tests | `npx vitest run --root D:/prototype1/.worktrees/claude-t1-map/platform/packages/ui` | 8 files, **292/292**, exit 0; 15:40:42, 1.14 s |
| TypeScript | `npx tsc --noEmit -p D:/prototype1/.worktrees/claude-t1-map/platform/tsconfig.json` | exit 0 |
| Build | `pnpm --dir D:/prototype1/.worktrees/claude-t1-map/platform/apps/web build` | exit 0, including Python runtime pre/post checks |
| Diff hygiene | `git diff --check` | exit 0; Git reported LF-to-CRLF notices, no whitespace defects |
| Impeccable static detector | `impeccable.cmd detect --json` on the 15 named product sources below | **0 primary / 82 advisory findings**; NOT a rendered audit or visual PASS |

Build warnings retained: Luau `module` externalized for browser compatibility; Blockly default imports in `run.ts` / `sprite.ts`; chunks above 500 kB. No baseline comparison was run in this check, so these warnings are not certified unchanged here.

Static detector targets: CourseChart.tsx, DesertMap.tsx, ModuleSea.tsx, useChartScene.ts, scene.ts, model.ts, chart.css, course-sea.css, StudentHome.tsx, HkicoExpedition.tsx, expedition.css, kitPage.tsx, packages/ui/src/{map.tsx,map.css,tokens.css}.
Advisories: font-size 20, colour 49, radius 12, bounce-easing 1. Source triage at 15:57: all 81 findings in `chart.css` point to lines identical in base `bcb67faf` (comparison against `git show HEAD:platform/apps/web/src/features/student/chart/chart.css`). They cover retained legacy island/voyage/lesson rules, not the new kit CSS; this repair changes only target minima and tokenized map-mode controls in that file. Broad legacy retheming is deferred, not waived: any retained rule that fails final rendered MAP checks still blocks the gate. The remaining finding is the unchanged `--ease-land` token in `tokens.css:92`; its elastic landing is explicitly prescribed in PLAN_NOW sections 9 and 10 and the adjacent source comment. No ignore configuration changed. Zero primary findings does not dismiss the legacy findings or establish a visual PASS. Raw output for this session: `C:/Users/wee__/.claude/profiles/main/projects/D--prototype1/774c01f8-9415-4142-8686-226ac903ae2d/tool-results/b17dzlc1t.txt`.

Earlier failed runs are superseded, not hidden:
- Sea geometry: 32/33, failed a >20% laptop gap assertion. At 1118 px the observed 14.3788% is about 160.8 CSS px. Changed to >120 CSS px between destinations; retained corner clipping checks and >60 px grouped-model width. Both sizes pass in the final web batch. Synthetic geometry is not proof of actual scene appearance.
- First combined web run: 208/210, old selector and focus-ring inventory assertions. Updated dark background coverage to include locked cards plus selected/card-count declarations; added the actual map-mode house ring to the inventory. Final 210/210.

## Repairs implemented; live verification pending

1. Localized Locked wording for all-locked stops.
2. Shared arrival deduplication for scene and timeout. Unit coverage checks the deduplication primitive; full mounted lifecycle/rapid-input behavior is not verified.
3. No false course-one Pong/current marker when no course is current.
4. Non-HKICO ModuleSea uses CourseChart and the map kit, retaining class/course/module destinations and scope filtering.
5. MapFrame measures available viewport room with fixed bottom navigation / safe area reserved; smaller stage floor. Actual phone fold is NOT measured.
6–7. Learner links/buttons/camera controls use 48 px minima. Actual computed sizes NOT measured.
8. Dark card fill now covers every card, including locked cards, with selected override and readable theme words. CSS assertions / sRGB estimates are not browser Oklab contrast measurements.
9. Grouped HKICO destinations remain on one desert island, now occupying one full row at scale .85. Shared ground expands for the row. Lifted sea overview frames actual transformed model/ground bounds. Actual assets, balance, signs and edge fit NOT visually verified.
10. Desert edge mesas removed.
11. Compact signs preserve place names; bounded sign placement checks all other island keep boxes; font loading invalidates measurements. An impossible stage still requires caller/layout changes; no claim that all live placements fit.
12. Walked trail dots differ in size/fill; Pong marker has sign/island clearance candidates including bob sweep. Actual clearance NOT measured.
13. Cards use container-width swipe/peek behavior rather than squeezing five columns inside the 600 px showcase. Live EN/TH at 600 px NOT measured.

Additional notes addressed: scene palette resolves named CSS tokens before renderer allocation; missing tokens fail into 2D fallback; desert pack licence field added; duplicate screen-reader words reduced; expedition arrival rAF cleanup added; phone sea initial viewport guard avoids initial 3D load. These remain subject to Relief's review.

Kit pieces: MapFrame, MapStop, YouAreHere, MapTrail, SetOffBar, PlaceCardRow, PlaceCard, useShortStops / keep-clear helpers. New source files that must be included in any eventual explicit-path candidate commit: `chart/ModuleSea.tsx`, `chart/useChartScene.ts`, `chart/mapGateFixes.test.ts`.

## UI/UX Pro Max / Impeccable evidence limits

- Hook enabled in worktree, design file reads Lantern Isles; verified 15:44.
- Source checks cover native controls/state words, token use, CSS target minima, calm/reduced-motion branches and bounded placement tests.
- NOT checked on final render: actual contrast, text wrapping/Thai leading, keyboard focus after card-row scrolling, fold/overflow, sign/island/Pong intersections, MAP-e navy border origin, pan/rotate/zoom/arrival, touch gestures, screen reader, motion clips, FPS.
- Previous critique and score-sheet are explicitly SUPERSEDED. No previous picture or score is evidence for this working tree.
- No new Craft frame, screenshot set or motion output produced for these repairs. Earlier Craft assets are not fresh verification.
- No audit-health total or design score assigned: required rendered evidence is missing.

## Required final capture inventory

Relief-owned captures after legitimate preview coordination; no new server or denied-stop workaround:
- HKICO desert and all-courses sea: 1920x1080, 1440x900, 1366x768, 768x1024, 375x812; EN and TH; ordinary 3D where supported and calm/flat. Add 390x844 product check.
- Non-HKICO module sea: required desktop/phone sizes, EN/TH; class/course/module routing, next lesson and empty/no-current scopes.
- Dark cards/bar/stops, done/current/ahead/locked/selected states; actual text and focus-ring contrast.
- Kit MAP-a..f at desktop/phone EN/TH; MAP-f constrained 600 px box; crowded named signs; trail and Pong clearance.
- Keyboard after horizontal card scroll; selected vs focus border; actual 48 px targets; viewport/fold/nav safe-area measurements; motion/arrival/cancellation/fallback and 4x CPU FPS checks as applicable.
- Open target and every final picture personally; one sheet row per view with defect first, then score. All current rows remain UNSCORED. No HANDOFF until complete.

Preview restriction remains: Relief's denied stop of 5183 is not authorization to kill it another way, replace its checkout, start another preview or change 5176. Kit dev task `bmgalasvk` exited with code 1: its log reports an `EBUSY` file-watch error on `platform/apps/web/public/python/314.0.7/pyodide.mjs` (lines 64–88); no listener at 5175 in the 15:46 check; not restarted. TEAM_CHAT watch `bqjnoa8c9` remains active until its next event.

Matches the plan? **Not fully verified; final rendered evidence missing.** In Owner's order? Current work is MAP fixes after P2; P4 kit follow-ups stay queued after MAP; no later tranche started.
