# Momoiro Classroom

A React + Vite learning-platform prototype based on `design.md`, `designlearningplatform.md`, the supplied Momoiro brand specification, and the two AlphaPi/Buggy PDFs.

## Run

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. If its default port is occupied, Vite selects the next available port.

```sh
npm run build
npm run preview
```

## Included

- Learner classroom, class/unit selection, learning path, locked lessons, and saved progress.
- 12 lessons in three units, with 48 reading/activity steps and 12 retryable knowledge checks.
- Coding-first entry: Say hello, robot, then Light up your code. Robot introduction and connection follow before movement.
- Python coding directly inside all nine Python lessons: instructions and editor side by side on desktop, Lesson / Code & result views on smaller screens, shared saved drafts, and explicit worked-example/challenge-starter loading.
- A full Code studio with syntax highlighting, local execution, Buggy Ultra practice simulation, sensor controls, and .py import/download. Copy Python provides a manual handoff to the matching Walnut workspace.
- Saved lesson notes, optional prediction/observation responses, and downloadable source PDFs.
- A five-part learning cycle: predict, explore a worked example, build and check a sequence, create a new variation, then reflect and take a quiz.
- Annotated worked programs/plans, interactive block ordering, three graduated hints, retry feedback, visible worked-solution history, and independent creation goals.
- Saved practice arrangements and attempts alongside notes, responses, quiz feedback, and recaps.
- Four saved color themes: Space, Ocean, Sunshine, and Berry. Palette references come from `D:/LuauGame - Copy/src/palettes.css`; that project is read-only.
- Rounded layouts, locally bundled Nunito type, a friendly robot guide, and progress-based stars/chapter badges.
- Six teaching-admin sections: dashboard, classes, assignments, course list, accounts, and status tracker.
- Local class creation/search, catalog filtering, account batch controls, and teacher previews that do not change learner progress.
- Responsive layouts for ages 8-12, keyboard controls, and reduced-motion support. This is a design target, not a claim of usability testing with children.

## Main routes

| Route | Screen |
| --- | --- |
| `/courses` | Learner classroom |
| `/path` | Learning path |
| `/lesson?id=hello-robot` | First coding lesson |
| `/studio` | Free Python experiment |
| `/studio?id=hello-robot` | Lesson example and saved code draft |
| `/notebook` | Saved notes |
| `/resources` | Source PDFs and hardware guidance |
| `/admin/school` | Teaching dashboard |
| `/admin/school/class` | Class management |
| `/admin/school/homework` | Assignment evaluation |
| `/admin/school/course` | Course catalog |
| `/admin/school/student` | Account management |
| `/admin/school/account` | Account status tracker |

## Validation

```sh
npx playwright install chromium webkit
npm test -- --workers=4
npm run test:production
npm run test:mobile
npm run test:simulation
npm run test:boundaries
npm run test:playback
npm run test:robot
```

The browser suite covers learning progression, quiz retries, persistence, class scoping, teacher preview isolation, account changes, navigation, PDF responses, keyboard interaction, accessibility, and responsive layout. See `docs/qa-report.md` for the original baseline, `docs/qa-kids.md` for the theme revision, `docs/qa-lessons.md` for the guided lesson revision, `docs/qa-coding-first.md` for the prior entry-flow revision, and `docs/qa-curriculum.md` for the earlier 74-test result. The embedded lesson revision has 97 development browser checks and one production runtime check passing; see `docs/qa-lesson-studio.md` for coverage, rerun accounting, and limits. The unchanged simulator/boundary checks are recorded in `docs/qa-ide.md`. The production build passes. Independent source reviews are recorded in `docs/audit-curriculum.md`, `docs/audit-ide.md`, and the source-review section of `docs/lesson-studio.md`.

## Prototype boundaries

Data is stored in this browser's localStorage. Activity responses are personal thinking notes. The block builder checks the explicit target sequence for a particular exercise; it does not execute arbitrary Python or prove that a physical robot experiment was completed. Practice results and worked-solution use are recorded separately from the quiz stars. Open creation challenges use student/teacher review criteria, not automatic grading. There is no server, authentication, cross-device sync, or production permission system. Teacher and learner modes are demonstrations, not security boundaries. Admin account records are explicitly labeled samples. Assignment and class analytics show honest empty states until a real backend supplies data.

Code studio executes real Python in a browser worker with a clearly labeled, idealized Buggy Ultra simulation. Lesson walkthroughs and block exercises remain authored teaching activities. USB/Bluetooth connection to a physical robot is not implemented; Walnut Robotics is the verified official desktop app, and a public browser upload protocol has not been found. The older AlphaPi trainer and Ultra manual describe different models; the curriculum preserves that distinction. See `docs/content-sources.md` for page references and API ambiguities.

The new child-friendly direction supersedes the original square/pixel-only visual rules. The brand's original mascot files were not supplied. The interface uses a typographic lockup and original geometric robot illustrations. To reset the local demo, clear this site's browser storage; doing so also removes notes and progress.

## Backup before coding-first revision

`backups/20260925-145135-before-coding-first/` contains a verified project ZIP, a complete Git-history bundle, checksums, and restore instructions for commit `c41d59c`. It includes all 38 tracked files and the source PDFs. Generated files, dependencies, and browser-local learner data are excluded. Backups are kept locally and ignored by Git. See `docs/coding-first.md` for the sequence change.

The version before Code studio (`c30a413`) also has a verified complete-history bundle at `backups/20260925-before-code-studio/before-code-studio.bundle`.

## Curriculum method

