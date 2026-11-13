# P1 · HKICO lesson (3-zone workspace) · Impeccable critique + UI/UX Pro Max checklist (Claude, 2026-11-14, P1 fixes)

Design file: `design.md` "Lantern Isles" (hook on in this worktree, reads Lantern Isles; it reported no issues on any edit in this round). Mode: Operate (a learner doing a task), with the Stage zone as the Experience part.
Target: PLAN_NOW P1, `docs/plan/pictures/mock/t1-lesson.png` (PC) and `docs/plan/pictures/mock/t1-lesson-phone.png` (phone). Lesson used: HKICO Py1 L1 "Variables: set, change and print" (Blockly), student `demo.student.ready`.
Captures: `capture/capture.mjs` (Fix step, 5 sizes × TH/EN), `capture/capture-guess.mjs` (Guess step, looked back at from the lesson bar, 5 sizes × TH/EN), `capture/probe*.mjs` (single measures used while fixing). Numbers in `capture/shots/measure.json` (Fix) and `capture/shots/measure-guess.json` (Guess). The captures never press Run, Check, Next, an answer or Start from the beginning, so they leave no data behind.

## What the target asks
Three zones side by side on PC (Line-by-line trace | Your task | 3D stage), one row each on phone in that order. A top bar with Exit, the island badge, numbered step dots with the current one marked, Saved, and Next lesson. The task card says Do / Have / Done when / Check / Learn. The answer cards and the buttons sit under the task. The trace zone keeps Back / Step / Reset at its foot. The stage is live 3D with Pong.

## Critique (what changed in this round and what is still off)
1. **No page scroll on PC.** The Guess step grew the page past the screen: an absolutely placed piece in the zone body measured against the page. The zone body is now its containing block (`.kit-zone-body { position: relative }`, kit test). Measured: document height = screen height at 1920, 1440 and 1366, TH and EN, both steps.
2. **The heading names the step as its dot does.** The dot said "Guess" while the heading said "Predict" ("แก้" vs "แก้บั๊ก" in Thai). The heading now takes the dot's name (Guess / ทาย, Fix / แก้). The phone counter reads "Step 1 of 6 · Guess" / "ขั้นที่ 1 จาก 6 · ทาย" and "Step 4 of 6 · Fix" / "ขั้นที่ 4 จาก 6 · แก้" (test + measure).
3. **"No points" on the count line.** A guess said "no points, just a guess" as a loose line under the story. It now sits on the count line: "Question 1 of 8 · no points, just a guess" / "ข้อ 1 จาก 8 · ไม่คิดคะแนน ทายเล่น ๆ" (test).
4. **The trace zone before the first run.** At 1920 the trace column stood about 700 px empty under See it run. From 1280 px it now shows a dashed panel with a Play mark: "Press "See it run" to watch it run one step at a time. Each box shows what it holds." (TH: "กด "ดูโปรแกรมทำงาน" แล้วดูโปรแกรมทำงานไปทีละขั้น กล่องแต่ละใบจะบอกว่าเก็บค่าอะไรไว้"). It is hidden on stacked screens, where the button sits just above the task (768 and 375 pictures checked). It shows only while See it run is offered and nothing has run (test).
5. **Earlier fixes in this round** (all in the pictures): the top bar dots show only the current step's name; a 48 px More popover; a 2-row dock; the bottom dock pinned below 1280; the dev footer hidden from 1280; the workspace and top bar capped at 1880 px; the trail's own count hidden (one counter per screen); the canvas fills its frame; the verdict sits above the Boxes; a taller stage foot so the result, the replay and the run line show whole at 1440 and 1366; the replay's three buttons on one row.
6. **Still off (scored in the sheet).**
   - Next lesson sits in the verdict sidebar, not the top bar (Owner 28 Oct).
   - The lesson has 6 dots; the mock shows 4.
   - The task card is the kit TaskBrief (What to do + a 2 × 2 grid + "Show the steps"), not the mock's five chip rows.
   - The canvas is smaller than the mock's on Fix: 359 × 306 at 1440, against about 440 × 450.
   - The trace column still has about 500 px of paper under the waiting panel at 1920.
   - At 1366 TH the lesson bar shows the current dot as "1" without its name.
   - Blockly cuts long blocks at 1440 and 1366; the workspace scrolls sideways.
   - The hint tabs are cut at the trace zone's scroll edge at 1440.
   - The verdict line leaves "8." alone on its last line at 1440 and 1366 EN.
   - On a looked-back Guess step the dock offers "Answer again" / "Go to the next step".
   - At 768 the step name is the h2 token, smaller than the PC one.

## UI/UX Pro Max checklist (priority 1-8)
- **Accessibility: PASS (measured).**
  - The heading is focusable and named.
  - The waiting panel's Play mark is aria-hidden, and its words name the button.
  - A keyboard user sees the focus ring; the Fix pictures show the ink ring on the heading because the capture closes the tour with Escape. A mouse user sees no ring. Not a defect.
- **Touch: PASS (measured).** Targets under 48 px: 0 in all 20 views. Step dots are 48 × 48 (the current one 85 × 48).
- **Performance: PASS.** WebGL canvas present in every view (`gl` in the measures). No new assets.
- **Style: PASS.** Tokens only (`--color-border`, `--color-muted`, `--color-primary`, `--radius-card`). lucide `Play` at stroke 2.25. No nested card: the panel is a dashed outline, not a card.
- **Layout: PASS (measured).** Sideways scroll 0 in every view. No page scroll at 1920, 1440 or 1366. Phones and tablets scroll the zones in the mock's order: trace, task, stage.
- **Type and colour: PASS (measured).**
  - Words are 16 px and up.
  - The 14.4 px reading is Blockly's SVG text, scaled to about 19 px on screen.
  - Thai body line height comes from the `--leading-body` token.
- **Motion: not changed this round.** Stepper 420 ms elastic and calm mode are kit, tested in `lessonShell.test.ts`.
- **Forms / feedback: PASS.** One main button per dock. The verdict says Right! with a reason. Wrong answers keep the Boxes and the run line.
- **Not checked:**
  - a motion clip of the stepper;
  - the dark theme;
  - the finished-lesson tray with Next lesson (it needs a real finish, which writes data);
  - a Check on a wrong answer (it writes data).

## Craft tool output
None this round: no new picture, 3D or sound asset. The stage keeps the gated Pong desert scene.

## Kit pieces used
LessonWorkspace, ZonePanel, LessonTopBar, LessonStepper, StepHeading, TaskBrief, StageFrame, ActionDock / DockButton, SideTray, SaveState, IslandBadge.
