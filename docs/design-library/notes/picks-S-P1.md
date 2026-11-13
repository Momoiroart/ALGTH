# Kit picks: S sign-in, P1 + P1·B lesson

PLAN_NOW sec 8, steps 1 and 2, for the first two T1 screens. Written by Relief, 13 Nov.
Builder: Claude (kit pieces in `platform/packages/ui/`). Gate: `docs/design-library/KIT_GATE.md`.

How to read this:
- Every pick names the screen, the kit piece, the pattern and **two or more references**.
- References are pictures in `picks-S-P1/` (in git, so every branch can open them) and catalog
  patterns (`01-` to `04-` files beside this folder). The full captures stay in
  `D:/prototype1/docs/design-library/reference/raw/` (local only, read-only).
- Relief opened every picture listed here personally. "Weak" marks a picture that only half helps.
- These are ideas to learn from. Never copy their text, art, brand or whole layout.
  Never import from `reference/`. React Bits only from the official repo commit `9d9c687d`
  (MIT + Commons Clause), with its licence note kept; never React Bits Pro.
- Our look always wins: design.md "Lantern Isles" tokens, the approved mock
  (`docs/plan/pictures/mock/t1-lesson.png`) and the target (`docs/plan/pictures/built/login-old.png`).

## Rules every piece keeps

| Rule | Value |
|---|---|
| Colours | Tokens only: Sunlit Paper, Cloud, Midnight Ink, Lantern Amethyst, dark-ink-muted. No raw hex. |
| Corners | control 14, card 20, stage 24 |
| Touch targets | 48 px for learners (S and P1 are learner screens) |
| Type | Nunito (EN) + Sarabun (TH); code in JetBrains Mono. Thai line height ≥ 1.35 headings, 1.6-1.8 body. |
| Icons | lucide-react 1.48.0, stroke 2.25 (learners). Replace any hugeicons in React Bits ports. |
| Motion | GSAP 3.13.0 or CSS. Every piece has a measured reduced-motion branch and obeys the Pause motion button. |
| Theme | The React Bits sheets are dark. Rebuild them on Sunlit Paper / Cloud first; dark comes from tokens. |
| Words | `GLOSSARY.md`: "Student door", "Saved ✓ / บันทึกแล้ว", "Step 2 of 4 / ขั้นที่ 2 จาก 4", "Next lesson", "Pong". Never "card", never "Auto-Saved". |

---

## S · sign-in (target `picks-S-P1/S-scene-login-old.png`)

Keep from the target: Mok, the fog island scene, "Back to the boat". Add more motion and a Pause
motion button. Two doors; the Student door asks for username + own password.

