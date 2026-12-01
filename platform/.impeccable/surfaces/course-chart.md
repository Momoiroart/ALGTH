---
version: 1
slug: "course-chart"
primary_target: "apps/web/src/features/student/chart/CourseChart.tsx"
related_targets: ["apps/web/src/features/student/chart/ModuleSea.tsx"]
---

# CourseChart and ModuleSea — Phase 0.5, 2 December 2026

Mode: Operate with living illustrated destinations.

THESIS: Choose a course, then its world, without overlapping navigation. Desktop ≥500px retains the living sea chart and distinct island materials. Future target below 500px is a dedicated vertical scrollable adventure list/path, including 320px; this foundation does not implement it.

ModuleSea shows three distinct Coding Knight worlds. Resolve explicit localized World 1–3 titles through the asset registry: Linear Algorithms / Lantern Isles, Loops / Frost Peak & Dragon Tower, ScratchJr Adventure / ผจญภัย ScratchJr. Keep course → unit → lesson context and existing access/progress. Route is `/learn/courses?course=...&unit=...`, not a new module parameter. Whole islands frame cleanly at 320/375/768/1440/1920px+.

TH/EN i18n; Nunito + Sarabun + JetBrains Mono; Thai ≥1.5 line-height (body 1.6–1.8); learner targets ≥48×48px everywhere; text ≥4.5:1; focus clear of bottom nav; no horizontal page overflow, overlapping pins, console errors or axe target-size/color-contrast violations. WCAG 2.2 AA 320–1920 is additive to existing 2K/TV and bilingual/theme gates. Calm/reduced has zero animation/shake, Lite/static fallback retains all navigation and state. No black-square props; alpha or themed frames. Future ScratchJr drag/gameplay remains undelivered. Preserve learner amethyst and staff pine, no parent identity migration.

FINISH: Browser comparisons, exact-candidate test/build/axe/tool proof and Owner gate; not satisfied by context files.
