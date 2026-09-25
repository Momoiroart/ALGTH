# Momoiro Classroom implementation

## Source priority
1. design.md and designlearningplatform.md: teacher administration and learner classroom behavior.
2. momoiro-brand-spec.md: visual identity, with the low-intensity teaching exception.
3. Algonova Demo UI Spec.md: supporting accessibility and meaningful demo interaction requirements.
4. Both PDFs: lesson source material; Ultra API manual governs Ultra code where hardware differs.

## First release
React + Vite, approved by the user. Learner course grid, class/unit filters, sequential lessons, knowledge checks, locally persisted learning progress, notebook, resources, and six teacher administration sections. Local demo data is clearly distinguished from real school records. No server, production authentication, remote classrooms, or hardware execution is implied.

## Visual direction
Paper light mode; wine headings; ink borders; mauve/blush surfaces. Pixelify Sans for teaching text/headings, Silkscreen for short labels, system monospace for code. Hard 2px borders, square corners, solid offset shadows, eight-pixel spacing. Source logo artwork was not supplied, so use a typographic Momoiro lockup and original classroom robot motifs rather than inventing an official mascot.

UI/UX Pro Max education search fit the product category but its clay styling and suggested colors conflict with the supplied brand. Brand tokens take precedence; retain applicable keyboard, contrast, responsive layout, and interaction guidance.

## Data boundaries
Browser-local progress and demo administration data are for a prototype only. No actual learner accounts, credentials, email messages, or hardware commands are created. Lesson code is readable/copyable and intended for the documented hardware environment.

## Kids revision (25 September 2026)

The later user request for ages 8-12, multiple themes, and fewer square boxes supersedes the initial strict pixel design. Palette tokens were read from `D:/LuauGame - Copy/src/palettes.css` and its brand-deck root styles: Algorithmics -> Space, Ocean -> Ocean, Sunrise -> Sunshine, Momoiro -> Berry. Rounded Nunito typography, softer cards, original robot artwork, and genuinely earned stars replace the earlier high pixel intensity.

The reference project's lesson page (`src/App.tsx`, `src/types.ts`) was inspected read-only. Its mission/predict/hint/check/recap/remix pattern informs the robotics lesson reader. Robot code is still not executed here. Written activity responses are saved separately from completion, and teacher previews leave learner response storage unchanged.


## Mission curriculum revision

The next lesson revision replaces isolated examples with four teaching phases: Predict, Explore, Build, and Create, followed by the existing knowledge check. `docs/curriculum.md` maps each lesson's concept, worked trace, sequence task, and changed-goal challenge. `docs/audit-curriculum.md` records source and semantic verification.

`WorkedExample` explains each line and its expected result. `GuidedPractice` provides a keyboard-accessible block bank and sequence controls, specific retry guidance, graduated hints, and explicit worked-solution history. It checks an authored target order; it does not execute Python. Free-form creations are saved for learner/teacher review against the stated criteria.

Practice drafts use `momoiro.practice.v1`; new written answers use `momoiro.responses.v2`. Earlier v1 answers remain read-only under Earlier saved response, avoiding accidental reuse under changed questions. Notes and progress retain their stores and stable lesson IDs. Preview/learner mode is part of the component key so same-lesson browser-history changes cannot carry preview drafts into learner writes.

The user requested a local commit only; no remote push is part of this revision.

## Code studio revision

The independent `/studio` route now executes Python locally and models the documented Buggy Ultra commands. It has isolated lesson drafts, preview isolation, sensor controls, recoverable errors, Stop, deadlines, and import/download. Earlier descriptions of non-execution apply to the reader and block builder, not the new Code studio. Physical connection remains unsupported pending a verified Walnut protocol; see `ide.md` and `ide-simulation.md`.