See `docs/curriculum.md` for the progression, outcomes, teacher scaffolding, and source mapping. It adapts the mission, graduated support, feedback, and transfer approach observed in `D:/LuauGame - Copy` to Buggy Python. The separate Code studio now adds a Python runtime and a teaching simulation; the ordered-block exercise still checks an authored sequence. Existing lesson IDs remain stable so notes and progress stay linked to their lessons. Practice is stored separately under `momoiro.practice.v1`; teacher preview does not write learner drafts. New curriculum responses use `momoiro.responses.v2`. Earlier `v1` responses are retained unchanged and shown in an Earlier saved response disclosure, so old answers are not silently placed under new questions.

## Project map

- `src/App.jsx`: learner shell, classroom, notes, and resources.
- `src/LessonPlayer.jsx`: mission steps, worked examples, practice, creation challenges, saved thinking responses, quizzes, and recaps.
- `src/GuidedPractice.jsx`: accessible block ordering, feedback, hints, and saved practice history.
- `src/WorkedExample.jsx`: line-by-line explanations and authored expected traces.
- `src/CodeStudio.jsx`, `src/PythonEditor.jsx`, `src/studio.css`: runnable Python workspace, per-project drafts, and practice-world controls.
- `src/RobotPlayground.jsx`, `src/RobotReplica.jsx`, `src/playground.css`: compact robot replay, reference-based Ultra artwork, wheel animation and accessible controls.
- `src/runtime/robot-audio.js`, `src/runtime/robot-playback.js`: original sound previews and deterministic wheel intent.
- `src/runtime/`: disposable Python worker, bounded result handling, and documented Buggy Ultra simulation.
- `scripts/prepare-python.mjs`: copies pinned local runtime assets before development/build.
- `src/curriculum.css`: responsive learning-cycle and practice layouts.
- `src/ThemeChooser.jsx`, `src/themes.css`: saved theme selection and palette tokens.
- `src/KidIllustration.jsx`: original themed robot and laptop artwork.
- `src/Admin.jsx`: teaching tools and local demo administration.
- `src/data/lessons.json`: source-referenced curriculum.
- `src/styles.css`, `src/admin.css`: brand tokens and responsive styling.
- `public/`: source PDFs included in the production build.
- `tests/`: Playwright and axe accessibility checks.
- `docs/`: implementation decisions, source mapping, acceptance checklist, and audits.

Deployment needs an SPA fallback to `index.html` for client routes; serve existing assets and PDFs directly. Serve `/python/` assets directly as well. Development/build automatically prepares them from the pinned npm package; they are generated and ignored by Git. No external API key is required. See `docs/ide.md` for runtime limits and deployment details, `docs/lesson-studio.md` for the embedded learning flow, and `docs/walnut-local-integration.md` for the downloaded app investigation. The vendor application and extracted binaries are excluded from Git and deployment.

## Phones and iPads

The learner interface supports touch navigation and an in-lesson code workspace. Below 1200px, navigation collapses into a drawer and a sticky Lesson / Code & result switch keeps both views reachable. The code editor provides touch Undo, Redo, Indent, Outdent, punctuation and an automatically indented New line. Pair helpers put the cursor inside the pair and preserve selected text. Input text remains at least 16px on touch devices.

`npm run test:mobile` builds the production app and checks WebKit with iPhone/iPad profiles in portrait and landscape, plus Chromium with an Android phone profile. The 15 mobile checks pass, with 97 existing regression checks also passing; detailed rerun accounting is in the report. These are browser emulations on Windows, not certification on physical Apple/Android devices. See [mobile QA and device checklist](docs/qa-mobile.md).

A child can learn and run the simulated Python robot without a PC once this app is hosted at a public HTTPS address. The current `http://127.0.0.1:5174` preview works only on the development PC. A local Wi-Fi preview would still depend on that PC staying on. Hosting has not been published, and no Git push is required to prepare a production build. The host must serve existing `/python/` files directly and fall back to `index.html` for lesson routes.

Internet is needed to load the site and Python runtime; there is no guaranteed offline mode. Drafts and progress stay in the same browser on the same device, with no account sync. Physical robot control remains a separate Walnut Robotics workflow; phone/iPad lesson support does not imply USB/Bluetooth robot support.

## Choose where code runs

Both the embedded lesson workspace and full Code Studio now have **Web simulator** and **Real robot** choices. The web option executes Python and shows the simulated screen, lights, position and action log. The robot option preserves the same editable draft and provides Copy/Download for Walnut plus a model-aware upload guide. It always says **Not uploaded** because this website has no verified direct robot connection.

Switching away from an active simulation stops its worker; returning to web mode keeps a completed result only while the code and simulated inputs are unchanged. The editor shortcut follows the selected mode: execute the web simulation, or focus the Walnut guide. Each newly opened workspace defaults to web mode. See [run destination behavior and QA](docs/run-destinations.md).

The owner is working remotely without the robot; physical upload testing is deferred. Completing the direct-upload integration still needs the exact model/firmware, a verified transport/API, and hardware testing. The downloaded vendor app and private internal callbacks are not bundled or treated as a public upload API.

## Watch your robot program

In a lesson or Code Studio, choose **Web simulator**, run your Python, then **Watch run**. Switch between **Play mat** and **Robot board**, pause or step through actions, and enlarge the playground. **Load moving demo** provides a ready-to-edit route with lights and turns. Final results remain separate from the replay. See [playground behavior and QA](docs/robot-playground.md) for model limits and validation.

The Robot board view now follows the actual Ultra reference shape. Wheels visibly rotate with movement commands; the speaker switch enables synthesized sound previews and a gentle motor hum. **Inspect robot** includes a picker for all 14 sound names and volume. These previews are not verified firmware recordings. The compact workspace keeps code and replay primary, with tools and detailed readings in disclosures. Physical phone audio and robot calibration remain untested.
