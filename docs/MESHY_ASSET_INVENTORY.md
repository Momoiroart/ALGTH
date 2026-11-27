# Meshy Asset Inventory

Initial reconciliation, 27 Nov 2026. Scope: from Friday 20 Nov; first located project batch is 21 Nov. This is a catalog, not an active work queue or release approval. Original files stay in place.

## Verified recoverable batch — 21 Nov

Source checkout: `C:/prototype1/.worktrees/claude-ck-design`, branch `claude/c3-ck-design-hero` at `b2b65bb7`. The paths, Git blob sizes and provenance below were verified from that ref. Original handoff: master `docs/TEAM_CHAT.md:85794`; review: `:85802`. Existing `art/approved-web/provenance.json` holds full Meshy task IDs, concept links and licence caveat; `qa-report.json` holds historical QA. All five exports historically passed basic asset QA and blog orbit checks, not app integration or release.

| Asset | Meshy task prefix | Web export (relative to source checkout) | Bytes | Readiness |
|---|---|---|---:|---|
| Golden treasure chest | `01a1fcd8-6115` | `art/approved-web/chest.glb` | 216932 | First reuse candidate; 10k triangles, static placement and any requested open/close behavior not verified in gameplay. |
| Coding Knight Kingdom Island | `01a1fcd8-4cab` | `art/approved-web/kingdom.glb`; app variant `art/approved-web/app/kingdom.glb` | 573472 / 864788 | Review candidate; historical QA flagged six back-to-back face pairs on base export. Active Relief chart references a 2D `island-knight.webp`; no current use of these GLBs established. |
| HKICO Desert Island | `01a1fcca-c697` + `01a1fccd-f773` | `art/approved-web/desert.glb`; app variant `art/approved-web/app/isle.glb` | 705572 / 979016 | Review candidate; base export had four back-to-back face pairs. Verify exact lobby/map slot, decoded budget and fallback before wiring. |
| Princess Dao | `01a1fcd8-57e2` | `art/approved-web/dao.glb` | 406576 | Static review candidate; no verified runtime wiring or rig readiness. |
| Kit the Knight | `01a1fcd8-40cc` | `art/approved-web/kit.glb`; separate `art/knight/hero/kit-knight.glb` | 496900 / 276616 | Preserve source variants. Relief gameplay already imports Kit sprite strips; that is not proof of a live GLB. Do not regenerate the existing rig or swap the gameplay sprites without an actual need. |

## Recent account results — not yet matched to local assets

Meshy listing for image-to-3D, text-to-3D and multi-image-to-3D returned six succeeded, untitled results in this date window: `01a211d0-9243-7708-91c5-24f571cc2214`, `01a211cf-e53e-72cd-8456-04335faa0027`, `01a20e93-7054-7183-a41f-bac90b094507`, `01a20e92-b803-7583-9205-f6826faf5b5c`, `01a20e92-0c54-7614-8ff6-b8c7c199361f`, `01a20c1d-e22d-7175-aae5-c8adb7000289`. Those six have not been visually identified or matched to local files. The listing did not show the older documented checkout batch; it is not proof that those files or account jobs were lost. Other task types and local-only raw sources not inventoried yet. Account balance at lookup: 287 credits (279 monthly + 8 permanent). No credits spent.

## Reuse rule

Before design work, consult the relevant UI/motion catalogs and `C:/prototype1/docs/design-library/reference/raw/`, not just Jiro. Record the examples and what was adapted; never import reference files into the app. Before generating any replacement, check this catalog, the original provenance and existing exports. Distinguish generated, recoverable, asset-QA checked, integrated, and release-gated. Verify the exact export in the intended screen, with fallback and performance evidence, before declaring it ready to ship.
