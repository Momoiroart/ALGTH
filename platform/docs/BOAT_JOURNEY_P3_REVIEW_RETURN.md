# Login P3 review return

Branch `gpt/login-p3-review-return`, based on frozen `669e0422`. This is the
return for Relief's 11 October 22:58 review, separate from lobby `b3e56092`.

The journey adds learner sound scope only after explicit sound opt-in. The
trusted click commits that scope before unlocking audio, including a previously
saved mute. Quiet boarding leaves the device preference alone. Mute, pause,
the credential form, adult choice and unmount stop or gate cues. No audio
API receives credentials. The shared engine retains its role and trusted-input
checks; the new unlock entry point uses those same checks.

Run and the count limits use guarded `aria-disabled` controls, keeping their
focused DOM nodes in the dialog. Running has a translated label; unavailable
controls have a dashed border, retaining their contrast and focus ring.

Lite has six station articles and four additional Meet buttons. The fourth
article's first button selects station 3. Relief's old selector counted every
button, then clicked button 3 (Garden, station 2). The secondary controls stay.

Hoops now have a nominal 75 degrees/second cap, below the approved 90 ceiling.
The observation hook keeps six decimal places. A renderer-double regression
with independently offset sample clocks reproduced 90.22 degrees/second on
the old hook, and passes on the return. It does **not** reproduce or explain
the exact 97–98 browser measurement; Relief must repeat that measurement.

## Builder validation

Baseline regressions failed on real sound scope and native-disabled demo
controls. The scene regression also failed before the cap change. Final affected
checks: 22 files, 299 tests passed (auth/journey, real sound engine, saved device
preferences and style guards). Full frozen-source regression: 237 files,
5,601 passed and one skipped. A TypeScript error in the new test's inferred
dataset type was corrected. An overly broad button style reached the existing
retry-control guard; the style now targets the demo control's own class, and the
unchanged guard passes. Typecheck, production build and chunk isolation pass;
static Impeccable scan reports no findings. No database/browser/e2e/deck run
by GPT; native focus, audible output, Safari activation, GPU loading and memory
remain Relief gates. No new assets, dependencies, paid calls or auth changes.

## Live review

Guarded local source candidate: **http://127.0.0.1:5261/login**. HTTP200 checked.
Old login5251 and lobby5260 remain frozen. The compilation-only production build
uses synthetic public configuration; it is not a hosted release artifact.
All accounts are local synthetic, password **LocalDemo!2026** for each.
Role sign-ins on this return are **unverified** until Relief checks them.

| Role | Login choice | Identifier | Inspect |
| --- | --- | --- | --- |
| Student | Student → Sign in now | demo.student.ready | Quiet default, saved-mute opt-in, sound off/pause, six Lite stations, focused Run/count limits and Escape; then learner entry. |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | Immediate silent form; family/calendar redirect. |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | Immediate silent form; studio redirect. |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | Immediate silent form; operations redirect. |

Relief: rerun affected sound/focus/Lite/hoop steps plus load and five-entry step08
in the accepted EN/TH PC/tablet/phone deck. Preserve progress and respect DB
windows. Integrate this return with the separate lobby delta only through your
gate; teacher preview still needs final Train, combined freeze/rehearsal and
the Owner's upload. No merge or cloud action here.
