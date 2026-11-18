# UI/UX Pro Max checklist: HKICO full test, scored mode

Synthetic pictures (`capture/scored/`), code at d0939ecb. Pass = measured or seen; "not checked" says so.

| Rule | Result | Proof |
|---|---|---|
| color-not-only | Pass | Each mark is an icon + words (card mark, dock chip, mark grid labels). |
| color-contrast | Pass (tokens) | Only design tokens used; same pairs as the gated lesson dock and cards. Not re-measured with a contrast tool this round. |
| touch-target-size (48 learners) | Pass | Choice cards, Check, Next, Try it, mark grid items are 48 px or more; the 13 px radio dots sit inside the card target. |
| keyboard-nav / focus-states | Pass (code) | Native radios and buttons; the score heading takes focus on the last page (focus ring hidden only on that heading). Not walked with a keyboard in a browser this round. |
| error-feedback / error-recovery | Pass | Server cannot mark: "We could not mark that just now. Your pick is still here..." shows, the question stays open (unit test). |
| confirmation before lock | Pass | Lock hint beside the buttons on every open question; stage note. |
| horizontal-scroll | Pass | scrollWidth = viewport in all 60 pictures. |
| fixed-element-offset | Pass | 0 top-bar overlaps; the dock never covers the choices it acts on (measured first-choice limits). |
| content-priority (phone) | Pass | Phones show the reference picture, then choices; the score page shows the score first. |
| heading-hierarchy | Pass | Step heading h2 per question; score page h2. |
| primary-action | Pass | One filled main button (Next / Mark my whole test); Check and Try it are secondary. |
| multi-step-progress | Pass | Stepper shows the question number and total; the finished test keeps the new stepper. |
| i18n (no hard-coded strings) | Pass | New text in `pysteps/copy.ts` TH + EN; TH unit test. |
| Thai line height / spacing | Pass | Same text classes as the gated lesson; no new letter spacing. |
| reduced-motion | Pass | No new motion added. |
| touch-density on phone | Minor | EN open dock 3 rows, 147 px (score sheet minor 1). |

Kit pieces used: the existing lesson workspace (`kit-stepper`, `kit-zone`, top bar, dock) and `BlockSandbox`; no new kit piece.
Craft tool output: not applicable (no stills, video or sound in this job).
