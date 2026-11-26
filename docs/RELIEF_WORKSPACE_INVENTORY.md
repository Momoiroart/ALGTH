# Relief workspace inventory

## Latest recovery checkpoint

Local archives `.scratch/retirement-4rcbwo16/` contain staged/unstaged binary Git patches, HEAD identifiers and non-ignored untracked files: `claude-ck` (381), `claude-ck-design` (170), `claude-ck-template` (29). ZIP integrity, every archived file's SHA-256 against its source, and patch bytes were verified. This is not an off-machine backup or a full restore rehearsal; ignored files were not archived. The XP-once historical spec was recovered byte-for-byte to `.scratch/ck-xp-once-historical.spec.ts`; the active test is unchanged.

Removal shortlist: `C:/prototype1/.worktrees/gpt-ck-admin` only. It has no tracked edits, untracked or ignored entries, or reported submodules; branch `gpt/ck-admin-m1-m3` remains at `a899f407`. Removal still needs exact approval and a final check for active use. Hold every other checkout: the three CK archives still need ignored-file classification and restore rehearsal; `claude-base`, `gpt-g2` and `gpt-p4c` have ignored material; the other four deferred checkouts have pending changes. Nothing removed.

Evidence record only. `PLAN_NOW.md` owns the queue. Snapshot: Relief `38d4c721` before the inventory checkpoint; last recorded Tester deploy `6b084194` from `b1c19058`, not a visual pass. Relief's one-line `journey.css` change and local directories remain in place and are not part of the docs checkpoint.

| Checkout | Head | Disposition |
|---|---|---|
| prototype1 | 20017d09 | Keep master untouched |
| relief-tester | 38d4c721 | Sole active checkout |
| claude-ck-design | b2b65bb7 | Preserve: Git tracks Kit GLB and Blender master under `art/knight/hero/`; branch ref must remain. Unique untracked island GLBs, textures and rendered frames are not archived yet. Do not copy raw masters into runtime. |
| claude-ck | 1ab47a47 | Preserve: 385 status entries in prior inventory; old L2–L4 WIP overlaps the current student player. No wholesale import; untracked entries not fully classified. |
| claude-ck-template | bb1edfb4 | Preserve: modified torch evidence, untracked capture scripts and `knight/copy.test.ts` need review. |
| claude-base | 3926e4d3 | Retirement candidate only; ignored assets and session use unverified |
| gpt-ck-admin | a899f407 | Deferred; retirement candidate only, keep ref |
| gpt-g2 | da89640b | Deferred; retirement candidate only, keep ref |
| gpt-p4c | 50c7b8dd | Deferred; retirement candidate only, keep ref |
| claude-p2-b1 | 2af1cff2 | Deferred, pending changes; preserve in place |
| claude-p4c-kit | e9b26312 | Deferred, pending changes; preserve in place |
| gpt-g4 | cb5c3d65 | Deferred, pending changes; preserve in place |
| relief-ops-gate | e6ecc9d5 | Deferred, pending changes; preserve in place |

One confirmed recovery input is already in Relief history: `a4d49f3e:platform/tests/ck-student-gate.spec.ts` contains the XP-once browser regression absent at the current head. Restore it alongside captures during visual recovery, not by importing another branch.

No checkout retired, archive restore verified, or product change imported in this checkpoint. Do not remove any checkout based on this table. Next: verify recovery for the unique CK assets and check session/ignored-file status before proposing exact removals. Design hook and release gate remain unverified for this checkpoint.
