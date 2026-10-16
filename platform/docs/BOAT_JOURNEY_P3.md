# Login journey P3 runtime

Owner authorization: Relief's 11 October 21:22 OWNER APPROVAL in canonical
TEAM_CHAT. This is piece 1a of the approved order. Source branch
`gpt/login-journey-p3`, based on master `84baf29f`. Claude's lesson files,
authentication, migrations, account data and approved art milestones are unchanged.

## What is mounted

The real login uses the six approved environment GLBs, the open skiff, Wun,
three young slimes in a depth ring, Tumtum, Tao and instanced train carriages.
Source art is master `da78920f` plus Wun hop `8b882eb0`. Only new derivatives
under `features/auth/journey/assets/runtime/` are compressed. Source model hashes
are pinned alongside derivative hashes in `runtime/manifest.json`.

Solid materials use a padded colour atlas; the existing young/Tumtum painted
atlases retain their UVs. gltfpack 0.25 batches static scenery into two primitives,
keeps articulated nodes, encodes meshopt geometry and KTX2 textures, and preserves
the named clips. Characters get thin inverted hulls in `#715348` at runtime,
sharing the skin and geometry. The original static garden ring alone is retired
from the derivative and replaced by the marked turning ring at the same pivot.

Mok uses the original approved `FriendArt` code as a 512px transparent sprite
inside the 3D fog scene. He is not the retired Meshy model and is not a new
volumetric mesh. His source, SVG and PNG fingerprints are recorded. The six
approved WebP environment plates plus original friend art compose the flat path.

The fixed demos use one 1–5 stepper, three C-like lines and a Thai comment.
Wun hops, Tumtum plants two rows, Tao reveals indexed cars. Half-second steps
take at most five seconds. No verdict/checkmark, grading, storage, lesson import,
account access or pre-login submission is involved. Reduced motion shows the end
state immediately; Lite can show the short DOM still sequence. Pause and hidden
tabs stop demo advancement. Typed titles preserve grapheme clusters; their full
names are announced at once. A browser without Segmenter receives the full title.

Station life includes counting/bouncing, authored garden task spots and lantern
puffs, a timetable loop, carriage coupling/wheels, water ripples, a small Dock
pointer look, drifting Mok and beacon arrival/met lights. Tap memory and the met
counter exist only in this component's memory. Sounds default off and follow the
existing device sound setting; adult/sign-in entry and exit stop journey cues.

## Entry, lifetime and budgets

The native form shell and immediate Sign in now/adult/skip controls remain ahead
of the lazy scene. Adult entry uses an environment still without characters.
Reduced motion and Lite import no scene, Three, model loader or decoder. WebGL,
asset/texture failure or the 20-second load timeout falls back to the flat path
and preserves the form. Asset completion precedes the actual 60-frame probe.

The existing rail, DPR ceilings, downshift-only quality state, hidden/offscreen
render suspension and 24fps idle scheduler remain. Camera travel/demo playback
can request full rate. The current isle and its neighbours render; repeated
posts, leaves, puffs and carriages are instanced. Disposal aborts fetches,
terminates KTX2 workers, closes decoded images, frees shared geometry/materials/
textures once, frees cloned and source skeleton bone textures, and releases the
renderer/context/listeners/timers. Late GLBs are disposed rather than mounted.

13 runtime models total **866,920 bytes**; Mok PNG **20,675**. Full Basis JS/WASM
is **584,862** bytes. Adding an **800KiB** JS reserve gives **2,291,657 bytes**,
below 3.5MiB. Six Lite plates total **35,198 bytes**. CPU checks enforce the
1024px atlas limit and conservative RGBA/mipmap texture storage below 24MiB.
Actual GPU texture formats, draw calls, frame time and five-entry heap growth
still require Relief's runtime gate; byte counts do not certify those budgets.

## Reproduce

Use the existing pinned workspace dependencies, Python/Pillow, resvg-py 0.5.0
and official Windows gltfpack 0.25. No paid calls are needed. Encoder binary
SHA256 is in the manifest. Its official release ZIP SHA256 is
`decc9a3492610bb2873781a73a766ab66f71780e01120f1962bb8601412fcf0c`.

