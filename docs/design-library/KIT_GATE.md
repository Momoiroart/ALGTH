# Design kit gate

Relief runs this gate on every kit handoff. The Owner's thresholds (12 November 2026) apply: code 100%, visual at least 90%, every view checked, nothing passed on a claim that was not measured.

Owner approval: TEAM_CHAT 12 November 2026 23:10, "go, builder builds you gate, free only for now".

## What the builder hands over

| Item | Where | Needed for the gate |
| --- | --- | --- |
| Kit components | `platform/packages/ui/` (Claude's area) | Each one typed, exported, with a unit test |
| Gallery page | A route in the app, local only until the Owner says otherwise | Each piece shown: reference picture beside our version, Thai and English |
| Index | `docs/design-library/README.md` | Each note links to its real component |
| Provenance | `provenance.json` entry per borrowed piece | Source link, licence, what we changed |

## Lock 1: code (must be 100%)

1. Typecheck, unit tests and production build pass on the kit branch.
2. No import from `docs/design-library/reference/` anywhere in `platform/`. Checked with a search of `platform/apps` and `platform/packages` for `design-library/reference` and for each file name under `raw/`.
3. No new dependency outside the mandated stack. React Bits originals use `motion/react` and `@hugeicons/*`; our versions use GSAP 3.13.0 or CSS, and lucide-react.
4. React Bits pieces: taken from the official repository (commit recorded), licence notice kept in the file header and in `provenance.json`. React Bits Pro is not used.
5. Colours and sizes come from our tokens. No raw hex in a component. Measured by a search, with the count written in the verdict.
6. Every animated piece has a reduced-motion branch. Measured on our version, by running the gallery with reduced motion on and recording that nothing moves beyond a fade. The original's own branch does not count: 13 React Bits originals have none (`reference/reactbits-inventory.json`, `hasReducedMotion: false`; the first count of 22 was a measuring error, corrected 13 November 2026), others only slow the effect or skip the intro, a branch that comes from the `motion` package is lost when the port removes that import, and some branches that exist do not hold (`StarBorder` click pulse, `RefineFrame` flag reset on re-render, `CurvedInput` SVG caret blink; see `reference/README.md`).
7. No WebGL or WebGPU piece without a measured frame rate. 102 of the 218 React Bits originals draw with WebGL and 2 with WebGPU. One is accepted only with a frame-rate reading at 1366×768 with 4× CPU slowdown, a static fallback, and a pause when off screen.
8. No package outside our stack. The 15 originals that need `ogl`, `vgpu`, `matter-js` or `@use-gesture/react` are not used.
9. Nothing reaches outside the app or into the device. No outside address (default picture, font, script or link), no camera, microphone, device tilt or vibration call, and no injected script tag carried over from an original. Measured by a search of the kit for `http`, `getUserMedia`, `deviceorientation`, `devicemotion`, `AudioContext`, `navigator.vibrate` and `createElement('script')`, with the count written in the verdict. The inventory lists 20 originals with an outside address, 6 with a device path and 1 that injects a script (`GridScan`).

## Lock 2: ours, not theirs

1. No outside logo, brand name, product text or picture in the gallery's "our version" column or in any component.
2. No whole layout lifted from one reference. Each piece names the two or more references it learned from, or says what we changed.
3. Thai text: Thai fonts from our stack, line height 1.35 or more for headings and 1.65 to 1.80 for body, no negative letter spacing. Measured from computed styles.
4. Thai text in letter-by-letter animations is split by grapheme (`Intl.Segmenter`), never by code unit. Measured: the word "เรียนรู้" must give 5 animated parts, each keeping its vowels and tone marks, and the picture is opened at mid-animation.

## Lock 3: visual (at least 90%, measured)

Viewports: 1920×1080, 1440×900, 1366×768, 768×1024, 375×812. Languages: Thai and English. Both themes where the piece supports them.

For each piece at each viewport Relief opens the picture and writes what is wrong first. Then:

1. Text contrast measured (4.5:1 body, 3:1 large text). The measured ratio goes in the verdict.
2. Touch targets measured (44 px or more).
3. No horizontal page scroll (measured `scrollWidth` against `clientWidth`).
4. Motion recorded as a clip and watched: starts from the trigger, ends in the right state, can be interrupted.
5. Score per piece against its reference and our DESIGN.md. A view that was not opened gets no score and the gate does not pass.

## Before a live release (delete step)

1. Search the build output for every file name under `reference/raw/` and for the reference site names. Zero hits required.
2. Confirm `reference/raw/` is still untracked (`git ls-files docs/design-library/reference` shows only the README, `.gitignore`, the five scripts and the four index files: `sources.json`, `reactbits-inventory.json`, `reactbits-clips.json`, `reactbits-motion.json`).
3. Report to the Owner, who decides whether the local `raw/` folder is removed.

## Verdict format

PASS, CHANGES REQUESTED or FAIL, with the measured numbers, the pictures in the Owner's visual deck style, and anything not checked named as "not checked".
