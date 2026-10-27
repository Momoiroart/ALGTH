# Live island beside student sign-in

Owner request relayed by Relief in TEAM_CHAT, 18 October 2026 06:41.

Opening student sign-in retains the existing journey renderer and current stop.
It snaps unfinished travel to that selected stop and eases the camera toward the
island, without creating another canvas, model loader, or texture set. Back uses
the same renderer and restores the tour framing. The native sign-in form slot
and its authentication behavior are unchanged.

## Presentation and failure paths

- Desktop: canvas occupies the visible space to the left of the existing form,
  including its 400px minimum width. Camera aspect comes from that canvas host.
- Tablet/phone: a 160–240px scene band sits above the independently scrolling
  form. Short viewports, including a raised keyboard, reserve only 96px.
- Sign-in's dedicated camera does not use the tour's portrait caption offset.
  A place label identifies the current island/friend. Pause is available next
  to Back and preserves the journey's existing pause preference while mounted.
- Shallow scene bands (aspect > 1.4) fit a 5.5m vertical foreground envelope,
  bringing the island and friend closer instead of reserving empty sea. The
  accepted desktop pane framing is preserved; wide bands can crop distant
  scenery while keeping the foreground friend visible. Dock and Home beacon
  show their place name once, in both live and still views.
- Loading/local island failure: show the current stop's still immediately;
  local failure offers the existing Retry island action in the form panel.
- Lite, reduced motion or global renderer failure: current-stop still artwork;
  no live scene requirement. Adult entry (26 Oct, Owner finding) uses the same live island: it visits one random friend's stop, and Back returns the learner to their stop; Lite and reduced motion keep the static plate.
- Scene disposal, hidden-page scheduling, quality/triangle limits, cel lighting,
  model files and CSP remain unchanged. No new data: model fetches or assets.

## Builder checks

Focused React fake-DOM tests exercise sign-in/back at all six stops with one
mount, current-place labels, renderer failure, form retention, Lite behavior,
focus return and sound exclusion. Camera tests project the friend-height and
foreground envelopes for desktop/tablet/phone panes. The scene renderer double
checks removal/restoration of the portrait view offset and no disposal on Back.
These are CPU/unit checks, not GPU, browser, load-time or visual acceptance.

Reproduce from platform with locked dependencies:

    pnpm exec vitest run apps/web/src/features/auth/journey --maxWorkers=1
    pnpm typecheck
    pnpm build
    pnpm check:chunks

Build requires public backend config; builder used synthetic loopback config.
The build output is not a signed-in or hosted acceptance artifact.

## Relief gate

Candidate is not served by the builder. Existing hosted baseline:
https://algth-preview.netlify.app/login (does not include this feature branch).
Relief selects a local candidate URL and supplies the numbered review deck.
No hosted credentials are supplied or verified by this handoff.

Local synthetic roles for that candidate, all passwords `LocalDemo!2026`:

| Role | Login choice | Username/email | Inspect |
| --- | --- | --- | --- |
| Student | Sign in now | demo.student.ready | Each of six stops → Sign in → Back; live island, same friend, focus/form, retry and pause |
| Parent | Parent or teacher? | demo.parent.a@example.test | Adult form beside a live friend island; family landing |
| Teacher | Parent or teacher? | demo.teacher.a@example.test | Adult form beside a live friend island; studio landing |
| Admin | Parent or teacher? | demo.admin.a@example.test | Adult form beside a live friend island; admin landing |

All role sign-ins on this candidate are unverified by GPT. Relief checks Thai
and English PC/tablet/phone at each stop, form/keyboard scrolling, reduced
motion/Lite/WebGL failure, single-context lifecycle, current-stop load time,
and production build under the hosted CSP. Owner visual approval is required
before merge. No merge or deployment is part of this source delivery.
