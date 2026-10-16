# Visual course and lesson-map reference study

12 October 2026. A bounded application of replica-recon and UI/UX Pro Max for the Owner's explicit course → module → illustrated lesson journey request. This is a pattern study, not a clone or a new curriculum design. Only public official documentation was read; no accounts, application bundles, private APIs or external artwork were used.

## Sources and evidence limits

| Source | Observed in the public source | Limit |
| --- | --- | --- |
| [Duolingo: home-screen redesign](https://blog.duolingo.com/new-duolingo-home-screen-design/) | A winding sequence of lesson markers; smaller units; character appearances; completed lessons can be revisited; a return-to-current-position control is described. | This documents the 2022 design, not every current app variant. Its language-learning sequencing does not establish an ordering rule for our courses. |
| [Nintendo: Super Mario Bros. Wonder tips](https://www.nintendo.com/au/news-and-articles/super-mario-bros-wonder-heres-a-few-tips-for-secret-seekers/) | World-map navigation, a course overview and explicit completion checkmarks are described. | An official game guide, not a usability study. The article's image endpoint failed to load; no fine visual measurements are claimed. |
| Local UI/UX Pro Max search: `navigation hierarchy progress map` | Breadcrumbs for deeper navigation, progress indicators, heading hierarchy, unobscured content and a consistent type scale. | Design guidance, not observed behavior of either reference product. |

## Five decisions for this implementation

1. **Make the destination recognizable before entering.** Each course gets an original island illustration, its actual title, visible progress and one clear entry action. This is our inference from the overview/detail pattern; neither reference establishes our course-selector layout.
2. **Give each module a bounded map.** Course → module → lesson remains explicit. Show only the selected module's real lessons, with a return to the module overview. The selected journey replaces the large overview rather than hiding below a second large world view. This adapts small-unit grouping to the Owner's complaint about endless scrolling.
3. **Draw a route between real lessons.** Use a winding dotted connection, numbered lesson stops and a visible terminal marker. Use original island renders as scenery. The path describes display order; it does not invent prerequisites, rewards or unlock rules.
4. **Make progress readable without color or hover.** Visible lesson titles, completed checks, current-position emphasis and locked explanations carry meaning. Keep genuine links for playable lessons and buttons for lock explanations. All art remains decorative to assistive technology when adjacent text provides its meaning.
5. **Keep orientation outside the illustration.** Course/module names and return actions stay in normal document flow, readable in Thai and English. On phones, simplify the route's geometry and scenery while retaining the same ordered destinations, touch targets and keyboard order. Reduced motion keeps the full choice experience.

Decisions 1–5 are adaptations for this project, not claims that the reference products use our layout or guarantee better learning outcomes.

## Screen and flow inventory

| ID | Screen | Entry / purpose | States to preserve |
| --- | --- | --- | --- |
| S01 | Course destinations | `/learn/courses`; choose an available course visually | Loading, error, no lessons here, class scope, populated |
| S02 | Module islands | `?course=<id>`; choose one module | Current/completed/locked counts, no selected lesson path, class scope |
| S03 | Lesson journey | `?course=<id>&unit=<id>`; choose or resume a lesson | Ready, current, completed, mastered, locked explanation, empty module |
| S04 | Lesson workspace | Existing lesson URL | Existing access checks and lesson behavior unchanged |

F01: S01 → S02 → S03 → S04, three destination choices. F02: S03 → S02 → S01, explicit return links. Browser Back and legacy unit deep links remain valid. Locked lessons explain availability without opening the lesson.

## Component and data boundaries

Course destination, module island, lesson waypoint, dotted route, current marker, completion/lock indicator, and return control are presentation components over existing `CourseMap`/`MapLesson` data. Data confidence is high: `courseMapModel.ts` defines course IDs, module IDs, lesson order and all five lesson states. `courseSelection` restricts the chosen class/course/module. No new entities, database writes or inferred progress are needed.

Must: illustrated course selection, selected-module journey, honest state labels, preserved access/navigation, responsive Thai/English. Should: distinct scene composition, clear next stop and calm interaction feedback. Skip: copied brands/characters/maps, paid reward mechanics, open-world roaming, curriculum reordering and new paid assets.

Scope is three existing selection surfaces and their navigation, not a new game engine. Hard parts are readable long Thai labels, route/waypoint alignment at narrow widths, and accurate current/locked states. Validate these against the existing mocked review harness; screenshots do not prove real sign-in, access control or hosted acceptance.
