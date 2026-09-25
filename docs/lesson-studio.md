# Coding inside the lesson

The nine Python lessons now include the existing Code studio directly in their lesson page. The three planning/setup lessons keep their reader and paper activities. The standalone studio remains available for larger experiments.

## Reference and design

The public guest flow at [Momoiro Luau Labs](https://momoirolualabs.netlify.app/) was inspected through **Continue as guest → Find an object**. Its lesson keeps mission instructions, prediction, hints, an editable program, output, a simulated world, checks, and recap together. That supports a short loop: understand the task, predict, edit, run, and inspect the result without leaving the lesson.

This revision adapts that arrangement to the existing Python robotics curriculum and its four themes. It does not copy the reference's Luau runtime, assets, or Roblox API. The current predict/explore/build/create/quiz sequence remains intact; running Python does not award a quiz star or automatically grade an open creation.

At widths of 1200px and above, instructions and the editor appear side by side. The editor panel stays within the viewport while the reader scrolls. Below 1200px, **Lesson** and **Code & result** controls switch the visible panel. Mission-step navigation remains available above both. Hidden mobile content is removed from the accessibility tree through CSS display, while the React component stays mounted to retain code and results.

## Interaction and storage

- **Try code here** focuses the embedded editor without changing the URL or lesson step.
- **Use worked example** and **Use challenge starter** ask before replacing the current program. The challenge control appears only for a Python creation step with a starter.
- Moving through steps preserves the current draft and result. A step change never silently loads new code over the student's work.
- **Open full studio** opens the same project. Both surfaces use the existing `momoiro.code.v1` lesson key; returning preserves the lesson step.
- Teacher-preview drafts remain temporary and isolated. The parent lesson component is keyed by lesson and mode, preventing preview state from becoming learner storage during history navigation.
- Plan-only lessons have no Python editor. Existing locks and quiz progression still apply.
- Sensor controls start collapsed inside the lesson; the simulated robot result and console stay with the editor. The full studio keeps its larger layout.

The first lesson's old statement that the website cannot run code was corrected. It now distinguishes browser simulation from physical robot execution, including the simulator's logged rather than audible sounds.

## Walnut handoff

**Copy Python** and **Copy for Walnut** put the exact current draft on the clipboard. A success message explains where to paste it; failure provides download/manual-copy alternatives. Copying does not execute code or modify lesson progress. `.py` download/import remains available.

The downloaded app was inspected without launching executables or contacting hardware. It includes a native Python editor bridge, but no supported external browser connection API was established. A local HTTP file server is not sufficient evidence of such an API. No guessed localhost ports, device commands, credentials, vendor binaries, or extracted app scripts are shipped. The vendor directory is ignored by Git. See `walnut-local-integration.md` for the exact evidence and limits.

## Source review

An independent reviewer traced `LessonPlayer.jsx` through the embedded `CodeStudio.jsx`, shared storage, step changes, mobile view changes, starter replacement, and preview remounts. No blocking state defect was found. The review identified newly added 11px captions; these were raised to the established 12px minimum in `lesson-studio.css`.

Browser execution, clipboard equality, four-theme accessibility/layout, and preserved learning flows are documented in `qa-lesson-studio.md`. The production check executes Python on `/lesson?id=hello-robot` and confirms that the URL stays on the lesson.

The preceding version (`abea6dd`) is preserved in the verified complete-history bundle `backups/20260925-before-lesson-studio/before-lesson-studio.bundle`. Browser storage and the unmodified vendor application are outside that Git-history backup.
