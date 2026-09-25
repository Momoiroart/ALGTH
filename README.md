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
npx playwright install chromium
npm test -- --workers=4
```

The browser suite covers learning progression, quiz retries, persistence, class scoping, teacher preview isolation, account changes, navigation, PDF responses, keyboard interaction, accessibility, and responsive layout. See `docs/qa-report.md` for the original baseline, `docs/qa-kids.md` for the theme revision, `docs/qa-lessons.md` for the guided lesson revision, `docs/qa-coding-first.md` for the prior entry-flow revision, and `docs/qa-curriculum.md` for the latest 74-test result and validation limits. The production build passes. Independent source review is recorded in `docs/audit-curriculum.md`.

## Prototype boundaries

Data is stored in this browser's localStorage. Activity responses are personal thinking notes. The block builder checks the explicit target sequence for a particular exercise; it does not execute arbitrary Python or prove that a physical robot experiment was completed. Practice results and worked-solution use are recorded separately from the quiz stars. Open creation challenges use student/teacher review criteria, not automatic grading. There is no server, authentication, cross-device sync, or production permission system. Teacher and learner modes are demonstrations, not security boundaries. Admin account records are explicitly labeled samples. Assignment and class analytics show honest empty states until a real backend supplies data.

Python snippets are teaching examples for a configured Buggy Ultra hardware environment. They are not executed in the browser. The older AlphaPi trainer and Ultra manual describe different models; the curriculum preserves that distinction. See `docs/content-sources.md` for page references and API ambiguities.

The new child-friendly direction supersedes the original square/pixel-only visual rules. The brand's original mascot files were not supplied. The interface uses a typographic lockup and original geometric robot illustrations. To reset the local demo, clear this site's browser storage; doing so also removes notes and progress.

## Backup before coding-first revision

`backups/20260925-145135-before-coding-first/` contains a verified project ZIP, a complete Git-history bundle, checksums, and restore instructions for commit `c41d59c`. It includes all 38 tracked files and the source PDFs. Generated files, dependencies, and browser-local learner data are excluded. Backups are kept locally and ignored by Git. See `docs/coding-first.md` for the sequence change.

## Curriculum method

See `docs/curriculum.md` for the progression, outcomes, teacher scaffolding, and source mapping. It adapts the mission, graduated support, feedback, and transfer approach observed in `D:/LuauGame - Copy` to Buggy Python. No Luau runtime or robot simulator is embedded. Existing lesson IDs remain stable so notes and progress stay linked to their lessons. Practice is stored separately under `momoiro.practice.v1`; teacher preview does not write learner drafts. New curriculum responses use `momoiro.responses.v2`. Earlier `v1` responses are retained unchanged and shown in an Earlier saved response disclosure, so old answers are not silently placed under new questions.

## Project map

- `src/App.jsx`: learner shell, classroom, notes, and resources.
- `src/LessonPlayer.jsx`: mission steps, worked examples, practice, creation challenges, saved thinking responses, quizzes, and recaps.
- `src/GuidedPractice.jsx`: accessible block ordering, feedback, hints, and saved practice history.
- `src/WorkedExample.jsx`: line-by-line explanations and authored expected traces.
- `src/curriculum.css`: responsive learning-cycle and practice layouts.
- `src/ThemeChooser.jsx`, `src/themes.css`: saved theme selection and palette tokens.
- `src/KidIllustration.jsx`: original themed robot and laptop artwork.
- `src/Admin.jsx`: teaching tools and local demo administration.
- `src/data/lessons.json`: source-referenced curriculum.
- `src/styles.css`, `src/admin.css`: brand tokens and responsive styling.
- `public/`: source PDFs included in the production build.
- `tests/`: Playwright and axe accessibility checks.
- `docs/`: implementation decisions, source mapping, acceptance checklist, and audits.

Deployment needs an SPA fallback to `index.html` for client routes; serve existing assets and PDFs directly. No external API key is required.
