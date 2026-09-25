# Kid-friendly learning design - revision contract

## Direction and authority

Audience: children aged 8-12 learning robotics with a teacher. Make the platform friendly, calm, readable, and easy to act on: softer rounded shapes, clear next actions, and a choice of colorful palettes.

The user's latest direction explicitly overrides the original Momoiro prohibition on new hues, rounded corners, and soft styling. Preserve the Momoiro name, helpful voice, source-based lessons, and working learner/teacher flows. Do not reintroduce the old restrictions as QA failures.

Reference read: `D:\LuauGame - Copy\src\palettes.css`. It provides Algorithmics (purple), Ocean (teal), and Sunrise (warm) interface palettes, each with paired light/dark tokens. Its settings controls use 44px targets, 11-20px rounding, and named focus/action colors. Palette changes affect interface colors, not curriculum or progress.

UI/UX Pro Max search verified Claymorphism as a suitable children's education style, with 16-24px rounding and readable contrasting text. Its generated sales-page pattern was rejected as unrelated. Use the user's exact reference colors; do not replace them with generic suggested palettes or add elaborate 3D effects.

## Palette mapping

| Reference | Background | Text | Primary action | On action | Focus |
|---|---|---|---|---|---|
| Algorithmics | `#F7F8FC` | `#1B2940` | `#6A28BD` | `#FFFFFF` | `#6120B1` |
| Ocean | `#F2F9F8` | `#183848` | `#075D80` | `#FFFFFF` | `#075D80` |
| Sunrise | `#FFF8F0` | `#49322E` | `#925021` | `#FFFFFF` | `#8A431D` |

Use semantic variables such as `--action-bg`, `--action-text`, `--focus`, `--shadow`, `--goal-bg`, `--daily-bg`, and `--challenge-bg`. Primary controls need their own foreground/background pairing; do not reuse a decorative pastel as button text. If the existing Momoiro palette remains as a fourth option, it must receive the same complete token mapping.

## Acceptance checks

### Visual and interaction

- [x] The main learner screen looks softer through rounded cards/panels, rounded action buttons, lighter borders/shadows, and a friendlier type hierarchy-not color changes alone.
- [x] Cards/panels generally use 16-24px radii; inputs/actions use consistent smaller rounding. Keep related surfaces consistent across learner, lesson, notebook, resources, and teacher views.
- [x] Lesson text is approximately 18px with 1.5-1.7 line-height and comfortable paragraph width. Labels and meaningful metadata remain at least 12px, with 14px preferred for main controls; code remains selectable and readable.
- [x] A labeled palette selector exposes at least the three reference options. Selected state is clear; changing it updates the entire visible interface immediately and persists after reload.
- [x] Palette changes preserve notes, completed lessons, class selection, and current lesson position.
- [x] Buttons use at least 44px targets with adequate spacing. Locked lessons explain the next step and remain locked.
- [x] Primary lesson action is easy to locate. Page titles, lesson numbers, and progress are expressed with words/numbers as well as color.
- [ ] Preference controls work by keyboard and remain usable at 375px. If presented as a popup, Escape closes it and focus returns to its trigger.
- [ ] Focus rings, text, selected states, code blocks, disabled controls, and feedback remain readable in every exposed palette. Normal text targets 4.5:1; large text and meaningful UI graphics target 3:1.
- [x] Do not add unimplemented theme modes. If dark mode is exposed, independently audit each palette in dark mode with its matching reference tokens.
- [ ] No clipping, overlap, or document horizontal scrolling at 375, 768, and 1440px; enlarged text still allows tasks to be completed.
- [x] Reduced motion remains supported. No confetti, auto-playing animation, countdown, streak pressure, or sound is needed to make the app feel playful.

### Age-appropriate teaching

- [ ] Learner-facing instructions use short sentences, concrete actions, and one main idea at a time. Praise effort without implying a wrong answer is failure.
- [x] Technical terms are explained on first use or through a clearly visible helper. Keep real code identifiers unchanged.
- [x] Quizzes retain retries and a clear explanation; completion is not faked for appearance.
- [x] Hardware instructions keep the distinction between AlphaPi and Ultra. Code does not run in this browser; ask the teacher when model/setup differs.
- [x] Existing PDF citations and hardware/API accuracy survive the revision.

### Regression gate

- [ ] Existing learner completion, locking, progress persistence, notes, teacher preview isolation, class creation/filtering, batch account changes, and source PDF tests stay green.
- [ ] Accessibility checks cover each exposed palette on learner and lesson surfaces; teacher routes receive at least representative theme checks.
- [ ] Updated desktop/mobile screenshots are visually inspected after automated tests pass.

## Content review notes

The original curriculum is accurate but some explanatory prose is adult-facing. Improve support around these existing terms without changing API behavior:

