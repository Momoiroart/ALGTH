# Coding Knight L4/L5 builder self-score · C1 + PLAN_NOW basis

Updated 2026-11-23 06:48 Bangkok · Product branch `claude/c4-ck-module1` · committed product head `74968693` · current bridge/trail/dock/demo/test/capture WIP uncommitted.

## Target basis (Owner-confirmed, TEAM_CHAT 86579)
- **Target:** Owner-approved C1 Coding Knight Module 1 board concept at `C:/prototype1/.worktrees/claude-ck-design/art/knight/design/sheet-m1.png` plus master `docs/PLAN_NOW.md` Coding Knight requirements: fixed game area, scene/background, board scaled to fit, dock at bottom, stage/task card at right where desktop allows; module theme/story; live game reactions.
- The C1 sheet was personally opened. Its lower “Game area mock” is Lesson 1 Stage 6, not an L4/L5 literal mock; use only as world/material/layout context. Direct pixel comparator: **N/A**, not scored. Generic `t1-lesson.png` and phone were opened but are not used as CK targets.
- Per-view “Looks” values below score compliance against the explicit C1 concept + PLAN_NOW requirements only; no average. Scores are provisional builder self-scores for Relief re-gate, not approval. Code is separately verified by test/typecheck/build.

## What I personally opened and what is not equivalent
- Primary 44 initial captures opened; action capture set 12 opened; latest eight dock fixes opened. Capture output crops `.kp-ours` from the local no-save kit gallery, not the whole actual lesson page. TV@200 is a pane crop at DPR 2, not a physical/full 3840×2160 screen. This remains a scope limitation.
- Latest final bridge captures personally opened: `ck-l4-en-1440x900-cratebridge-final.png`, `ck-l4-en-375x812-cratebridge-final.png`, `ck-l4-th-1440x900-cratebridge-final.png`, `ck-l4-th-375x812-cratebridge-final.png`. These show Stage 4, two queued actions, visible 3-plank bridge with end supports, bridge-open copy, no win overlay, and no page-horizontal overflow.
- L5 rubble action images were personally opened at EN/TH desktop/phone. Distinct tokenized rubble SVG is visible, Kit is adjacent, and no win overlay obscures it.
- Regenerated primary capture set: 44 initial + 12 action. Older dockfix/probe images remain in folder; only the latest `*-final.png`, `*-trailfix.png`, `*-cratebridge-final.png`, and current action set are eligible. Any older 2560 L4 initial with `scrollLeft=67` is invalid. Current fresh 2560 runtime check has `scrollLeft=0`, current stage 1.

## Issue-before-score: individual viewport findings
A score is assigned only after opening the current final view. `N/A` means there is no literal L4/L5 reference image; the row still receives a requirement-compliance score with that limitation recorded. The page-level review is based on pane crops, not a whole-screen capture.

