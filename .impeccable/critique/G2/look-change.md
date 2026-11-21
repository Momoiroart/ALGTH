# G2 Look Changes (Old vs Base Template)

| Feature | Old Build | New Build (G2 on Base Template) | Disposition |
|---|---|---|---|
| Lesson Layout (POSN Python) | Split card layout with old 4-part box (`lesson-card`), separate bar title, and disconnected stage | Clean 3-zone `LessonWorkspace` (Trace, Task, Stage) matching HKICO base template; `data-flow="true"` | Keep New |
| Task Card | 4-part boilerplate (`You have`, `Done when`, `Check`, `You'll learn`) taking up vertical space | Dropped 4-part boilerplate everywhere (Rule 18 / Owner 20 Nov); `TaskBrief` with prompt goal and real problem instructions only | Keep New |
| Stage Zone Footer | Plain verdict box or no guide avatar under stage | Claude's `FaceCard` kit piece under the stage: avatar portrait, name, reactive mood (right/wrong/idle), small hint, and step tick/cross marks | Keep New |
| Focus Mode | No way to hide game stage; choices competed for height | `FocusToggle` in ActionDock ("Focus" / "Show the game"): hides stage zone, allows trace and task to fill full width | Keep New |
| Tap-to-Zoom Code | Static `<ol>` code block with no zoom affordance | `CodeView` supports `ZoomViewer` with full-screen dialog, trapped focus, Esc/Close, and return-of-focus | Keep New |
| Scored Tests (Set 6 & Set 7) | Static overview with no guide presence | Pong FaceCard integrated with real test state: step tick/cross marks accurately reflect locked right/wrong answers | Keep New |
| Primary Action Button | Floating or varied button placement | Fixed `ActionDock` with consistent single primary action (Check my answer, Run code, Next step) in same location on every step | Keep New |
