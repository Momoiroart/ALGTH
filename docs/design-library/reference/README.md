# Design reference folder

Real examples copied in from the Owner's design-reference sites (CLAUDE.md, 9 November 2026 rule) so the team can study them. This is the "copy" and "learn" half of the Owner's flow of 12 November 2026:

> copy → learn → adapt to our style → delete what is not ours before live

## Rules

1. **Study only.** Nothing in the app, in `packages/`, or in a course may import, link or bundle a file from this folder.
2. **Raw copies stay local.** Everything under `raw/` is ignored by git (see `.gitignore` here). Only this README, `.gitignore`, the five scripts and the four index files (`sources.json`, `reactbits-inventory.json`, `reactbits-clips.json`, `reactbits-motion.json`) are tracked.
3. **Every item has its source.** `sources.json` lists each capture with the site, the page link and the capture date. An item without a source is removed.
4. **Free and public only.** No agent handles a login, a payment or a paid download.
5. **Each site's own terms come first.** Read a site's terms before any signed-in or bulk capture. jiro.build's terms (read 12 November 2026, section 4) forbid copying or extracting its content with automated tools and handing an account to anyone else, so no script runs inside a jiro account. Agents captured only its public landing page. The signed-in jiro material in `raw/jiro-owner/` was collected by the Owner in the Owner's own session and handed over (see "Jiro" below).
6. **What ships is ours.** The adapted version is built in our tokens, fonts and Thai rules by the builder. No outside logo, text, picture or whole layout goes live.
7. **Delete step.** Before a live release Relief checks that no shipped file comes from here, then the Owner decides whether `raw/` is removed from the machine. Nothing here is deleted without the Owner's word (12 November 2026, on the jiro pictures and the saved sign-in: "not delete it").

## What is here

| Path | Tracked | What |
| --- | --- | --- |
| `README.md` | yes | These rules |
| `capture.mjs` | yes | The Playwright capture script (pictures, scroll clip, page text) |
| `sources.json` | yes | Index: site, link, capture date, file count, who captured it |
| `login-window.mjs` | yes | Opens a normal browser window so the Owner can sign in themself. Not used for jiro (see rule 5) |
| `reactbits-inventory.mjs` | yes | Reads the React Bits study clone and writes the inventory |
| `reactbits-inventory.json` | yes | All 218 free React Bits components: category, packages each one imports, WebGL or WebGPU, reduced-motion handling or not, outside addresses, device paths (camera, microphone, tilt), fit with our stack. Names and facts only, no source |
| `reactbits-clips.mjs` | yes | Builds one contact sheet (four frames) per component from the official preview clips and measures each clip |
| `reactbits-clips.json` | yes | Per component: clip, light clip, poster, usage code, demo set-up present or not; clip length and size; how many of the four frames differ |
| `reactbits-motion.mjs` | yes | Merges the motion notes and checks each one against the inventory and the source lines it quotes |
| `reactbits-motion.json` | yes | One motion note per component: what the clip shows, trigger, technique, default timing with file and line, main props, reduced motion, port work, where it could fit, risk. Study notes in our own words |
| `raw/<site>/` | no | Pictures (`NN.png`), motion clip (`scroll.webm`), page text (`page.txt`), same-site links (`links.txt`) |
| `raw/reactbits-src/` | no | Study clone of the official repository at commit `9d9c687d` (10 November 2026), with its licence: every component source (`src/ts-default`, 218), the official preview clips, dark and light (`public/assets/video`), the usage code for every component (`src/constants/code`), the demo set-ups (`src/demo`) and the sound helpers (`src/sounds/ts`) |
| `raw/rb-sheets/<Category>/<Name>.png` | no | 218 contact sheets, four frames of each official dark preview clip |
| `raw/rb-notes/` | no | The notes as written per batch, before the merge |
| `raw/jiro-owner/` | no | The Owner's own jiro collection: motion guide, 17 GIFs, 24 pictures, and contact sheets of every GIF frame and picture |

## React Bits: what we hold

Everything free, from the official repository only (measured, `reactbits-clips.json`):

