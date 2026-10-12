# Login journey: staged authored environments

13 October 2026 Â· R12 implementation; guest device-emulation review passed. Physical-device acceptance remains pending.

The persistent boat and traveller load once. The initial island is the dock. Each destination fetches its own complete environment and cast from `models.ts` / `STOP_MODELS`; the lobby keeps its existing `loadModels` subset API. The all-model loader remains for offline inspection only, not the live login route.

During departure, only compressed destination files are prefetched. Once the outgoing island is outside its encounter range, its animation controller, scene clones, materials, skeletons and instance buffers are detached/disposed, then the loader releases original geometry/textures and closes decoded images. Only then may the destination decode. One serial parse queue prevents two non-abortable parsers overlapping after a rapid destination change. Generation checks reject and dispose late results. One active island plus the boat/traveller is retained; returning to an island uses the browser HTTP cache and decodes it again, without an unbounded decoded cache.

The boat continues while loading. At an unavailable stop, its existing illustration stays visible with bilingual loading or failure text. A 20-second local timeout cancels the pending request; retry affects that island alone. Run waits for the scene to be ready. Map, Previous/Next and the immediate sign-in form stay available. A first core failure or context loss uses the existing full still-journey fallback. Arrival sound waits for both a painted destination and arrival; beginning a fetch is not an arrival. Reduced-motion and Lite routes still use pictures without importing the renderer.

## Transfer accounting

The R12 pilot replaces the historical **3.5 MiB complete transfer** allowance with two explicit checks. The former limit had only 10,070 bytes left before the authored garden and omitted the map/sign-in image sets. More detail cannot fit that limit through a load-order rename. These are local implementation budgets, not paid-credit allowances or performance acceptance.

| Ledger | Measured bytes | Limit |
|---|---:|---:|
| Initial dock + boat + traveller, immediate dock map, all revised friend stills, decoder/JS reserve | 1,804,632 | 2.5 MiB |
| All 15 active model files | 2,640,552 | Included below |
| Revised friend stills | 45,348 | Included below |
| All six legacy map plates plus authored garden still (conservative) | 339,632 | Included below |
| All four sign-in plates | 468,370 | Included below |
| Basis JS/WASM + 800 KiB renderer/application reserve | 1,404,062 | Included below |
| Complete optional tour, including all those images | 4,897,964 | 5 MiB |

Current authored garden delivery is `assets/island-world-r12/garden.glb`, 498,348 bytes, SHA256 `11e6d125732f8f8a90a2b9779d7bb261edf49f13724527a746715c7f4c843a74`. The other five environments still use R11 `props-r3`; staged loading is not a claim that their authored replacements are finished. No new generation or paid upload is part of this change.

`scripts/art/characters-r2/assets.test.mjs` reads the same `MODEL_FILES` inventory used by the runtime resolver and all delivered fallback-image folders. It asserts both the initial and full ledger. The 800 KiB is a conservative reserved amount, not a measured production chunk-size assertion. Production build/network evidence must still verify it. Browser cache may reduce repeat transfer but is not subtracted from either cold ledger. Importing a URL does not fetch its GLB.

An **8 MiB future complete-tour allocation** was discussed for six environments averaging roughly 600 KiB. It is a design envelope, **not** an enabled test cap, delivery commitment or acceptance. Each replacement must rerun actual inventory and per-stop memory/geometry checks. The 5 MiB pilot check remains enforced until that measured rollout is approved internally.

## Residency and limits

- One stop's compressed look-ahead is capped at 2 MiB. Initial core loading has a separate one-time read; no other destination is decoded ahead. Cancel and timeout immediately empty the pending payload array, including jobs waiting behind the serial decoder. Late network responses are discarded after cancellation, and partial read failures clear earlier responses. The one buffer already inside a non-abortable parser remains valid until that parser settles; its stale decoded result is then disposed. This is a bounded parser limitation, not a claim of immediate decoder-worker termination.
- Existing 24 MiB conservative texture residency is unchanged. Measurement uses unique images at RGBA plus full mipmaps, with 256 KiB reserved for effects and cloned skeleton/bone textures. The train cast makes its texture allocation tighter than the garden's; do not assign every island two 1024px atlases automatically.
- A 32 MiB decoded render-payload guard counts unique geometry/morph/index array buffers, skeleton matrices, animation arrays and the conservative texture estimate. It is **not** total JavaScript, parser-cache, decoder-worker, render-target or driver-process memory. Compressed GLB/parser buffers and runtime overhead still exist; profile those on real devices before acceptance.
- Low stays below 60k triangles / 60 calls; medium below 120k / 90. Only the active environment renders. A renderer-double test counts the real route scaffolding, including three simultaneous pointer ripples: Train's maximum is 4,106 triangles. A 4,500 per-stop conservative reserve replaces the historical blanket 5,000 that included mutually exclusive scenery. The five-car train now remains visible in the actual-asset test (previously that test hid the completed train); Low's GLBs plus this reserve total 59,977, leaving 23 triangles under that conservative ceiling. No model, carriage or interactive content is removed. The margin is tight: future detailed Train art must be checked against this full five-car case. Browser draw-call/GPU behavior is still a review gate.

Tests cover old traveller/planting/train timings, per-stop disposal, delayed non-abortable parser completion, superseded fetches, retries, timeouts, release-before-activation, budget rejection and form/navigation shell behavior. No browser, database, real-account or physical-device verification is implied by these unit tests.

Local preview for the later review: `http://127.0.0.1:5231/login` (must be rebuilt to contain this source). LOCAL SYNTHETIC accounts, all password `LocalDemo!2026`: Student â†’ Sign in now â†’ `demo.student.ready`; Parent, teacher or admin â†’ `demo.parent.a@example.test`, `demo.teacher.a@example.test`, `demo.admin.a@example.test`. Inspect slow/failing island requests, fast map changes, return trips, planting/Tao pause/replay and sign-in while loading. Actual authentication and the three adult flows remain unverified by this unit-only task.

## Guest pilot review, 13 October

The closed-volume canopy and matching still/sign-in pictures are delivered in source `7e5099ef`. The built/served index SHA256 is `020ee781b787376ab88953aa476b066009d4a67973fbcacf799f1bd79d7be6c5`. The accepted numbered harness recorded six EN/TH desktop/tablet/phone guest tours plus one desktop simulated-503/retry/rapid-navigation case: **7 passed**, 32 viewport pictures and six real-time videos. Account APIs were blocked. This verifies the guest pilot, not all-role authentication, persistence, RLS, physical-device performance or the remaining authored environments.

Evidence: `review/2026-10-13_journey-staging-r12/candidate/index.html`, `motion.html`, `accounts.html`, and `verification.json` in the canonical checkout. The earlier `first-look` pack is superseded for the garden canopy; preserve it as diagnostic history. Reproduce using `playwright.journey-r12.config.ts`, then `node scripts/review/verify-journey-r12.mjs <pack-folder>` against the same built candidate.