- `API`: explain as the robot's command guide.
- `Boolean`: a yes-or-no answer written `True` or `False`.
- `luminance`: brightness; keep the real `luminance` argument in code.
- `blocking`: the robot waits for this instruction to finish before the next one.
- `threshold`: the cutoff number that changes a decision.
- `sentinel` / `out of range`: a special answer meaning the sensor could not measure, not a real distance.
- `branch`, `identifier`, `configured environment`, `firmware`, and `dominant`: explain in everyday language when needed.

For example, the objective "Distinguish AlphaPi and Buggy Ultra hardware" can become "Check which kind of Buggy you have." A teacher-facing hardware note can keep the detailed five-versus-seven-sensor distinction. Do not hide necessary model differences or change documented argument values while simplifying prose.

A plain-language helper around the existing lessons is a reasonable first implementation. Do not claim the whole curriculum has been tested with children or fully rewritten for every reading level unless that work was actually done.

## Independent source audit - revised implementation

Intent: make the working robotics classroom friendlier for ages 8-12 without disturbing progress or teacher workflows. A token-based theme system, rounded layouts, one consistent illustration family, and a small glossary are a sufficient first UI revision. A 3D scene or new reward backend would add unnecessary scope.

### Verified in source

- `src/ThemeChooser.jsx:4-9` maps the local reference to child-friendly names: Space = Algorithmics, Ocean = Ocean, Sunshine = Sunrise, plus Berry for Momoiro. `themes.css` records the mapping and separates action, focus, surface, illustration, and supporting colors.
- `ThemeChooser.jsx:13-28` validates persisted theme IDs, updates only `document.documentElement.dataset.palette`, and uses a dedicated `momoiro.theme.v1` key. The theme control does not mutate lesson, class, or note state. Unsupported saved IDs fall back to Space; storage failure is communicated honestly.
- `ThemeChooser.jsx:35-46` uses a named native modal dialog, labeled pressed-state theme buttons, and explicit Close/Done actions. Escape/focus-return behavior still needs the browser QA result.
- `src/KidIllustration.jsx` replaces sharp pixel art with original rounded robot/laptop motifs and themed decorative shapes. The artwork is decorative (`aria-hidden`) and does not claim to be the supplied official Momoiro mascot.
- `src/styles.css:2-10` gives controls 12-14px radii, cards/panels generally 20-24px, larger hero/modal surfaces 24-28px, softer shadows, and semantic colors. Teacher surfaces receive matching overrides.
- `src/main.jsx` loads Nunito locally through `@fontsource` in the weights actually used. Core lesson prose is 18px with generous spacing; code is selectable monospace.
- `src/App.jsx:86` adds an expandable plain-language word helper for API, Boolean, luminance, blocking, and threshold. Existing source references, retry behavior, and hardware limits remain present.
- Stars derive from completed lessons and badges from completed chapters, rather than independent counters that could inflate on repeat quizzes. Rewards do not decay or impose time pressure.

### Source contrast check

Calculated WCAG relative-luminance contrast for seven semantic text pairs in each of the four palettes: ink/paper, muted/surface, wine/blush, action text/action background, goal text/background, daily text/background, and challenge text/background. All 28 pairs exceed 4.5:1. The minimum pair per palette was Space 6.13:1, Ocean 5.93:1, Sunshine 6.19:1, Berry 6.36:1. Runtime hover/disabled/composited states still require browser checks.

### Findings fixed and source-reverified

1. **Visible punctuation corruption resolved.** Previously several contractions in `src/App.jsx` contained literal question marks. The implementation owner rewrote those strings with safe Unicode escapes. A repeat source scan found none of the seven corrupted fragments. No U+FFFD or common mojibake sequences were found in the revised UI files.
2. **Mobile menu target corrected.** The final `.mobile-menu` CSS rule is `width:44px; min-width:44px; padding:8px`, preserving the minimum touch target. Header fit remains part of browser QA.
3. **Small metadata corrected.** All literal nonzero `font-size` values below 12px were removed from `src/styles.css`. Source references are 12px, core lesson paragraphs remain 18px, and principal controls use larger type. The accepted hierarchy is now 12px minimum metadata with 14px preferred for main labels, rather than claiming every caption is 14px.
4. **Berry selected chapter labels use a semantic pairing.** The selected chapter foreground was moved to `--goal-ink`; the original muted-on-pink pairing was unsuitable. Full browser palette audits verify composed and state-specific contrast.

### Deliberate staging and limits

The current technical lesson paragraphs are not treated as blockers to this UI pass: the implementation owner explicitly scheduled the lesson-language revision after UI QA. Predict/hint/recap patterns from the Luau reference and clearer per-lesson wording should be audited with that later content revision. The glossary is verified now; a full child reading-level rewrite and testing with real children are not claimed.

### Current verdict

Source audit passes for this UI revision. The palette system, soft layout, lesson glossary, truthful rewards, punctuation, readable metadata, and mobile target fixes are present in the traced code. No actionable source blocker remains. Palette/browser regression checks and final screenshot inspection are pending with the QA agent; the separately scheduled lesson-language revision is not claimed complete here.
