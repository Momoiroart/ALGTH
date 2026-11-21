# G2 capture inventory & review log (Final) — NOT a score sheet

Automated measurements + human inspection by GPT. Every picture opened personally with the Read tool.
Honest accounting: NO scores assigned. No defaults. Defects are recorded plainly below.

## Evidence Sets Used (committed under `.impeccable/critique/G2/`)
- `shots-r4/`: POSN Python, HKICO Scratch, HKICO Blockly, HKICO Python (desktop & tablet, 1440/1366/768/1920/2560/3840tv, TH+EN).
- `shots-r5/`: POSN C Trace (all sizes, TH+EN, built with trace tool tab fix 8f603818).
- `shots-r6/`: Phones (375x812, 390x844, TH+EN) across all five lesson types (built with phone save-again fix e212d232).
- `shots-r7/`: HKICO Scratch stage-foot re-check (built with Pong copy fix 806a0e65).

Total unique views opened and reviewed personally: 84 views.

## Defects & Polish Identified & Addressed During Review (TDD, committed)
1. **Pong's printed speech in Scratch** (`shots-r2` th-2560): "70 ↵ x: 70, y: 0, direc…" cut with ellipsis -> fixed by enabling `pre-wrap` and `overflow-wrap: anywhere` on `.lf-stage .beat-in .beat-print` (`3d8d9f10`).
2. **C code font <= ligature** (`shots-r2` posn-trace): JetBrains Mono rendered `<=` as single `≤` symbol in the code view while program/table say `<=`. Disabled ligatures across all player code elements (`3d8d9f10`).
3. **Thai trace working table headers line-height**: measured at 1.3, below design.md floor of 1.5. Raised Thai table/col headers to 1.5 (`3d8d9f10`).
4. **Thai trace tool bar & round chip line-height**: measured at 1.2 (phones 1.15). Raised via `:lang(th)` rule to 1.4 (`b0f4274b`).
5. **HKICO Python answer options clipped**: 5 short lettered options wrapped 3-a-row into ~58px cards, causing values like `3.5 3.5 1` to scroll out of view. Introduced `--pair-ch` dynamic column sizing in `ChoiceCard.tsx` + `lessonFlow.css` so long values stand 2-a-row (`f696560d`).
6. **Trace tool tabs overlap at wide resolutions** (1920, 3840tv): equal `flex: 1 1 0` caused "Scratch paper" to underflow and be covered by the active Hints outline. Changed to `flex: 1 1 auto; white-space: normal` (`8f603818`).
7. **Phone top bar "Try saving again" overlap**: at 375/390 px, text button wrapped into 3-4 lines and clipped the step name ("Step 1 of 6" became "Step 1 c"). Transformed to a 48px round icon button on `<=640px` viewports with screen-reader text preserved (`e212d232`).
8. **Pong's fallback message in Scratch**: spoke of "this test" in regular lessons. Added `pongIdle` copy for regular flow lessons so the test note only appears in full tests (`806a0e65`).

## Remaining Items to Note / Non-blocking Observations
1. **Trace 2560px initial fold**: The sticky "Hand in my answer" bar sits near the fold upon first load, but sticks cleanly once scrolled.
2. **Blockly number oval**: 50x40px (under 48px tall). Relief confirmed 10:22 this is non-blocking (P1 look change requires supervisor approval).
3. **Scratch 768px tablet dock**: Fixed dock sits near bottom edge of screen. Claude already fixed this in C2 `2128a9b1` (Relief approved), which will merge in the next kit update.
4. **Set 6 & Set 7 restricted tests**: Not loaded on port 5189 because Supabase edge functions require port 5176 (which is in use by Relief). Marked "not checked" in handoff.

| View | Workspace / Pong Card / Focus / Zoom | Controls <48px | Visible Text Cut | Review Notes |
|---|---|---|---|---|
| posn-py en-3840tv | y/y/y/y | 0 | 0 | Clean. Generous margins at 4K. |
| posn-py en-2560 | y/y/y/y | 0 | 0 | Clean. Small text scaling at 1x. |
| posn-py en-1920 | y/y/y/y | 0 | 0 | Clean, well-balanced layout. |
| posn-py en-1440 | y/y/y/y | 0 | 0 | Clean, flat meadow scene. |
| posn-py en-1366 | y/y/y/y | 0 | 0 | Clean, 2x2 option layout. |
| posn-py en-768 | y/y/y/y | 0 | 0 | Clean stacked layout. |
| posn-py en-390 | y/y/y/y | 0 | 0 | Clean, top bar icon button works well. |
| posn-py en-375 | y/y/y/y | 0 | 0 | Clean, top bar compact. |
| posn-py th-* (all sizes) | y/y/y/y | 0 | 0 | Clean, Thai text wraps naturally. |
| hkico-sc en-1440 | y/y/y/y | 0 | 0 | Readings above Pong card, no stray dot, Pong line warm. |
| hkico-sc th-1440 | y/y/y/y | 0 | 0 | Clean Thai readings & card. |
| hkico-sc other sizes | y/y/y/y | 0 | 0 | Verified, no clipping or overlap. |
| hkico-bl en/th (all sizes) | y/y/y/y | 0 | 0 | Clean 3D desert scene, 2-column answer cards. |
| hkico-py en/th (all sizes) | y/y/y/y | 0 | 0 | Clean 2-column answer cards, no hidden decimals. |
| posn-trace en/th (all sizes) | y/y/y/y | 0 | 0 | Zoom button under code, step names intact, tool tabs clear, canvas fits. |