From `platform/`, with the committed Mok PNG/SVG present:

```powershell
python scripts/art/journey/runtime.py --assets apps/web/src/features/auth/journey/assets --scratch D:/prototype1/tmp/journey-p3-tools/pack --gltfpack D:/prototype1/tmp/journey-p3-tools/gltfpack-v0.25/gltfpack.exe
pnpm exec vitest run apps/web/src/features/auth/journey scripts/art/journey/runtime.test.mjs scripts/art/journey/assets.test.mjs
pnpm typecheck
```

`runtime-master.tsx` reproduces Mok SVG with the installed esbuild Node bundler,
using the web app's pinned React alias for both React and react-dom/server.
Rasterize it with resvg-py at its authored 512×512 size, with no background.
The ordinary production build needs public environment configuration. The builder
uses a synthetic, build-only public key and loopback URL; its dist is compilation
evidence, not an authenticated preview or a hosted release artifact.

## Validation record and fail paths

The initial asset checks reproduced a real encoding defect: gltfpack kept the
existing Tumtum WebP payload while declaring KHR_texture_basisu. `-tc` alone did
not convert it. The pipeline now losslessly decodes that source atlas to PNG
before encoding; the test reads the KTX2 magic bytes, dimensions and source pins.
The initial bounds comparison also compared transformed local AABBs, which
expand differently after batching. Referenced-vertex bounds confirm preserved
geometry, excluding precisely the retired static ring. Animation checks decode
the actual packed geometry/skin tracks and check the Wun hop's lift.

A whole-workspace hint test caught the new demo code's unnecessary `white-space`
rule. Removing it keeps the existing hint/style contract intact; no Claude test
or lesson source is changed. A hidden-tab test failed in a broad run during which
source was changing, then passed in isolation. Final checks run after source freeze.

Builder tests use Node/fake DOM and real Three scene/math with a renderer double.
Final frozen-source run: **236 files, 5,596 passed + 1 skipped**. Luau **37/37**,
Robotics **35/35**, TypeScript **0**, production build **0**, static Impeccable
detector **0 findings**. The build retains the existing large-chunk warning.
They do not prove native focus, WebGL shader compilation, pixels, physical devices,
role authentication, cloud behavior or performance. Relief owns those gates and
the accepted numbered EN/TH PC/tablet/phone deck. No alternative deck was made.

## Relief handoff

Live **source dev candidate**: **http://127.0.0.1:5251/login**, started through the
existing guarded `scripts/local-test-server.mjs` with `PW_PORT=5251`. HTTP200 and
all 13 served runtime GLB hashes checked. Production build is separate as above.
All role sign-ins on this head remain **unverified** until Relief checks them.

All accounts below are local synthetic; password **LocalDemo!2026** for each.

| Role | Login choice | Identifier | Inspect |
| --- | --- | --- | --- |
| Student | Student → Sign in now | demo.student.ready | Journey first; then learner entry. Try each friend, stepper/Run, Pause, quiet/sound, fog hold, Map and immediate sign-in. |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | Immediate still/native form and family/calendar redirect. |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | Immediate still/native form and teacher studio redirect. |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | Immediate still/native form and operations redirect. |

Relief: gate real asset loading/KTX2 worker URLs and outline shaders; station and
portrait focus framing; keyboard/touch/Thai/contrast/zoom; silent default and
adult path; RM/Lite no-renderer downloads; hidden/resume; failure/late-load cleanup;
Low/Medium draw/triangle/texture/frame budgets and five entry/exit rounds. The
candidate adds no access: demo.student.ready still has Garden Q3 locked while
Train Q2 and Meadow Q1 are open. Preserve shared demo progress.

Teacher preview still waits for both the final Claude Train and this login gate,
one exact combined freeze, the populated upgrade rehearsal and the Owner's upload.
The live URL is local, not a Netlify update. No merge or cloud action occurred.
