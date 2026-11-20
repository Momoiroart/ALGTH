# C2 Base Template Pieces — Impeccable Critique & Tool Proof (Claude, 20 Nov 2026)

Branch: `claude/c2-base-template` (worktree `.worktrees/claude-base`)
Design file: `design.md` (Algorithmics Thailand Lantern Isles)
Live preview URL: `http://127.0.0.1:5199` (Vite preview of `apps/web/dist`)
Accounts: `demo.student.ready` / `LocalDemo!2026`

## What was built & verified:
1. **T1 Stage Zone Uncut (Owner 20 Nov 20:43 request #1):**
   - The 3D desert game canvas now fills 100% of the stage zone width at exact 4:3 ratio (`.hkico-bare` with `[data-fit]`).
   - The old 2-line story paragraph and title were removed from inside the canvas and moved to Pong's line in the stage foot.
   - Stage coordinates are in a slim row inside the frame under the picture.
   - Measured cut: `0px` bottom, `0px` right across all 6 viewports (2560 down to 375).
2. **T2 Pong FaceCard Everywhere (Owner 20 Nov):**
   - Pong's `FaceCard` renders in the stage foot with:
     - Avatar: Pong portrait (`PONG_PORTRAIT`, 56×56 px circle).
     - Name: `f.pongName` ("Pong the sand seal" / "ป๋อง แมวน้ำทราย").
     - Line: Current prompt / mission / test note.
     - Mood: Reactive (right, wrong, look, idle) with calm motion fallback.
     - Hint: Small hint (`step.hint`) rendered as `kit-face-hint`.
     - Ticks: Step ticks (green tick, red cross, open circle) with accessible labels (`Step 1: right`, etc.).
3. **T3 Cut 4-Part Task Block (Owner 20 Nov rule 18 & request #2):**
   - Dropped the `TaskParts` (You have / Done when / Check / You'll learn) block from `PyStepsPlayer` and tests.
   - Task card now shows lesson content + hint only.
4. **T4 Focus Button (Owner 20 Nov):**
   - Built `@algorithmics/ui` `FocusToggle` component: 48 px learner button in dock.
   - In focused mode (`LessonWorkspace data-focused`), the stage zone is hidden, and Trace + Task fill the entire page width.
   - The button flips to "Show the game" with clear way back.
5. **T5 Tap-to-Zoom Viewer (Owner 20 Nov):**
   - Built `@algorithmics/ui` `ZoomViewer` component (`lessonZoom.tsx`, `lessonZoom.css`).
   - Wrapped `QuestionMedia` (all reference images) and `CodeBlock` (long code blocks).
   - Tapping opens accessible full-screen modal with Esc, backdrop click, or Close button to dismiss and return focus to trigger.
6. **Dev Blog Link (Relief 21:00 REQUEST):**
   - Controlled by `VITE_DEVBLOG_URL=https://blog--algth-devblog.netlify.app`.
   - Added allowlist in `backend-config.ts` (assertSafeBrowserEnv).
   - Rendered on Login page (under form) and Student Lobby (footer) at 48 px target.

## UI/UX Pro Max Pre-Delivery Checklist
- Touch targets: All buttons (FocusToggle, ZoomViewer trigger, close, dev blog) >= 48 px.
- Contrast: WCAG AA >= 4.5:1 on text, >= 3:1 on large text/icons.
- No horizontal scroll: `overflowX = 0` on all viewports.
- Thai line height: >= 1.5 body, >= 1.35 headings; phrase wrapping via `Phrases`.
- Focus management: ZoomViewer traps focus inside dialog, restores focus to trigger on close; FocusToggle maintains visible 3 px focus ring.
- Reduced motion: `@media (prefers-reduced-motion: reduce)` and `:root[data-motion=calm]` eliminate zoom scale, focus transitions, and face bounces.

## Kit Pieces Used:
- `LessonWorkspace`, `StageFrame`, `FaceCard`, `FocusToggle`, `ZoomViewer`, `ActionDock`, `DockButton`, `LessonStepper`, `LessonTopBar`, `SaveState`, `IslandBadge`.
