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
- Saved lesson notes and downloadable source PDFs.
- Six teaching-admin sections: dashboard, classes, assignments, course list, accounts, and status tracker.
- Local class creation/search, catalog filtering, account batch controls, and teacher previews that do not change learner progress.
- Responsive Momoiro teaching design, locally bundled fonts, accessible keyboard controls, and reduced-motion support.

## Main routes

| Route | Screen |
| --- | --- |
| `/courses` | Learner classroom |
| `/path` | Learning path |
| `/lesson?id=meet-your-buggy` | Lesson player |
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

The browser suite covers learning progression, quiz retries, persistence, class scoping, teacher preview isolation, account changes, navigation, PDF responses, keyboard interaction, accessibility, and responsive layout. See `docs/qa-report.md` for actual results and limitations.

## Prototype boundaries

Data is stored in this browser's localStorage. There is no server, authentication, cross-device sync, or production permission system. Teacher and learner modes are demonstrations, not security boundaries. Admin account records are explicitly labeled samples. Assignment and class analytics show honest empty states until a real backend supplies data.

Python snippets are teaching examples for a configured Buggy Ultra hardware environment. They are not executed in the browser. The older AlphaPi trainer and Ultra manual describe different models; the curriculum preserves that distinction. See `docs/content-sources.md` for page references and API ambiguities.

The brand's original mascot files were not supplied. The interface uses a typographic lockup and original geometric robot illustrations. To reset the local demo, clear this site's browser storage; doing so also removes notes and progress.

## Project map

- `src/App.jsx`: learner shell, classroom, lessons, notes, and resources.
- `src/Admin.jsx`: teaching tools and local demo administration.
- `src/data/lessons.json`: source-referenced curriculum.
- `src/styles.css`, `src/admin.css`: brand tokens and responsive styling.
- `public/`: source PDFs included in the production build.
- `tests/`: Playwright and axe accessibility checks.
- `docs/`: implementation decisions, source mapping, acceptance checklist, and audits.

Deployment needs an SPA fallback to `index.html` for client routes; serve existing assets and PDFs directly. No external API key is required.
