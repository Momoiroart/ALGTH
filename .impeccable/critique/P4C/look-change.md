# P4·C Look Changes (Old vs New)

| Part | Old Build | New Build (P4·C) | Disposition |
|---|---|---|---|
| Class Overview Layout | Single-column form with scattered drop-downs, plain text links for "Change course" and "Edit class details" | 3 clean cards based on approved target (Pupils and parents, Lessons, Class details) using Claude's kit pieces (`SectionCard`, `PupilRow`, `DetailRow`) | Keep New |
| Class Setup Status | None (admin had to hunt across tabs to see what was missing) | `StatusBand` kit piece under the class title showing 4 steps (Lessons, Pupils, Parents, Class details) with ONE prominent Next button | Keep New |
| Adding Pupils | 3 small radio pills with nested inline forms | 3 bold, labelled action buttons (`WizardButton`) inside the Pupils card: Add existing pupil, Make new pupil account, Add pupil without login | Keep New |
| Pupil Account States | Plain table row with status word | `PupilRow` kit piece: round initial badge, name, monospace username, state pill, one-press "New first password" button, parent link section | Keep New |
| Parent Linking | Buried under separate Families menu | Directly on each pupil's row: shows linked parent name, or amber consequence message with "Link a parent" button | Keep New |
| Lessons Card | Plain table with text | Course name, confirmed pay rate line, progress bar showing lessons given vs total, and "Give or change lessons" button | Keep New |
| Class Details Editing | Full 10-field form opened on the page | 4 clean `DetailRow` items (Teacher, Room, Times, Course), each with its own "Change" button; focused 1-field picker for teacher | Keep New |
| Wizard Step 1 Course Selection | Plain `ChoiceCard` with a separate alert box below for unready courses | Claude's `CourseCard` (P4-o) kit piece: lesson count, confirmed pay rate and teacher count, or "Set up pay and teachers" button inside the card | Keep New |
