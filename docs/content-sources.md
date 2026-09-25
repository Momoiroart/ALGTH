# Curriculum sources and scope

The 12 lessons in `src/data/lessons.json` are original teaching adaptations of the two PDFs supplied in this workspace. They form three units of four lessons: meet/setup/output, movement/input/sensing, and vision/variables/project/reflection. Durations are author estimates, not claims from the PDFs. Lesson quizzes and exercises are authored for this prototype.

## Sources

- `Train The Trainer - AlphaPi Buggy.pdf`: 53 PDF pages. Used for the introductory context, learning progression, classroom setup, line-following concepts, map construction, and care guidance.
- `Buggy_Ultra_Python_API_Manual_Fixed.pdf`: 5 PDF pages. Used as the authority for the Python function names, arguments, and return values included in this course.

Every lesson includes a `source` object identifying its document(s) and 1-based PDF pages. Full text was extracted with pypdf into `tmp/pdfs/` for verification. The trainer PDF produced recoverable incorrect-object-offset warnings; extraction completed for all 53 pages. Some trainer pages are mostly images, so the curriculum only uses statements available in the extracted source text; it does not reconstruct unobserved diagram details.

## Hardware differences are preserved

The sources describe different hardware profiles. The trainer's AlphaPi specification lists five line sensors, a dot-matrix display, and two motors. The Ultra manual describes seven line sensor readings, a 2.8-inch display, and four wheel outputs. The course explicitly targets the supplied Ultra API for code and labels trainer-model connection/status instructions. It does not transplant the trainer's 300% speed into the Ultra API's 0–100 speed range.

## API ambiguities and bounded examples

- `move` has conflicting default-speed labels (signature 15, parameter description 30). All lessons pass speed explicitly.
- `turn` gives angle limits of -360..360 in one column and -1080..1080 in another. The course uses only 90 degrees, valid under either description.
- `turn_around` disagrees about accepted mode strings. It is not used.
- Wheel speed validation and clamping descriptions are inconsistent. Direct wheel-control examples are not included.
- The manual names the onboard core module but supplies no verified Python import statement or initialization sequence. Snippets are explicitly for a configured Ultra environment; no import was invented.
- Onboard and external camera return strings differ. The course uses onboard calls and explains the distinction.
- Ultrasonic 3001 and camera None are treated as missing/out-of-range results, not successful detections.
- The distance-warning example checks once and is clearly labeled as a teaching exercise, not a continuous protective controller.
- The counter example counts near readings, not unique obstacles. This distinction is stated in the lesson.
- No firmware download, warranty duration, or calibration executable is recommended. The trainer contains inconsistent warranty claims and historical setup links unnecessary for this learning prototype.

## Schema

The JSON root is an array. Each lesson has `id` (stable slug), `title`, `unit` (1–3), `duration` (estimated minutes), `summary`, `objectives` (string array), `steps` (objects with `title`, `body`, and optional `code`), `quiz` (`question`, `options`, zero-based `answer`, `explanation`), and `source` (`document`, `pages`). Each lesson has four learning steps and one quiz.

The web app is a lesson reader and knowledge-check prototype. Snippets are not executed in the browser, no robot is paired, and no hardware validation is claimed. Hardware-dependent examples should be tested in the appropriate classroom environment.
