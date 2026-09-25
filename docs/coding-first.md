# Coding-first learning path

User request: back up the finished platform and begin with coding instead of connection setup.

## Backup

Before changing any project file, created `backups/20260925-145135-before-coding-first/` from clean commit `c41d59cb6d0c401fad449e80d8de7b0756a40dff`:

- `project.zip`: all 38 tracked files, including the source PDFs and Markdown specs.
- `history.bundle`: complete Git history, verified with `git bundle verify`.
- `manifest.json`: SHA-256 hashes, sizes, and baseline commit.
- `RESTORE.md`: restore with or without Git history; reinstall dependencies with `npm ci`.

The ZIP passed integrity and tracked-file coverage checks. This is a local project backup; browser storage and generated artifacts are excluded.

## Learning sequence

Chapter 1 is now **Your first code**:

1. Say hello, robot
2. Light up your code
3. Meet your Buggy
4. Ready, set, connect

Chapters 2 and 3 remain in their existing order. The first screen shows `display("heart")` and a prediction prompt. It explicitly says no robot connection is required for that activity. The connection guide still precedes physical movement content. Classroom cards, the learning path, teacher previews, hero entry, and Next lesson use the same ordered lesson data.

Existing lesson IDs, all code examples, source references, quiz answers, and step indices remain unchanged. Saved progress, notes, and activity responses retain their keys. Completed lessons remain accessible even if an older record lacks a started flag. Reordering does not grant completion, stars, or quiz credit.

The website remains a guided reading and prediction prototype. It does not execute Python or connect to hardware.

## Validation

Production build passed (`npm run build`). Full Chromium regression passed 52/52 tests in 44.1 seconds, including new-first-lesson entry, next-lesson unlocking, existing saved-work preservation, and the existing theme/accessibility suite. The first lesson was visually inspected at desktop and 375px mobile. See [coding-first QA](qa-coding-first.md) for scope and limits.