### S1 · Island scene frame
- **Pattern:** centred sign-in panel over a living 3D scene (02 #5.3 Centered Hero with Ambient 3D Depth)
  + film grain (03 #5 Perlin Noise Micro-Grain).
- **References:**
  1. `S-scene-login-old.png`: our own target. Mok on the fog island left, sign-in right. Keep it.
  2. `supahero-3d-hero.png`: 3D character hero; the scene breathes while the text stays still.
  3. `cta-form-over-scene.png` (first tile, weak: gallery index): a plain form panel floating on a soft
     nature scene; the scene never fights the fields.
  4. `rb-noise.png`: film grain over a flat field (React Bits `Noise`).
- **Motion:** slow scene drift (camera sway ≤ 2°, 8-12 s loop), grain 3.5-4.5 % soft-light
  (feTurbulence 0.75). One moving thing at a time behind the form.
- **Reduced motion / Pause:** scene holds one still frame; grain stays but does not animate.
- **Change for us:** our island, our Mok, Sunlit Paper panel at card 20; no outside art.

### S2 · Mok reacts while you sign in
- **Pattern:** character-led feedback (02 #4.1 Character-Led Empathetic Error Recovery).
- **References:**
  1. `ds-rubber-duck.png`: a draggable duck that reacts through the invite-code and sign-in steps.
  2. 02 #4.1: the character carries the error message so the child is not blamed.
  3. `S-scene-login-old.png`: Mok is already in the scene; give Mok the reactions.
- **Motion:** Mok looks toward the field in focus; small nod on a right entry; a calm "hmm" pose on
  a wrong password (never shaking the form). Each reaction ≤ 600 ms.
- **Reduced motion / Pause:** pose swaps with no travel (150 ms fade).
- **Rule:** RULES digest: every character reacts to input and to right and wrong answers.

### S3 · Orbital-ring loader (shared with P1·B)
- **Pattern:** 03 #2 Orbital Pulsing Ring Loader.
- **References:**
  1. `rb-magic-rings.png`: pulsing purple rings (React Bits `MagicRings`, WebGL).
  2. `rb-lattice-loader.png`: loader plus a status line with an elapsed timer in mono.
  3. 03 #2 (loadmo.re) numbers below.
- **Motion:** 1400 ms loop, 3 rings 220 ms apart, scale 0.85 → 1.45, opacity 0.8 → 0, 2 px stroke,
  Lantern Amethyst. Status line under it: "กำลังเตรียมด่าน 3D... / Preparing 3D Stage...".
- **Reduced motion / Pause:** one static ring at 60 % plus the same status line.
- **Change for us:** build in CSS/SVG + GSAP, not WebGL (MagicRings is WebGL; a WebGL piece needs the
  KIT_GATE frame-rate proof). Light background.

### S4 · Door choice (two big doors)
- **Pattern:** two large, equal choices that say who you are; the chosen one grows, the other steps back.
- **References:**
  1. `S-scene-login-old.png`: the two door pills in our target (Student / Parent, teacher or admin).
  2. `ds-switch-toggled.png`: a toggle whose helper text changes with the choice, so you always know
     what the switch did.
  3. 01 #12 Action Drawer / Clipboard Dock: the button keeps a locked width when its label changes
     (no jump between TH and EN).
  4. `rb-spotlight-card.png` (weak, dark): a soft light follows the pointer over a card; use only as a
     hover hint, never as the main signal.
- **Motion:** the chosen door scales 1 → 1.03 with the elastic curve (03 #12, 240 ms); the helper line
  under the doors swaps text with a 150 ms fade.
- **Reduced motion / Pause:** colour + border change only.
- **Words:** "Student" / "นักเรียน" and "Parent, teacher or admin" / "ผู้ปกครอง ครู หรือแอดมิน". No "card".
- **Size:** each door ≥ 48 px tall; full width on phone, side by side ≥ 768 px.

### S5 · Sign-in field with label and error line
- **Pattern:** visible label above, field, one helper/error line below that never moves the layout.
- **References:**
  1. `S-scene-login-old.png`: our fields (label, field, eye toggle on password).
  2. `ds-switch-toggled.png`: helper text that changes in place under the control.
  3. `cta-form-over-scene.png` (weak): label-first fields in a calm panel.
- **Motion:** focus ring grows in 120 ms; the error line fades in (150 ms) in its reserved space.
- **Reduced motion / Pause:** no motion; colours only.
- **Avoid:** React Bits `CurvedInput` (no reduced-motion support).
- **Must:** username field for students (never an email), `autocomplete` set, paste allowed,
  error says the cause and the fix (Mok can say it, S2).

### S6 · Pause motion button
- **Pattern:** a switch that says what it does now (03 #12 Elastic Toggle Squeeze).
- **References:**
  1. `rb-squish-switch.png`: squish toggle (React Bits `SquishSwitch`, port; replace `motion`).
  2. `ds-switch-toggled.png`: the helper text changes with the state.
- **Motion:** 240 ms, scaleX 1.22 / scaleY 0.88 in transit, back to 1.
- **Reduced motion:** 120 ms linear slide, no squish.
- **Must:** a real `<button aria-pressed>` with a text label ("Pause motion / หยุดภาพเคลื่อนไหว",
  wording to be added to i18n); one shared store so every moving piece on the page stops.
  Relief measures: nothing loops when Pause is on or when the device asks for less motion.

---

## P1 · lesson, 3 zones (mock `picks-S-P1/P1-mock-t1-lesson.png`)

The mock is the target for layout. Its blue ball is a placeholder (Pong replaces it), and its words
"Auto-Saved", "Exit Lesson", "Step Forward" lose to the glossary.

### P1-a · Top bar stepper (3 sizes)
- **Pattern:** 02 #1.1 Contextual Stepper Top Bar + 03 #1 Elastic Progress Stepper.
- **References:**
  1. `rb-stepper-sheet.png` + `rb-stepper-still.png`: React Bits `Stepper`, ✓ pills with an
     active highlight (port; replace hugeicons with lucide).
  2. `ds-progress-indicator.png`: a ring fills as tasks tick; shows progress without words.
  3. `getlayers-numeral-steps.png`: big, calm step numbers.
  4. `navbar-breadcrumbs.png`: breadcrumb forms for the left side (island › lesson).
  5. `rb-status-mark.png`: spinner → ring → check, for "Saved ✓".
- **Sizes:** bar 56 px, max width 1680. ≥ 1024 px: step labels. 768-1023: numbers only.
  < 768: "Step 3 of 7 / ขั้นที่ 3 จาก 7" + a 2 px progress line.
- **Motion:** the active pill grows with the elastic stepper, 420 ms
  `cubic-bezier(0.34,1.56,0.64,1)`, 60 ms stagger, scaleX 1.12 → 1.
- **Reduced motion / Pause:** 150 ms linear, no overshoot.
- **Right side:** "Saved ✓ / บันทึกแล้ว" (StatusMark) and "Next lesson".

### P1-b · Trace panel (zone 1)
- **Pattern:** a code list with its own scroll and soft fade edges; the live line is marked; a variable
  watch under it; Back / Step / Reset under that.
- **References:**
  1. `rb-animated-list.png`: React Bits `AnimatedList`, staggered rows with fade edges and keyboard
     selection (port; replace hugeicons).
  2. `typewolf-mono.png` (weak: font list): monospaced samples; shows how mono reads at small sizes.
     Our mono is JetBrains Mono (design.md).
  3. `P1-mock-t1-lesson.png`: the trace column in our mock.
- **Motion:** the live-line marker moves 200 ms ease-out; the watch value flashes its new value once.
- **Reduced motion / Pause:** marker jumps; no flash, value just changes.

### P1-c · Five-part task card (zone 2)
- **Pattern:** Do · You have · Done when · Check · You'll learn, all open (no accordion), unfurl once on
  entry (03 #14) + spring ticks on "Done when" (04 #1 Bite-Sized Gamified Step Wizard).
- **References:**
  1. `wonderlist-checklist.png`: a staggered checklist and word reveal.
  2. `rb-spring-check.png`: React Bits `SpringCheck`, a springy tick with a strike-through
     (port; replace `motion`).
  3. 04 #1: one small goal at a time, ticked as you reach it.
- **Motion:** 280 ms per part, 35 ms stagger, cap 6, from translateY 14 px; a tick springs on.
- **Reduced motion / Pause:** all parts at once, tick appears without spring.

### P1-d · Action bar
- **Pattern:** one dock of tactile buttons at the bottom of zone 2 (01 #12 Clipboard Dock); the main
  button squeezes when pressed (03 #9).
- **References:**
  1. `ds-skeuomorphic-toolbar.png`: dock items that pop and press like real keys.
  2. 01 #12: locked-width buttons so TH/EN labels never shift the bar.
  3. 03 #9: press 100 ms scale 0.93, release 450 ms to 1.06 → 1.
- **Phone:** the bar sits in the lower 120 px.
- **Reduced motion / Pause:** 150 ms border flash, no scale.

### P1-e · Stage frame with face card (zone 3)
- **Pattern:** the 3D stage (corner 24) with Pong 240-340 px and a face card under it that speaks
  (02 #4.1 character-led).
- **References:**
  1. `P1-mock-t1-lesson.png`: stage and face card position (ignore the blue ball).
  2. `ds-rubber-duck.png`: the character reacts to what the child does.
  3. 02 #4.1: the character gives the hint or the "try again".
- **Motion:** Pong reacts to input, right and wrong (RULES digest); the face card text swaps with a
  150 ms fade.
- **Reduced motion / Pause:** pose swaps without travel.
- **Note:** Pong has no right/wrong clips yet (run-now finding). That is Claude's 3D work, not a kit piece.

### P1-f · Side tray with Next lesson
- **Pattern:** the step pill grows into the success tray (03 #11 Morphing State Anchor), the tray slides
  in (03 #13), and a small "unlocked" moment plays once.
- **References:**
  1. `ds-achievement-unlocked.png`: a card turns over out of a swirl ("Milestone unlocked").
  2. 03 #11: FLIP 300 ms `cubic-bezier(0.2,0,0,1)`; icon out at 100 ms, details in at 180 ms.
  3. 03 #13: tray 340 ms `cubic-bezier(0.16,1,0.3,1)`.
- **Must:** "Next lesson" lives here after success and in the top bar (Owner 28 Oct feedback).
- **Reduced motion / Pause:** 150 ms cross-fade in place.

---

## P1·B · lesson loading

### P1B-a · Shimmer skeleton
- **Pattern:** 03 #4 Shimmer Skeleton Ribbon, shaped like the 3 zones so nothing moves when content lands.
- **References:**
  1. `ds-agent-at-work.png`: a "working" strip while the form builds itself in place.
  2. 03 #4: 1500 ms sweep + 400 ms pause, 105° gradient.
  3. `P1-mock-t1-lesson.png`: the skeleton must match these zone sizes (no layout shift).
- **Reduced motion / Pause:** a still tint, no sweep.

### P1B-b · Sand-boat loading scene
- **Pattern:** the orbital loader (S3) over the sand-boat scene, with the waiting toy only after a delay
  (03 #10 Latency Micro-Toy).
- **References:**
  1. `rb-lattice-loader.png`: status line with an elapsed timer.
  2. 03 #10: the toy appears only after 1200 ms and closes at once when loading ends.
  3. `rb-noise.png`: grain over the scene.
- **Must:** Pong is the real seal; no blue ball; no layout shift.
- **Reduced motion / Pause:** a still scene + static ring + a tip card with "Next tip".

---

## Study notes by site group

**React Bits (`rb-sheets/`, `rb-stepper/`).** Free set at commit `9d9c687d`, MIT + Commons Clause. Best
for small, exact micro-pieces: `Stepper`, `StatusMark`, `SquishSwitch`, `SpringCheck`, `AnimatedList`.
Every sheet is dark; rebuild on our light tokens. Several use hugeicons or `motion`: swap to lucide and
GSAP/CSS. `MagicRings`, `Radar`, `Grainient` are WebGL (need the frame-rate proof or a CSS rebuild).
`CurvedInput` and `LineSidebar` have no reduced-motion branch: avoid or add one.

**designspells (`ds-*`).** Short clips of one interaction each. Strongest for "the screen answers you":
the rubber duck (character reacts), the switch with changing helper text, the achievement card, the
agent-at-work strip, the tactile toolbar. Take the cause → effect idea and the timing, not the look.

**getlayers (`getlayers-*`).** Big numerals and stacked segments. The numeral steps help the stepper's
calm numbers; segment-stack is weak for us.

**Galleries (navbar.gallery, cta.gallery, supahero, wonderlist, typewolf, loadmo.re).** Mostly index
pages, so each gives one idea: breadcrumbs (navbar), a form over a scene (cta), a 3D hero (supahero),
the staggered checklist (wonderlist), mono samples (typewolf). Thin captures to redo (sec 8 step 5):
typewolf body fonts, wonderlist (403 in the embed), grainient (promo modal), refero (stopped at 17).
`loadmore-minimal` showed only a tiny loader on a gallery: not used.

## Pictures in `picks-S-P1/`

| File | From (raw/) | Used by |
|---|---|---|
| S-scene-login-old.png | `docs/plan/pictures/built/login-old.png` | S1, S2, S4, S5 |
| P1-mock-t1-lesson.png | `docs/plan/pictures/mock/t1-lesson.png` | P1-b, P1-e, P1B-a |
| rb-stepper-sheet.png | rb-sheets/Components/Stepper.png | P1-a |
| rb-stepper-still.png | rb-stepper/01.png | P1-a |
| ds-progress-indicator.png | ds-progress-indicator-animation-in/desktop/motion-sheet.png | P1-a |
| getlayers-numeral-steps.png | getlayers-numeral-steps/desktop/motion-sheet.png | P1-a |
| navbar-breadcrumbs.png | navbar-breadcrumbs/01.png | P1-a |
| rb-status-mark.png | rb-sheets/Micro/StatusMark.png | P1-a |
| rb-magic-rings.png | rb-sheets/Backgrounds/MagicRings.png | S3 |
| rb-lattice-loader.png | rb-sheets/Micro/LatticeLoader.png | S3, P1B-b |
| ds-agent-at-work.png | ds-agent-at-work-indicator/desktop/motion-sheet.png | P1B-a |
| ds-rubber-duck.png | ds-interactive-rubber-duck-in/desktop/motion-sheet.png | S2, P1-e |
| rb-squish-switch.png | rb-sheets/Micro/SquishSwitch.png | S6 |
| ds-switch-toggled.png | ds-switch-animation-when-toggled/desktop/motion-sheet.png | S4, S5, S6 |
| rb-spring-check.png | rb-sheets/Micro/SpringCheck.png | P1-c |
| wonderlist-checklist.png | wonderlist-home/mobile/motion-sheet.png | P1-c |
| rb-animated-list.png | rb-sheets/Components/AnimatedList.png | P1-b |
| typewolf-mono.png | typewolf-mono/desktop/motion-sheet.png | P1-b (weak) |
| rb-noise.png | rb-sheets/Animations/Noise.png | S1, P1B-b |
| ds-achievement-unlocked.png | ds-achievement-unlocked-animation-in/desktop/motion-sheet.png | P1-f |
| ds-skeuomorphic-toolbar.png | ds-skeuomorphic-toolbar-items-in/desktop/motion-sheet.png | P1-d |
| supahero-3d-hero.png | supahero-home/mobile/motion-sheet.png | S1 |
| cta-form-over-scene.png | cta-form/01.png | S1, S5 (weak) |
| rb-spotlight-card.png | rb-sheets/Components/SpotlightCard.png | S4 (weak) |

These pictures are study copies of other people's work. They stay in `docs/design-library/notes/`,
never ship in the app, and are deleted before live (Owner rule 10).

## Kit pieces for Claude's first kit handoff (S, then P1 + P1·B)

S: island scene frame (S1), Mok reaction hook (S2), orbital-ring loader (S3), door choice (S4),
sign-in field (S5), Pause motion button + shared motion store (S6).
P1: top bar stepper in 3 sizes (P1-a), Saved mark (P1-a), trace panel (P1-b), five-part task card
(P1-c), action bar (P1-d), stage frame + face card (P1-e), side tray (P1-f), shimmer skeleton (P1B-a);
the loader is S3 again.

Each piece: typed, exported, unit test, reduced-motion branch, a `provenance.json` row (source,
licence, what we changed), and a place on the kit page beside its reference picture, TH and EN.
