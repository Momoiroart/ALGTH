# S7 guided introduction

Owner 10 October 11:12 approved an introduction that highlights the current page, with Next and Skip. This app-level implementation uses CLAUDE's exact `de64bf51` lesson anchors; no course or SDK source is changed.

## Behaviour

- Authenticated pages have a labelled 44px question-mark button. Lessons put it in the lesson header. Navigation, heading and page instructions cover the other pages in Thai and English. Staff and family guides open manually; they never auto-start or play learner sounds.
- A learner's first home/module visit offers a short introduction. Once Skip, Escape or Ready is used, only a seen bit is saved per learner/module. Blocked storage falls back to this session. Starting to work before the introduction is ready suppresses its automatic opening.
- POSN highlights game, code, working table, tools and answer, using visible `data-tour` anchors only. Hidden/inert phone clones are excluded. The guide never opens a tab, reads an input value, reveals an answer or submits/saves a record.
- Next/Back focus the next guide action. Skip/Escape/Ready return to the first empty table cell, the opening control, or the page heading. Moving focus or tapping outside dismisses the non-modal guide without taking focus back. Navigation/account changes dismiss it.
- Position and highlight follow element/visual-viewport resizing and scrolling. The card stays within narrow or keyboard-reduced viewports and scrolls internally when necessary. Lite mode is flat; the tour has no animation. Shared S3 focus rings remain authoritative.

## Extension

HKICO, Python, POSN practicals and Algorithmics can use the same anchor contract. Without specialised anchors, the course wrapper provides a safe generic page guide; Luau currently uses this fallback, not a game-specific walkthrough. Course owners add anchors and module-specific copy when a richer introduction is approved. Existing player files are untouched by GPT.

## Builder checks and Relief handoff

`pageTourModel.test.ts` covers per-user/module persistence, blocked-storage fallback, Thai/English copy, page context and bounded geometry. `PageTour.test.ts` exercises the React flow, focus, missing anchors, first-input privacy, skip/reopen, outside dismissal, early activity and manual adult guides with a synthetic DOM. These are unit checks, not browser or assistive-technology acceptance.

Relief owns browser/e2e, the standard numbered review deck, and any database setup. Inspect fresh/repeat learner/module visits; manual question mark; Next/Back/Skip/Escape; first-empty focus; untouched values/records; user switching on a shared PC; all visible anchors exactly once; no clone/answer leak; PC/tablet/phone Thai/English; scrolling, keyboard visual viewport, reduced motion/lite and quiet adult roles. Check generic Luau fallback separately. S2 audio and Make it yours have separate pending review returns; this tour is not evidence of their acceptance.

Source remains on `gpt/lantern-s7`; no master source merge or deployment is authorised by this handoff.