- 218 of 218 components have their source, a dark and a light preview clip, a poster, usage code and a demo set-up. Clips run 4 to 9 seconds at about 800×500; all 218 show motion in the four sampled frames.
- The site lists 216 demo pages. Two components are in the repository without a site page: `EvilEye` (Backgrounds) and `FlyingButton` (Micro).
- Not taken: the mp4 copies of the clips, the JavaScript and Tailwind flavours of the same components, the site's own tools, and everything from React Bits Pro (paid).
- The clip named `squares` belongs to `ShapeGrid`, which kept its older clip name.

## React Bits: what the source says

Measured from the clone (`reactbits-inventory.json`, last run 13 November 2026):

- 218 components: Animations 38, Backgrounds 64, Components 48, Micro 35, Text animations 33.
- 154 import only what our stack already has. 49 need a port (they import `motion`, `@hugeicons/*` or `@gsap/react`, which we replace with GSAP 3.13.0, CSS and lucide-react). 15 need a package outside our stack (`ogl`, `vgpu`, `matter-js`, `@use-gesture/react`): not used.
- 102 draw with WebGL, including pieces the older catalog called pure CSS or Canvas 2D (`SpecularButton`, `Particles`, `FluidGlass`, `PixelTrail`, `Aurora`, `Ballpit`). 2 more draw with WebGPU through `vgpu` (`AeroShards`, `ShapeWaves`). A GPU piece needs a measured frame rate on school hardware before it is used.
- 13 have no reduced-motion handling at all: `GradualBlur`, `PixelTrail`, `Ribbons`, `ColorBends`, `EvilEye`, `BorderGlow`, `BubbleMenu`, `CurvedInput`, `DomeGallery`, `GlassSurface`, `LineSidebar`, `OptionWheel`, `StaggeredMenu`. **Correction, 13 November 2026:** the first count said 22. The script looked only for the `prefers-reduced-motion` media query and missed 9 pieces that read the setting through the `motion` package (`useReducedMotion`, `<MotionConfig reducedMotion="user">`): `BlurText`, `WarmTooltip`, `Stack`, `CometDial`, `FlipCard`, `CircularText`, `RotatingText`, `ScrollVelocity`, `TrueFocus`. Their handling goes away with the `motion` import, so our port writes its own.
- "Has reduced-motion handling" does not mean "stops". The notes record pieces whose branch only slows the effect or skips the intro while a loop keeps running. Read the branch before a port; the gate measures the result with reduced motion on. The full check of 13 November 2026 also found branches that are there but do not hold: `StarBorder` still plays its 0.65 s click pulse (on by default, `StarBorder.tsx:210`, `:571-576`); `RefineFrame` writes `reduce: false` on every render (`RefineFrame.tsx:153`) while the setting is read only once (`:239-247`), so its branch is lost after a re-render; the caret in `CurvedInput` blinks through an SVG `<animate>` tag (`CurvedInput.tsx:538-544`), which a CSS reduced-motion rule does not stop. The count of 205 says a branch exists, not that it works.
- 6 carry a device path that a children's product must not ship without the Owner's decision: `GridScan` (camera, device tilt), `ReflectiveCard` (camera), `VoicePill` (microphone), `ProfileCard` and `TiltedCard` (device tilt), `SwipeRow` (vibration). `GridScan` also adds a script tag that loads face-api.js from cdn.jsdelivr.net.
- 20 name an outside address in their own files, mostly default pictures from images.unsplash.com and picsum.photos, and fonts from fonts.googleapis.com (`CircularGallery`, `TextPressure`, `VariableProximity`). Our version uses local pictures and our own fonts.
- GSAP plugins used: `ScrollTrigger`, `SplitText`, `ScrambleTextPlugin`. All three are in the installed `gsap` 3.13.0 package.
- Text animations split text into letters or words. Thai must be split by grapheme (`Intl.Segmenter`), never by code unit, or vowels and tone marks come apart. `BlurText` splits on spaces, so a Thai sentence would animate as one piece. `WarpText` draws one code point at a time (`WarpText.tsx:254-259`), so Thai marks come off their consonant.

## React Bits: the motion notes

