# C4 browser evidence scope and authenticated-shell prerequisite

Updated 2026-11-23 10:20 Bangkok · Candidate branch `claude/c4-ck-module1`, source baseline HEAD `f0c38667`; all candidate edits remain uncommitted.

## What was run

- Vite candidate on `http://127.0.0.1:5198/kit.html?p=c4l1|c4a|c4b|c4c|c4d&lang=en|th`.
- `kitPage.tsx` mounts the actual `gridPlayer.Player` for CK levels, passing no-op `onProgress`, `onPredict`, `onHint`, `onNoteChange`, `onRun`, and `onComplete` callbacks. The route does not enter `LessonPage` or call Supabase; it produces no persisted lesson/session progress.
- L1's actual 12-stage `gridPlayer.Player` was driven in English and Thai at 1440×900 and 390×844. The runner calls the game's imported `readBoard`/`startState`/`tap` pure functions to compute valid routes, then sends those inputs to the rendered player. Stage 6 lights the lantern and reveals the hidden path (1/1); Stage 12 completes with two of four lanterns lit. No page errors. Outputs: `shots/c4-l1-l3/l1-final-report.json` and `c4l1-*-stage6-*` / `c4l1-*-stage12-*` images.
- L2 successful `right,right,plant` and wrong-action recovery; L3 successful `right,torch` and no-adjacent-crab recovery, each EN/TH at 1440×900 and 390×844, plus calm/reduced-motion screenshots. Report `shots/c4-l1-l3/final-report.json`.
- L4/L5 visual evidence is a cropped kit piece, not the full product shell. Earlier measurements show correct warm desert world and separate cave obstacle, and phone paging works. The current matrix screenshots have not all been personally opened and therefore are not gate-scored.

## Why full shell/TV evidence is not available on this no-save route

`LessonPage` is not a standalone visual wrapper: it reads `lessonId` and auth session from the router/AuthProvider, queries the backend for the lesson row, lesson_progress, prediction and notebook note, then selects a player module from the returned lesson `kind`/`slug`. `SavedLesson` also binds progress, prediction, hint, run, completion and lesson-navigation RPC callbacks. The no-save kit component deliberately lacks those providers/data and only mounts the player.

To prove the full shell without unsafe fake auth or data writes, the remaining prerequisite is an explicit no-save full-shell harness that supplies a synthetic signed-in user context, a synthetic `SavedState`/lesson slug/version, and stubs the completion/progress RPC boundary while mounting `SavedLesson`/`LessonPage` with the real shell/topbar. This is a new harness surface and is not present in the current branch. Alternatively, Relief would need to authorize a disposable synthetic lesson/session through its controlled DB window; none was used here. TV/full-display evidence would additionally need a defined TV viewport/scale target and the full-shell harness.

This does not mean the shared DB is inherently necessary for a UI render; it means the current kit route cannot represent the full shell and the app's route contract expects authenticated lesson data. No shared DB/Preview access, auth bypass, or fake real-account state was used. M1 is not GREEN; full-shell/TV, opening every target/live matrix picture, independent Relief gate, and Owner gate remain separate open items.
