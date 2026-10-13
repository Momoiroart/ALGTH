# B2 investigation — 13 October 2026

Source fixes: `057e6174`, `ef0344ec`, `3790a0b0` on `gpt/build-reliability`.

The intermittent native build stall is **not explained or proven fixed**. It reproduced and later stopped reproducing. No dependency, application or production configuration workaround was committed.

## Repairs and evidence

- `real-data-stack.test.mjs`: an isolated preparation test took 20,971 ms against the entire migration/function tree, exceeding its unchanged 5,000 ms limit. A bounded real filesystem fixture now checks bytes, filtering, digest order, stale-file cleanup, configuration and retained keys. All 22 tests passed in 3.08 s.
- Journey fingerprints run once per artifact instead of sharing one timeout. The SDK source classifier scan is separate from concrete key cases. All 140 affected tests passed in 12.24 s; no timeout increased.
- The bundle guard now recognizes the exact pinned React Router fallback when the minifier joins its variable declaration with a comma. The full fallback body, identifiers and uniqueness remain checked. Mutation, duplicate and actual endpoint controls remain rejected. All 31 guard tests passed.
- Final full unit suite: **282 files; 5,989 passed, 1 skipped; 188.25 s**, two workers. Command from platform: `node D:/prototype1/platform/node_modules/vitest/vitest.mjs run --maxWorkers=2`. Log: `D:/prototype1/tmp/b2-full-unit.log`.

## Stall experiment ledger

1. Sandboxed child Node spawn failed with EPERM; elevated control succeeded in 72 ms. This is a separate permission finding, not the native stall cause.
2. Application builds stalled after transforms: 2.45 s CPU after 96 s, idle event loop/native async handles, no pending instrumented JavaScript plugin hooks.
3. One Rayon thread, sixteen UV threads, disabled minification, TTY versus redirected output and worker/art graph stubs did not resolve it. Minimal two-file Vite project built in 1.07 s.
4. Native trace (`RD_LOG=napi=trace`) ended around getModuleInfo/emitFile/addWatchFile without identifying a blocking function. Diagnostic source: https://github.com/rolldown/rolldown/issues/10695 ; similarity is not evidence of the same defect.
5. Older revision 082bcf03 built in 47.65 s. Returning to current source built in 1.35 s. Restoring original cross-worktree dependency links still built in 1.69 s: this **falsifies those links as a sufficient explanation**. Correct isolated workspace links were restored.
6. The previously failing Relief worktree then built successfully too. Cache/environment timing remains only a hypothesis.

## Two synthetic production rehearsals

These are local Vite builds checked with exported `cloud-build.mjs` `bundleProblems` and `headersFor`, not the cloud-build main CLI, a deployment, a hosted gate or private environment validation.

Synthetic inputs: `VITE_SUPABASE_URL=https://abcdefghijklmnopqrst.supabase.co`, `VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_syntheticB2RehearsalOnly`; production mode. No private environment file was copied into this worktree. Temporary diagnostic overrides were cleared.

| Run | Duration | Files | build.problems |
| --- | ---: | ---: | ---: |
| 1 | 4,458 ms | 199 | 0 |
| 2 | 4,361 ms | 199 | 0 |

Both combined output SHA256: `183e531b525e8152fdd7f129e301bb1b2e68d2fedcbd042a82c6a60f25635bdf`.

Preserved local evidence: `D:/prototype1/tmp/b2-repeat-build.mjs`, `b2-repeat-build.json`, `b2-guard-verified-1/`, `b2-guard-verified-2/`, `b2-verified-1.log`, `b2-verified-2.log`, `b2-native-trace.log`. Chunk-size and Luau externalized-module warnings remain.

No browser or database checks were performed. Relief's release gate remains open. Live baseline (not this branch): http://127.0.0.1:5231/login?look=cel . Synthetic password for all roles: `LocalDemo!2026`. Student choice: `demo.student.ready`; parent/teacher/admin choice: `demo.parent.a@example.test`, `demo.teacher.a@example.test`, `demo.admin.a@example.test`. These flows were not reverified by B2; inspect ordinary login/lessons/family/teaching/operations through Relief.