| View (lesson/state/locale/viewport) | Issue(s) written first | Measured requirement evidence | Comparator | Looks / Code |
|---|---|---|---|---|
| L4 initial EN 2560×1440 | C1 L1 mock is not L4 art; trail start historically shifted, fixed and rechecked. Crop excludes app surroundings. | Current runtime `scrollLeft=0`, current stop `1`; pane 791×1014; bridge/dock/card present. | N/A literal L4 mock | 92 / 100 |
| L4 initial TH 2560×1440 | Same comparator/context limitation. | Current capture metric row shows TH title/copy and no page X overflow; bridge/dock/card present. | N/A | 91 / 100 |
| L5 initial EN 2560×1440 | No literal L5 mock; pane crop. | Board, dock, stage card, guardian SVG present; no page X overflow. | N/A | 92 / 100 |
| L5 initial TH 2560×1440 | No literal L5 mock; pane crop. | Thai copy, guardian SVG and controls present; no page X overflow. | N/A | 91 / 100 |
| L4/L5 initial EN/TH 1920×1080 | Pane crop does not show whole screen shell. | Stage, board slot, dock and lesson card present; no page X overflow; 16px action label, 56px desktop key. | N/A | 92 each / 100 |
| L4/L5 initial EN/TH 1440×900 | Pane crop; vertical content exceeds viewport in phone only. | Board/slot/dock/card present; no page X overflow; 16px action labels. | N/A | 92 each / 100 |
| L4/L5 initial EN/TH 1366×768 | Trail shows later stops through an internal horizontal scroller; cue appears only on overflow. | Current stage visible; board/dock/card present; no page X overflow; stage1 scrollLeft=0. | N/A | 91 each / 100 |
| L4/L5 initial EN/TH 768×1024 | Trail remains horizontally scrollable; full lesson card continues vertically; localized cue indicates more stages. | Game/board/dock/card present; no page X overflow; touch controls remain ≥48px. | N/A | 91 each / 100 |
| L4/L5 initial EN/TH 390×844 | Vertical page scroll required to reach full card; trail cue points to more stages. | Board/dock/copy/card visible in scroll flow; no page X overflow; 48px full-row action control, 16px text. | N/A | 92 each / 100 |
| L4/L5 initial EN/TH 375×812 | Vertical page scroll required; trail cue indicates internal horizontal navigation; first stage remains flush-left. | Board/dock/copy/card visible in scroll flow; no page X overflow; 48px action row, 16px label; TH cue personally opened on L5. | N/A | 92 each / 100 |
| L4 Stage4 bridge EN/TH 1440×900 | Before fix the bridge looked like ordinary floor; new segmented span is clearer but exact reference art absent. | Current opened captures show 2 queued (`Right`,`Push crate`), Stage4/12, two end supports + 3 planks, text says path open, no win overlay. | N/A literal bridge reference | 93 EN / 92 TH; Code 100 |
| L4 Stage4 bridge EN/TH 375×812 | Full card requires vertical scroll; bridge must not cover Kit. | Opened final captures show supports/planks across tile, Kit unobscured, bridge copy and no page X overflow. | N/A | 92 EN / 91 TH; Code 100 |
| L5 guardian initial EN/TH 1440×900 | Exact C1 guardian art reference not opened in this assessment. | Upright carved guardian SVG, face/crack; action label and adjacent hint visible. | N/A | 92 EN / 91 TH; Code 100 |
| L5 guardian initial EN/TH 375×812 | Card requires vertical scroll; stage rail is horizontally scrollable. | Guardian SVG shown, phone Sword full-width row, 16px label, no page X overflow. | N/A | 91 each; Code 100 |
| L5 rubble action EN/TH 1440×900 | The no-save kit pane has no whole-app surrounding shell. | Stage1 Right→Sword executed; distinct low rubble SVG, no win overlay, report `rubbleSvg=true`. | N/A | 92 EN / 91 TH; Code 100 |
| L5 rubble action EN/TH 375×812 | Lesson card continues below viewport. | Rubble visible, Kit adjacent, Sword full row; vertical scrolling, no page X overflow. | N/A | 91 each; Code 100 |
| TV layout 3840×2160 at DPR2 / CSS 1920×1080 | Pane crop is not a whole TV viewport and does not demonstrate physical display context. | Pane crop ~1582×2030 output; content itself renders; full viewport composition not measured. | N/A | 90 EN / 90 TH requirement-only; no full-TV claim |

No averaging: each row is independent. The values are builder self-scores against the written requirement basis, not a Relief or Owner pass. Exact C1 artwork fidelity remains a separate open comparison because the C1 image is the L1 Stage6 concept mock, not an L4/L5 state mock.

## Tests, tool proof, kit, and look change
- Final focused run after trail/dock/bridge changes: `pnpm vitest run packages/ui/src/gridTrail.dom.test.ts packages/ui/src/grid.test.ts apps/web/src/features/student/players/grid.test.ts apps/web/src/features/student/players/knight/plan.test.ts apps/web/src/features/student/players/knight/sword.test.ts` — **53/53 PASS**.
- `pnpm typecheck`: PASS. `pnpm build`: PASS. `git diff --check`: PASS. Existing build warnings: Luau module externalized for browser compatibility (Asyncify/JSPI); existing chunk-size/GSAP advisories may appear.
- Impeccable: Assessment A/B and synthesis are saved in `impeccable-assessment-a.md`, `impeccable-assessment-b.md`, `impeccable-critique-l4-l5.md`. Detector `--json` gave `[]`, exit 0 for `packages/ui/src/grid.tsx` and `apps/web/src/dev/kitPage.tsx`. Assessment B browser route check only reached kit page and verified 1440 width/no errors; it did not verify isolated components/all sizes. Use this critique and matrix; no numeric score from detector.
- UI/UX Pro Max: `uiux-checklist-l4-l5.md` saved; 16px mobile action text, 48px phone action row, accessible name, spacing/overflow, trail behavior, state visibility and not-checked items recorded.
- Craft: not applicable for this CSS/inline SVG adjustment; no PhotoCraft/VectorCraft output used and no external/paid art. Project-owned inline SVG/CSS uses existing tokens.
- Kit pieces: GameZone, GridBoard, MoveDock, ProgramStrip, TaskTrail, FaceCard.
- Look changes: actual bridge supports/planks replace the tiny stripe; guardian/rubble use distinct project-owned inline SVG; Push/Sword now 16px, redundant P hidden, desktop inline/phone full-row; first stage remains trail-left, later current stops center.

## Remaining limits and verdict
**Builder self-score complete against the approved C1+PLAN_NOW requirement basis, but M1 is NOT GREEN and no gate pass is claimed.** Open risks: pane-crop evidence rather than full app viewports; stage rail only partially visible until internally scrolled; no literal L4/L5 target artwork frame exists in the opened C1 sheet; Relief must independently inspect/open/score, confirm target interpretation and any score sheet format; no actual synthetic persisted lesson session or DB (not needed for UI action mechanics), no Preview access. Candidate branch product head is 74968693 with current WIP uncommitted; final source commit and HANDOFF still required after Relief gate response.