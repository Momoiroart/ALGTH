# Design reference folder

Real examples copied in from the Owner's design-reference sites (CLAUDE.md, 9 November 2026 rule) so the team can study them. This is the "copy" and "learn" half of the Owner's flow of 12 November 2026:

> copy → learn → adapt to our style → delete what is not ours before live

## Rules

1. **Study only.** Nothing in the app, in `packages/`, or in a course may import, link or bundle a file from this folder.
2. **Raw copies stay local.** Everything under `raw/` is ignored by git (see `.gitignore` here). Only this README, the scripts, `sources.json` and `reactbits-inventory.json` are tracked.
3. **Every item has its source.** `sources.json` lists each capture with the site, the page link and the capture date. An item without a source is removed.
4. **Free and public only.** No agent handles a login, a payment or a paid download.
5. **Each site's own terms come first.** Read a site's terms before any signed-in or bulk capture. jiro.build's terms (read 12 November 2026, section 4) forbid copying or extracting its content with automated tools and handing an account to anyone else, so no script runs inside a jiro account. Only its public landing page was captured.
6. **What ships is ours.** The adapted version is built in our tokens, fonts and Thai rules by the builder. No outside logo, text, picture or whole layout goes live.
7. **Delete step.** Before a live release Relief checks that no shipped file comes from here, then the Owner decides whether `raw/` is removed from the machine.

## What is here

| Path | Tracked | What |
| --- | --- | --- |
| `README.md` | yes | These rules |
| `capture.mjs` | yes | The Playwright capture script (pictures, scroll clip, page text) |
| `sources.json` | yes | Index: site, link, capture date, file count |
| `login-window.mjs` | yes | Opens a normal browser window so the Owner can sign in themself. Not used for jiro (see rule 5) |
| `reactbits-inventory.mjs` | yes | Reads the React Bits study clone and writes the inventory |
| `reactbits-inventory.json` | yes | All 218 free React Bits components: category, packages each one imports, WebGL or not, reduced-motion branch or not, fit with our stack. Names and facts only, no source |
| `raw/<site>/` | no | Pictures (`NN.png`), motion clip (`scroll.webm`), page text (`page.txt`), same-site links (`links.txt`) |
| `raw/reactbits-src/` | no | Every free React Bits component source (`src/ts-default`, 218 components) from the official repository at commit `9d9c687d` (10 November 2026), with its licence |

## React Bits: what the source says

Measured from the clone on 12 November 2026 (`reactbits-inventory.json`):

- 218 components: Animations 38, Backgrounds 64, Components 48, Micro 35, Text animations 33.
- 154 import only what our stack already has. 49 need a port (they import `motion`, `@hugeicons/*` or `@gsap/react`, which we replace with GSAP 3.13.0, CSS and lucide-react). 15 need a package outside our stack (`ogl`, `vgpu`, `matter-js`, `@use-gesture/react`): not used.
- 102 draw with WebGL, including pieces the older catalog called pure CSS or Canvas 2D (`SpecularButton`, `Particles`, `FluidGlass`, `PixelTrail`, `Aurora`, `Ballpit`). A WebGL piece needs a measured frame rate on school hardware before it is used.
- 22 have no reduced-motion branch (for example `BlurText`, `WarmTooltip`, `Stack`). Our version adds one.
- GSAP plugins used: `ScrollTrigger`, `SplitText`, `ScrambleTextPlugin`. All three are in the installed `gsap` 3.13.0 package.
- Text animations split text into letters. Thai must be split by grapheme (`Intl.Segmenter`), never by code unit, or vowels and tone marks come apart.

## How to capture

Run from the Relief worktree so Playwright resolves:

```
node docs/design-library/reference/capture.mjs --platform D:/prototype1/.worktrees/relief-hkr3b/platform
node docs/design-library/reference/capture.mjs --platform <platform dir> --only bentogrids,loadmore
```

The script sends plain page requests only. It never sends project names, accounts or data to any site.

## Licences that matter

- **React Bits**: MIT + Commons Clause. We may use the components inside our product; we keep the copyright and permission notice; we may not sell or redistribute the components themselves. React Bits Pro is paid: do not use.
- **lucide-react**: ISC. Already a dependency (1.48.0).
- **Gallery sites** (navbar.gallery, bentogrids.com, loadmo.re and the rest): the pictures show other companies' products. They are references for pattern, motion, layout and type. They are never shipped.
