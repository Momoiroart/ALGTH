# C3 game zone: Impeccable / UI-UX Pro Max check (Claude, self)

Mode: Experience (a child plays inside the game). Target: approved C1 sheets. Head 64b8edac.

Works (measured, report.json): fixed scene per viewport, never per stage; board scales to width and height (9x5 down to
32 px tiles on a phone); dock always the same buttons and size, 56/48 px learner targets; win card over the board with
focus moved to it and back; arrow keys + Space; parallax on move, no polling, calm branch; TH + EN from i18n; tokens only
(no raw colours in GameZone, its CSS or the kit demo); 0 overflow, 0 page errors.

UI/UX Pro Max checklist (what I checked, not a blanket pass):
- touch-target-size: C3 controls 48-56 px: checked. Shell header items 44 px: outside C3.
- keyboard-nav / focus-states: dock keys ring = surface colour on Midnight Ink (recorded in the ring test); win focus: checked.
- reduced-motion: CSS rule + test; not captured with calm mode on.
- layout-shift-avoid: scene/dock sizes equal before/after win: checked (kit, 4 views).
- color-contrast: not measured with a contrast tool this round.
- no-emoji-icons: lucide icons only: checked in source.

Open (looks): hero is Pong, not Kit (GZ4b); landscape simpler than the sheet (C4 art); one still face for every mood.
Self-score: lowest 84 (score-sheet.md). Not a look pass.
