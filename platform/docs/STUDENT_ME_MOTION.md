# Student Me and saved-reward motion

Candidate branch: `gpt/student-me-motion`, based on chart `c381a087` (includes lobby and login `5ddbcb95`).

The existing wardrobe now opens on outfit settings, offers direct buttons for every section, previews choices immediately and saves the whole draft with one existing server call. Save stays on the current section. Undo restores the saved profile; rejected saves keep the draft. First-sign-in onboarding retains its sequential steps and redirect.

Learner loading/empty/error states use original Wun art and static page shapes, with actual translated status and Retry. They do not simulate progress. Saved-result motion lasts at most 900ms; repeat submissions/remounts and historical badges remain still. A session-only bounded identity set distinguishes new badges and existing XP-based place thresholds without writing rewards. Lite/reduced motion is static. Avatar art, lesson correctness, pay, access and reward RPCs are unchanged.

## Builder verification

- Seven affected Vitest files: 59/59 pass, including real React DOM doubles for direct EN/TH wardrobe/save/retry and StrictMode/timer/calm/remount reward lifecycles.
- Typecheck and production build: exit 0, synthetic local-only build configuration.
- Lesson chunk isolation: pass, 37 POSN trace chunks below 640KB.
- Impeccable detect on changed UI files: exit 0, no findings.
- Recovery CSS guard initially rejected new generic disabled/focus rules; redundant rules removed so the existing global accessible focus treatment is reused. Final recovery tests pass unchanged.
- No full-suite repeat, native browser, role sign-in, GPU, DB/e2e or review deck run by GPT. DOM doubles do not verify layout, speech timing or physical input.

## Relief handoff

This candidate has no builder server. Current `http://127.0.0.1:5230/login` serves the separately approved login, not this Me/chart/lobby stack. Relief must serve the exact frozen candidate and publish its URL before an Owner try. Port5229 serves a separate Train gate with the older graybox login; do not use it to judge this candidate's login/model completeness.

All accounts below are local synthetic, password **LocalDemo!2026**:

| Role | Login choice | Username/email | Inspect |
| --- | --- | --- | --- |
| Student | Student → Sign in now | demo.student.ready | Direct wardrobe sections, live preview, one Save, Undo/retry, fresh versus old rewards; calm/Lite; selected-class Home |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | Family/calendar unaffected |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | Studio unaffected |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | Operations unaffected |

Role flows are unverified on this candidate. Relief owns the accepted numbered EN/TH PC/tablet/phone deck, accessibility and native focus checks, account switching and fresh saved award verification. Do not reset or alter the shared DB outside Relief's window. New Owner login blackout/model/character feedback is a separate return; this handoff does not claim it fixed.
