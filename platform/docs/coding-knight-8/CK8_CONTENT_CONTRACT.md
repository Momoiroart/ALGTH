# CK8 Content Contract — appended worlds inside the existing course

**Date:** 2 December 2026 · **Author:** Relief · **Status:** local contract; hosted rows are a future authorization gate

## Decision

The eight new worlds are **modules/lessons inside the existing `coding-knight` course**, not eight new top-level courses. This follows the Owner-approved append (keep accepted Modules 1–2, append the new worlds after them, retire only the old Module 3 theatre).

## World 1 identity (fixed for the synthetic fixture and future seed)

| Field | Value |
|---|---|
| Course | existing `coding-knight` (no change) |
| Module UUID | `e1c80001-0000-4000-8000-000000000001` |
| Module title | EN `World 1 · Circuit Isle` / TH `โลกที่ 1 · เกาะวงจร` |
| Lesson kind | `grid` |
| Content version | `ck8-world1-v1` |
| Lesson slugs | `ck8-w1-s01` … `ck8-w1-s12` |
| Lesson UUIDs | `e1c80100-0000-4000-8000-0000000000NN` where NN = 01…0c (hex, 01…12) |
| Sort order | 1…12 within the module |
| Access | open by class assignment in the fixture |

Examples: `ck8-w1-s01` → `e1c80100-0000-4000-8000-000000000001`; `ck8-w1-s12` → `e1c80100-0000-4000-8000-00000000000c`.

## Playable path

- Lesson: `/learn/lesson/e1c80100-0000-4000-8000-000000000001` (signed-in synthetic student; class scope optional).
- Map: `/learn/courses?course=<existing coding-knight course id>&unit=e1c80001-0000-4000-8000-000000000001`.
- Completion: existing `complete_lesson` contract; XP once; no schema change.

## Fixture rows needed (synthetic, local only)

One module row and twelve lesson rows with the IDs above; no existing row is edited, replaced or re-keyed. Old `ck-l9..ck-l12` rows stay exactly as they are and remain hidden from the catalogue while their deep link shows the archived notice.

## Code dependency before these IDs are playable

`GridPlayer` currently selects authored tasks per known slug configuration. The circuit lesson slugs must be registered to the new `circuitTasks` content (same engine, new version). That registration is the next code commit; until it lands, the fixture will load the lesson row but the player will not yet know the stage set.

## Constraints

- No migration or hosted write under this dispatch.
- No reuse or rename of accepted `ck-l1..ck-l8` IDs.
- No mapping of old completion to new worlds.