`reactbits-motion.json` has one note for each of the 218 components. Each note was written with the contact sheet open and the source read; the `timing` field quotes the default values with file and line.

How far to trust them:

- The merge script checks every note against the inventory (technique against WebGL, reduced motion, packages) and checks that every quoted file and line exists.
- A separate helper then tried to disprove a sample of 24 notes against the source: 21 held and 3 were wrong (`SideRays`, `CircularGallery`, `FlexCarousel`), all three corrected. That is about 1 note in 8.
- A full check of the other 194 notes ran on 13 November 2026 (8 helpers, each told to disprove its notes against the source). 154 held. 40 had at least one wrong statement, 60 corrections in all. That is about 1 note in 5, worse than the sample said. None was left unchecked. In all 218 notes, 43 were corrected.
- The corrections were checked before they went in: each wrong sentence was found in its note (60 of 60); a script compared 128 quoted source lines with the cited file and line and 117 matched; the other 11 were references without a quote and were read by hand, as were the lines behind the corrections on reduced motion, device use, Thai text and the first kit set. 59 went in as written. One was not taken as written: `GlassSurface` keeps `technique: webgl` to agree with the inventory, and its note now says that the default path is the SVG filter.
- Most common errors: a trigger listed that only a non-default prop turns on (8 notes), a loop claimed that the defaults do not run, and port work asked for something the original already has (`ParticleText` hidden text, `TechText` label, `Stack` keys, `MagicBento` gated keyframes).
- What was checked is what the helpers disputed. A statement nobody disputed was read once by its writer and once by a checker, and can still be wrong.
- A contact sheet has four frames. Some sheets show the demo's settings instead of the defaults, or miss the key moment; the note says so where it was seen. To see the full motion, play the clip in `raw/reactbits-src/public/assets/video/`.
- The notes are a study aid. A piece chosen for the kit is read again at the source by the builder, and measured by Relief at the gate.

## Jiro

- Agents captured the public landing page only (8 pictures in `raw/jiro/`).
- The Owner signed in once in a browser profile on this machine. No script was run inside the account and the profile is unused. It is kept, with the pictures, on the Owner's word of 12 November 2026.
- `raw/jiro-owner/` is the Owner's own collection from the Owner's signed-in session, handed over on 12 November 2026: `Jiro Components Motion Guide.md`, 17 GIFs (all 13 buttons, 4 of 28 backgrounds) and 24 pictures of featured landing pages. `sheets/` shows every GIF frame and every picture.
- Its limits, measured: each GIF is 3 to 6 sampled frames at a fixed 450 ms (buttons) or 700 ms (backgrounds), so it shows the start and end states, not the timing or easing. `Circle Reveal` and `Spot Fill` look the same in the frames; `Jelly Explore` shows almost no change. Cards (0 of 2) and marketing blocks (0 of 16) are not covered. The 24 pictures are marketing landing pages, not product screens.
- Jiro's paid tier is not bought. The Owner will raise it with the supervisor.

## How to capture

Run from the Relief worktree so Playwright resolves:

```
node docs/design-library/reference/capture.mjs --platform D:/prototype1/.worktrees/relief-hkr3b/platform
node docs/design-library/reference/capture.mjs --platform <platform dir> --only bentogrids,loadmore
node docs/design-library/reference/reactbits-inventory.mjs
node docs/design-library/reference/reactbits-clips.mjs --platform <platform dir>
node docs/design-library/reference/reactbits-motion.mjs
```

`capture.mjs` sends plain page requests only. It never sends project names, accounts or data to any site. The three React Bits scripts read local files only and run nothing from the clone.

## Licences that matter

- **React Bits**: MIT + Commons Clause. We may use the components inside our product; we keep the copyright and permission notice; we may not sell or redistribute the components themselves. React Bits Pro is paid: do not use.
- **lucide-react**: ISC. Already a dependency (1.48.0).
- **Gallery sites** (navbar.gallery, bentogrids.com, loadmo.re and the rest): the pictures show other companies' products. They are references for pattern, motion, layout and type. They are never shipped.
- **jiro.build**: paid product with its own terms. Its pictures and GIFs are study references only; nothing from it ships.
