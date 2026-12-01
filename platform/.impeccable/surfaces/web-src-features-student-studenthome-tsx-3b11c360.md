---
version: 1
slug: "web-src-features-student-studenthome-tsx-3b11c360"
primary_target: "apps/web/src/features/student/StudentHome.tsx"
related_targets: ["apps/web/src/features/student/chart/LessonJourney.tsx","apps/web/src/features/student/chart/CourseDestinations.tsx"]
---

# Learner course and lesson navigation

Scope: `/learn/courses`, using the existing Lantern Isles identity. Mode: Operate with illustrated destinations. Children choose a course, one module, then a lesson; Thai and English, keyboard, tablet and phone all remain first-class. This extends the existing app, not its global design system.

## Direction contract

THESIS: Make course choices recognizable as destinations and a module readable as a bounded journey. Replace the plain course list and disconnected lesson cards with original island imagery connected by a dotted route.

OWN-WORLD: Existing Nunito/Sarabun typography, teal ink, warm chart paper, muted sea greens/blues, purple current-action emphasis, original detailed island renders and current character portraits. Native links and explicit state labels carry every action.

STORY: Choose the illustrated course; explore only its module islands; enter one module's trail. Follow numbered stops or revisit a finished lesson. Locked stops explain availability without pretending to open.

FIRST VIEWPORT: Substantial illustrated course destinations on desktop, stacked on phone. Each contains a scene, actual title, module/lesson counts and one entry action. In a module, its title and real counts precede a winding trail, adapting without overlap at tablet/phone sizes. Selecting a module replaces the overview rather than stacking two large maps. The dated foundation briefs specify current desktop sea-chart and future <500px list requirements rather than freezing the former two-card/three-column counts.

FORM: Code-led extension; form pinned by the Owner's pirate-map/dot-to-dot instruction. No generated concept seed or external design assets. Signature interaction is course → module → illustrated lesson route with native Back and a focused module heading.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Assets and evidence

All imagery is reused original project art. Island images come from `apps/web/src/features/auth/journey/assets/props-r3/maps/manifest.json`; characters from the current `RevisedFriendArt` delivery. No raster, GLB, paid task or upload was added for this extension. Global DESIGN.md is preserved; the finish documenter checks the actual scoped implementation against its incumbent styles.

Public pattern research and limits: `LEARNER_MAP_REFERENCE.md`. Reproducible review: `tests/review/visual-learning-r10.review.ts`. Actual authentication and access-control acceptance remain outside the mocked visual evidence.

## Phase 0.5 clarification — 2 December 2026

Consolidated from the app-local brief with platform-relative targets; original retained. Sarabun replaces the obsolete Noto Sans Thai reference. Apply the dated platform design requirements and the course-chart/module-journey briefs: registry titles, whole-island framing, alpha/themed props, ≥48px learner targets, Thai ≥1.5, TH/EN, calm/Lite functional fallback and additive WCAG 320–1920 plus larger gate matrix. Future mobile list/ScratchJr drag mechanics remain unimplemented by foundation. Historical evidence paths above are retained as provenance, not fresh acceptance.
