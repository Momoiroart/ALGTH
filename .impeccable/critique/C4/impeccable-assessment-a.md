# Impeccable critique · Assessment A (isolated design review)

**Target:** Coding Knight C4 L4/L5 no-save lesson pane. **Mode:** Operate/Experience hybrid (learners operate a puzzle within a story-world game). **Approved basis:** C1 Coding Knight board concept + PLAN_NOW CK requirements. This is not a paired-target score.

**Evidence limits:** review based on supplied opened L4/L5 pane captures. Exact C1 reference artwork views were not opened. Captures are `.kp-ours` element crops, not whole-app viewports. No overall visual score assigned.

## Design-specificity verdict
Partially specific to the stated Coding Knight basis; exact C1 art fidelity remains unverified. Push/Sword, crate bridge, guardian and rubble are mechanics-specific rather than generic T1 lesson content. Without the actual C1 reference artwork and whole-screen views, composition and asset match cannot be confirmed.

## Nielsen heuristics (0–4; no overall score)
1. Visibility of system status — **2/4**. Stage/action status exists; horizontally scrolling trail hides later stages. Broader context is not in the crops.
2. Match to real world — **3/4**. Push/Sword and crate bridge are direct labels/metaphors; guardian/rubble forms are distinct. Exact concept-art correspondence unverified.
3. User control and freedom — **2/4**. No-save pane is in scope, but recovery/undo behavior is not established by these captures; trail scrolling limits overview.
4. Consistency and standards — **2/4**. Stage 1 begins flush-left while later active stages center; desktop inline vs. phone full-row actions are reasonable, but the stage transition is spatially inconsistent.
5. Error prevention — **2/4**. Action labels and board distinctions reduce ambiguity, but prevention of invalid actions is not established in the screenshots.
6. Recognition rather than recall — **3/4**. Explicit labels and differentiated obstacle art support recognition; hidden later stops add recall/navigation cost.
7. Flexibility and efficiency — **2/4**. Responsive actions are available; stage overview requires horizontal scrolling; shortcuts/learner preferences are not assessed.
8. Aesthetic and minimalist design — **3/4**. Labeled action controls and tokenized states feel deliberate; full-screen density cannot be judged from crops.
9. Error recognition/recovery — **1/4**. Evidence does not show error/recovery states; low score reflects insufficient evidence, not a confirmed defect.
10. Help/documentation — **n/a**. Not expected in this task pane; not evidenced.

## Cognitive-load assessment
- Action labels: Push/Sword are explicit at 16px; duplicate single-letter P removed.
- Grouping: program/actions, board, and stage card form clear roles in the crop; whole lesson context not visible.
- Progress: horizontal trail means all stages are not visible simultaneously, increasing spatial/working-memory demand.
- Consistency: stage 1 anchoring differs from later centered current stops; may require reorientation.
- State discrimination: guardian/rubble SVGs and the support/plank bridge marker make board states more distinct.
- >4-option decision point: none evidenced; trail is navigation, not a choice prompt.

## Emotional journey
Orienting is supported by a titled stage and trail, but hidden later stops and inconsistent alignment weaken it. The player can interpret Push/Sword and see the bridge/rubble outcomes in the board and copy. Action affordances adapt to phones. Error recovery and whole-screen emotional pacing were not evidenced; no claim made.

## Strengths
1. Clear 16px Push/Sword labels with redundant P glyph removed.
2. Distinct tokenized guardian and rubble forms; spanning support-and-plank bridge marker plus explicit open-path feedback.
3. Desktop inline and phone full-row action buttons preserve familiar controls responsively.

## Priority issues
1. **High:** the horizontally scrolling trail hides later stages, especially on phones; the learner cannot see the full remaining sequence at once.
2. **High:** element crops do not establish whole-app hierarchy or dock competition; full-screen screenshots are needed.
3. **Medium:** stage 1 flush-left vs. later centered trail alignment may feel like unintended movement.
4. **Medium:** exact C1 reference artwork has not been opened, so composition/art-direction fidelity is unconfirmed.

## Persona red flags
- Young learner on a phone: later stops are hidden behind horizontal scrolling.
- Learner relying on stable spatial cues: the active trail position changes anchoring between the first and later stages.
- Low-confidence learner: visible controls help, but wrong-action recovery is not demonstrated.

## Minor observations
Bridge feedback states the gap is open and supports/planks now span the tile; judge the mark at full scene scale against the C1 basis. Do not equate this component review with a whole-screen gate.

## Questions
- Can a learner tell how many stages remain without swiping the trail?
- Is the stage 1 alignment intentionally different? What makes that transition legible?
- Does the board show enough feedback after a wrong action to suggest the next recovery step?
- Does the actual C1 art reference support this visual hierarchy?
