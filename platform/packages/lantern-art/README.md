# Shared Lantern artwork

`@algorithmics/lantern-art` contains the original SVG masters approved by the Owner on 10 October (S4 `d12d28ed`, full-package approval relayed at 14:53). React is its only dependency. It knows no account, avatar preferences, lesson, correctness, trace, backend or animation state.

Exports:

| Export | Use |
| --- | --- |
| `FriendArt` | `{ friend, pose?, label?, className? }`; friends `wun`, `young`, `mok`, `tumtum`, `tao`; poses `idle`, `fits`, `look`, `retreat`, `away` |
| `LanternMark` | `{ label?, size? }`; original brand lantern |
| `PlaceFriend` | SVG-positioned friend `{ friend, x, y, size, pose? }` for static compositions |
| `Tree` | Original SVG backdrop piece `{ x, y, scale? }` |
| `IslandArt` | `{ island, mobile?, label, explorer?, showActors? }`; complete static composition with an optional caller-owned React explorer slot |
| `IslandBackdrop` | `{ island, mobile?, label }`; approved still composition without characters/explorer |
| `Friend`, `Pose`, `Island`, `IslandArtProps` | TypeScript contracts |

An omitted explorer draws no substitute identity. The app supplies its existing `Avatar` with `bare` and `decorative`, at a 200-unit viewBox. `apps/web/src/features/lantern/art.tsx` is the compatibility adapter for the original art sheet's `kind` prop; courses import the shared package directly. Course owners add their own workspace dependency and pass the app explorer through their approved component slot. GPT does not change course/SDK/stage files.

The island compositions are **static artwork**. Blank carriage/mushroom counts and the empty soil texture are composition samples, never a lesson's written row count or progress. Live scenes use their existing scene model for meaningful actors/plots/counts; `FriendArt` and `Tree` can be placed in scene-owned wrappers. This extraction does not change correctness, tracking, rewards, pay or motion. HKICO, Python, POSN practicals and Algorithmics can reuse it without importing another course.

Supply `label` only when the mark/character itself needs a text alternative; unlabelled copies are decorative. Island images require a caller-provided label. No SVG is a control; interactive wrappers need their own accessible name and state. Unique React IDs isolate gradients when characters repeat.

`src/approved-masters.json` records source fingerprints of the unchanged S4 character/mark/tree functions and the complete `IslandArt` scenery composition. The scenery fingerprint comes from the shared extraction `70d9ae12`, approved by Relief at 16:03 with a zero-pixel difference from S4; its explorer-slot API is part of that extraction. The test requires scenery coverage explicitly so removing its manifest entry cannot silently bypass the guard. Update fingerprints only with a concrete approved art revision, never to silence a failure. Unit tests also check slot isolation, actor-free scenery, local IDs, accessibility and dependency boundaries. The app's copied S4 tests retain zero-row soil and all human/robot/alien compositions.

The original static art sheet is reproduced with `pnpm --filter @algorithmics/web exec vite build --config vite.art.config.ts`; normal application builds do not import it. Its separate entry loads Mitr only for the approved side-by-side comparison. It remains a reference surface, not a replacement for Relief's numbered review deck. Builder tests/builds do not establish visual/device/motion acceptance; Relief owns those gates.
