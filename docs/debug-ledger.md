# QA correction ledger

## Teacher preview isolation
- Reproduction: with clean progress, open second catalog lesson in teacher preview. `momoiro.progress.v1` gained `ready-to-code.started=true`, making a locked learner lesson available.
- Trace: `openLesson` wrote started unconditionally, then used current admin pathname to choose preview mode. On the lesson route that pathname condition was false, so preview Next was blocked by learner locking.
- Differential: learner progress absent before preview, present after it; direct locked learner route remained locked with clean storage. This ruled out an initially unlocked curriculum.
- Fix: explicit preview argument; omit preview progress mutation; preserve preview through Next and Back.
- Evidence: browser regression verifies preview advances and leaves learner progress untouched.

## Class curriculum selection
- Reproduction: seed a class with `course: "Unit 2"`, select it; unit control appeared to show Unit 2 but cards stayed on Unit 1.
- Trace: restricting dropdown options did not change React `unit` state. The old handler only updated classId and a notice.
- Differential: manual unit selection did change cards, ruling out the lesson dataset/filter itself. A first exact-text replacement missed a Unicode apostrophe; source inspection caught this instead of accepting the attempted patch as a fix.
- Fix: class change sets assigned unit and resets lesson filter. Assigned-unit effect also keeps browser-history navigation consistent.
- Evidence: scoped-class browser test checks both dropdown options and rendered lesson title.

## Accessibility and layout
- Keyboard audit found horizontally scrollable admin tables needed labeled focusable regions; added them.
- CSS audit and rendered screenshots confirmed captions below the brand's 11px floor; raised them and bundled fonts locally.
- Mobile keyboard audit found transformed closed navigation remained focusable; hidden navigation is now invisible to focus, with Escape handling for the open menu.
- Enlarged mobile hero captions overlapped the robot; mobile hero labels/art/captions now use normal flow.
- Defensive tests cover invalid unit URLs and negative saved lesson step values.

Final executable results and any remaining limits are recorded separately in `qa-report.md`.

## Kids revision: mobile code scrolling
- Reproduced the mobile code issue at 375px on `hello-robot`, step 2: axe reported `scrollable-region-focusable` for `pre`.
- The code area intentionally scrolls long lines; its lack of focusability prevented keyboard scrolling. Other content and the page itself fit the viewport.
- Added a named focusable code region with an inset light focus outline. This preserves code formatting and gives keyboard users access to the horizontal scroll.
- The final lesson QA report records the regression result.
