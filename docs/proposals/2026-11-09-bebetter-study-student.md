# BeBetter study: student side (docs only, no build)

- Date: 9 November 2026. Author: Claude. Branch: `claude/sleep1109-hkico`.
- Owner directive (21:00, relayed by Relief): study `D:\prototype1\BetterBeREviewPack` and the public pages of https://bebetter.education/, and learn their motion, flow and feedback patterns.
- Scope: study only. Nothing here is built. Building any item needs the Owner's go.
- Sources:
  - pack slides 01–19 and 26, `DESIGN.md`, `README.txt`;
  - pack screenshots: home-hero, loader-bee, quiz-q48-selected, quiz-review-grid, quiz-confirm-dialog, quiz-round1-trophy, results-16-topics;
  - the public pages of bebetter.education (home and other pages that need no login), read for HOW motion works.
- Not used: sign-up, trial, login, forms or paid steps. No code, art, text or brand of theirs is copied; every pattern below is restated in our words.
- Pack limits (from its README): one signed-in desktop session at 1400 px. Mobile, dark mode and their English interface were not tested by the pack, and I did not test them either.
- Skills used: UI/UX Pro Max (rules: reduced-motion, auto-rotation-controls, color-not-only, primary-action, confirmation-dialogs, form-autosave, multi-step-progress); Impeccable critique lens (mode: Operate for lessons, Persuade only for their home page); motion-design (purpose, timing, easing, reduced motion); game-feel (feedback scaled by importance; juice returns to rest).

## 1. What BeBetter is, in one paragraph

A Thai self-study science site for Grades 4–6. A child takes a placement quiz (64 questions in 8 rounds of 8), gets a results page by topic, and then practises the topics marked "start here first". The look is warm and calm: cream paper, dark ink, one yellow accent, chunky pill buttons with a darker bottom edge, and one highlighted phrase per headline. Motion is used in four places: the home page demo, the loaders, quiz feedback, and two "explore" spaces (a 3D bookshelf and a scroll-driven 3D science world).

## 2. The good motions and patterns, one by one

Each entry gives: what it does for the learner, how it is built (from the pack and their public page source), and where it could help our HKICO islands and lessons.

### M1. The "watch, then take over" demo (home hero)

- **What it does.** A small fake app window plays the whole learning route by itself: a step chip lights, the screen inside changes, then the next chip lights. Under it sit a pause button, a restart button, four numbered step chips, and a dark "try it yourself" button. Pressing that button stops the tour and hands the controls to the visitor. A line under it says it is a sample playing and that you can take over at any time.
- **Why it works.** It is a worked example that fades into practice: first you watch the steps in order, then you do them. The step chips name where the tour is, so a learner is never lost. Pause and restart are always visible.
- **How it is built.** Each demo is a small script of screens that steps every few seconds. It plays only while at least 40% of it is on screen, pauses when the browser tab is hidden, and starts over when scrolled back to. It names its place ("step 1 of 4"), and the home page keeps a "pause animation" toggle and a "skip this section" button. Under reduced motion it does not autoplay. One demo shows a result being produced: the child presses print, a paper slides out, then a stamp lands.
- **Where it helps us.** An island's first lesson, or the first Predict step of a new idea. The line runner could play a tiny program by itself (the run moving line by line, the boxes changing), with step chips such as "read the code → watch the boxes → see the output", then "Try it yourself" opens the real step. Their "the result comes out" moment matches our output panel: the printed line can arrive the way their paper does. We already have a replay engine and the line runner, so the parts exist.
- **Rules if we build it.** Plays only while visible; pauses on any key or pointer focus and when the tab is hidden; under reduced motion shows the first frame and a Play button; always says which step it is on; never shows an answer that the following step will test.

### M2. A loader that teaches while you wait

- **What it does.** A small mascot flies along a dotted infinity path between three coloured dots; under it are "getting the page ready…", a thin progress bar, a small "did you know" tag and one short tip about how the product works (for example that you can stop and come back later).
- **How it is built.** The mascot follows an SVG path with CSS `offset-path` (one loop about 3.6 s, linear) and flaps with a short alternate animation. Each dot pulses as the mascot passes, a dashed trail follows, and tips rotate. The whole loader waits 0.2 s before it fades in, so a fast load never flashes it. Browsers without `offset-path` get a simple bob. Under reduced motion nothing moves: the mascot rests at the start and only the first tip shows.
- **Why it works.** The wait is real, so the tip is read. The motion says "working", the bar says "how far", and the tip removes a worry. The 0.2 s delay is the detail most loaders miss.
- **Where it helps us.** Our longest real wait is the first Python start in a lesson ("Python is loading… (only the first time)", `courses/posn/src/pysteps/copy.ts:49`). A HKICO loader could show a small island motion (for example the lighthouse beam turning), a progress bar, and one tip line in EN and TH, such as "You can leave and come back: your work is saved." The tip must never hint at a step's answer.

### M3. Saved time chip

- **What it does.** A small green chip with a tick and "saved 13:47" sits at the top of every quiz screen and updates after each answer.
- **Why it works.** Children (and parents) stop worrying about losing work, so leaving and coming back feels safe.
- **Where it helps us.** We already save a draft after each answer and stamp it (`savedAt` in `courses/posn/src/pysteps/draft.ts:16`), but the child never sees it. A quiet "Saved 21:04" / "บันทึกแล้ว 21:04" chip near the stepper costs little. Its colour must not be the only cue: keep the tick and the word.

### M4. Stepper with a goal at the end, plus a live tally

- **What it does.** Eight round nodes on a track: done rounds are dark with a tick, the current one is yellow, later ones are outlined, and a trophy waits at the end. Under it, a small line keeps the tally: answered so many, skipped so many.
- **Why it works.** The child sees how far they are and what they are walking toward; shape and fill change with state, not only colour.
- **Where it helps us.** Our lesson stepper already exists (`PyStepsPlayer.tsx:155`, the stepper in the lesson header from 1024 px). Two small ideas: end the stepper with the island's goal (the Beacon lit, the ship launched) instead of a plain last dot, and show a one-line tally ("3 of 6 steps solved"). This also serves the Owner's 28 October ask for step progression parity across Python and Blockly.

### M5. Choosing an answer and hearing back

- **What it does.** Each option is a wide row with a letter tile. When chosen, the row fills, the letter tile turns dark, a round tick appears, and the bottom edge deepens as if pressed. In practice mode a right answer pops with a small spring; a wrong answer gets a soft "care" colour (not harsh red) and a very small shake; the other options dim so the eye stays on the result.
- **How it is built.** The choices are real buttons with `aria-pressed`, the result line is announced politely to screen readers, and the states are data attributes: right = a 0.5 s spring pop, wrong = a 0.45 s shake of a few pixels, others = 45% opacity, press = scale 0.98.
- **Why it works.** The choice is clear from three cues (fill, tick, letter tile), not colour alone, and a wrong answer feels like "look again", not "you failed".
- **Where it helps us.** Mostly a check, because we already have this: our Check verdict has kind/medium/large reactions with a calm mode and Lite (`courses/posn/src/components/reaction.css`). Two small ideas are new for us: dim the other Predict cards after a verdict, and make sure the wrong-answer colour is a soft one. Keep our gentle tilt instead of a shake; a shake can read as scolding for young children.

### M6. "Not sure yet, skip for now" and the review grid

- **What it does.** Each question has a quiet "not sure, skip for now" button (also the S key). Before sending, a review grid shows every question as a numbered tile in rounds of eight: answered tiles are filled, skipped tiles have a dashed edge, blank ones are outlined. Tapping a number jumps there.
- **Why it works.** It lowers fear (you are allowed not to know yet) and gives a full view before the final step. The legend uses fill, dash and outline, so it works without colour.
- **Where it helps us.** Not inside a lesson: our Predict step deliberately waits for a right Check before Next (`PyStepsPlayer.tsx:744`), and skipping would break that teaching. It could fit a later module review or practice test, where a grid shows each step as solved, opened or not started and lets the child jump to any of them. We already list the steps still open before a challenge (`PyStepsPlayer.tsx:969`); a grid is a clearer way to show the same thing. This needs an Owner decision.

### M7. A calm confirm before an action that cannot be undone

- **What it does.** Before the quiz is sent, a small dialog says what will happen in plain words (how many were answered and skipped, that answers cannot change after sending, when scores will show). The safe action ("go back and check") is the bright button; "send" is the plain one.
- **Why it works.** The child cannot lose work by one fast tap, and the words explain the result.
- **Where it helps us.** Our "start a new round" on a finished lesson moves the old round aside and starts fresh (`PyStepsPlayer.tsx:615`). If that ever loses visible work, the same pattern applies: plain consequence words, safe action first.

### M8. Round complete: one moment, one next step

- **What it does.** After each round of eight, a dark card shows a trophy, "round one passed", the eight round nodes with this one lit, two small counts (done, left), and two buttons: "go on to round two" (bright) and "take a break" (plain).
- **Why it works.** The child gets a short, clear moment of success and a choice to stop. It does not throw confetti over the next task.
- **Where it helps us.** The end of a module final, or an island finished: show the island's lessons as nodes with this one lit, one bright "next lesson" button and one plain "stop here" button. This fits the Owner's 28 October ask to put "next lesson" in the verdict sidebar. Keep it short (one entrance under about 400 ms) and let it return to rest; any confetti we already have (`PartyPaper`) stays small and off the buttons.

### M9. Results that say "start here first", never "failed"

- **What it does.** Results sort the 16 topics by grade. Each topic has four small squares (one per question), the count right, answered and skipped, a label such as "did well in this set", and an arrow to practise it. Weak topics are framed as "start here first". The page states its own limits in plain words (it is not a real exam benchmark; accuracy counts only answered questions).
- **Why it works.** It tells the child where to go next instead of grading them, and it is honest about what the score means. Their public diagnostic page adds one more honest touch: a topic with too few answers is marked "not enough data yet" instead of being shown as zero, and wrong answers go to a review list to look at again some days later.
- **Where it helps us.** A module summary on the island map: one small square per step of each lesson (solved first try, solved after a hint, still open, each with a different shape or mark, not only colour) and one "go here next" arrow. A lesson not yet started says so, never "0". Wording follows our lesson-wording rule: plain, kind, EN and TH. This needs an Owner decision because it adds a new summary view.

### M10. One highlighted phrase per heading

- **What it does.** Each headline marks one key phrase with a highlighter block.
- **Where it helps us.** As an idea only: a mission line could mark its one key goal word. We would use our own HKICO look (desert and sea palette), not their yellow block. Low teaching value; listed for completeness.

### Seen but not recommended for lessons

- **3D bookshelf (Next Level).** A book slides out and opens into a two-page spread. Pretty, but heavy for what it teaches.
- **Scroll-driven 3D world (SciencePedia).** The page flies through 14 rooms as you scroll, with pause and skip buttons always visible. The pause and skip buttons are the lesson to keep for any long motion we ever make; the scroll-driven flight itself does not suit short coding lessons.
- **Charts that animate into view.** These help parent and teacher pages more than students; GPT's study covers those.

## 3. Ranked for HKICO islands and lessons

Teaching value: how much it helps a child learn or keep going. Effort: rough size of a later build (S under a day, M one to two days, L more).

| Rank | Pattern | Where in HKICO | Teaching value | Effort | Needs |
|---|---|---|---|---|---|
| 1 | M1 watch, then take over | island's first lesson, first Predict of a new idea | High | M–L | Owner go; reuses replay + line runner |
| 2 | M9 "start here first" summary | island map, per module | High | M | Owner go (new view) |
| 3 | M8 round complete | module final, island done | Medium–High | S–M | Owner go; fits 28 Oct "next lesson in sidebar" |
| 4 | M2 teaching loader | first Python start | Medium | S | Owner go; tip copy EN+TH |
| 5 | M4 goal at stepper end + tally | lesson stepper | Medium | S | Owner go; parity Python/Blockly |
| 6 | M3 saved chip | near the stepper | Medium (calm) | S | Owner go; data already saved |
| 7 | M6 review grid | module review / practice test only | Medium | M | Owner decision (not inside lessons) |
| 8 | M5 answer feedback | Predict cards: dim the others, soft wrong colour | Low–Medium (we already have tiered reactions) | S | design check in next gate |
| 9 | M7 calm confirm | "start a new round" if it can lose work | Low | S | only if a real risk is found |
| 10 | M10 highlight phrase | mission line | Low | S | our own look only |

Suggested first slice if the Owner says go: M2 + M3 + M4 together (all small, no new grading, no new data), then M8, then M1 as its own task.

## 4. What NOT to borrow

- **Login wall before the free trial.** A child or parent should see a lesson before any account step.
- **Answers locked behind a paid plan.** Our explanations and "show me" help stay free inside the lesson.
- **Price and upgrade prompts in the learning flow.** No upsell near a lesson, quiz or result. (No prices are quoted in this doc.)
- **Pop-ups on first load** (their "new room" announcement). They interrupt the task; use a quiet badge instead.
- **Dense small text.** Several of their labels are around 12–13 px muted grey. Our floor stays 16 px body and 4.5:1 contrast.
- **Scroll-jacked 3D flights** for core learning. If any long motion is ever added, keep their good part: pause and skip visible at all times, and nothing under reduced motion.
- **Long one-sitting tests for young children.** Their 64-question placement suits a placement test; our lessons stay short with a natural stop after each one.
- **Skipping inside a lesson step.** It would break our "Next waits for a right Check" teaching (see M6).
- **Green as the only "good" signal.** Keep icon or word with every colour.
- **Public rankings of children (their leaderboard and EXP).** A privacy and pressure risk; not opened in this study.
- **A full-screen splash on every visit.** Theirs blocks a returning child on phones for about 1.5 s (skippable, once per session). If we ever add an intro, it shows once and has a skip button.
- **Upgrade wording aimed at children, and offers with no end date.** Their public pricing page does both; it also has no parent step before payment. (Their figures are not repeated here.)
- **Copy that disagrees with itself.** Their free allowance and sample results are described differently on different pages. Our EN and TH copy must say the same thing everywhere.
- **Heavy 3D or self-playing scenes without a device check.** They test the device and only build the 3D scene near the screen; anything we add needs at least that and our Lite mode.
- **Their art, mascot, 3D icons, wording, fonts-as-brand, yellow highlighter look or any code.** We restate patterns only.
- **Real names.** The pack was made in a signed-in session; no account name from it appears here.

## 5. Open questions for the Owner (Relief carries them in the deck)

1. Do you want the first slice (teaching loader, saved chip, goal at the end of the stepper) built for HKICO after publish, or before?
2. Do you want a "watch, then take over" demo at the start of each island, or only on the first island?
3. Should islands get a "start here first" summary per module (one square per step)?
4. A review grid for module reviews or practice tests: yes, or not now?

## 6. How their motion is built (public page source)

Read from the public home page HTML and its static CSS/JS files, plus the public pages /about-diagnostic, /quiz, /practice and /pricing (https://bebetter.education/). No login, form or trial. Files were read in a temporary folder and deleted; nothing of theirs is in our repo. /quiz and /practice build their screens in the browser, so the live question screens, the review grid and the confirm dialog were checked only from the pack's screenshots.

- **Stack.** Next.js with React and CSS Modules. No animation library (no GSAP, Framer Motion, Lottie or Rive): all motion is CSS keyframes plus IntersectionObserver and requestAnimationFrame. Self-hosted Anuphan and IBM Plex Sans Thai.
- **Shared motion values.** One main ease, one "structural" ease, three durations (fast 0.12 s, base 0.2 s, slow 0.32 s) and one spring curve with overshoot. A whole sequence can be sped up by one multiplier. We already work this way (`--fb-*` values in `reaction.css`), so this confirms our approach rather than adding to it.
- **Reduced motion everywhere.** About 215 reduced-motion blocks in their CSS: nearly every animation group has a still version. Counters jump to the final number; demos stop; the loader rests.
- **Reveal only what starts off screen.** Scroll reveals arm only for content below the fold, so what is already visible never flickers:

  ```js
  if(!matchMedia("(prefers-reduced-motion: no-preference)").matches||el.getBoundingClientRect().top<innerHeight)return;
  ```
  (from a home page JS chunk at https://bebetter.education/). The reveal is an 8 px rise over 0.28 s, 30 ms apart per item.
- **Loader.** A delayed fade-in (0.2 s) and an `offset-path` flight:

  ```css
  ._4Cn-9G_wrap{opacity:0;animation:_4Cn-9G_show .45s .2s var(--lab-ease) forwards}
  ```
  (from a home page CSS chunk at https://bebetter.education/).
- **Answer states.** Data attributes drive right (spring pop), wrong (small shake), dim (45% opacity) and press (scale 0.98); see M5.
- **Rewards.** A stamp lands with scale and rotation, confetti rises, a count pops, a panel slides up. Each plays once and stops.
- **Small touches.** A language switch blurs and fades the text (no layout movement); the app fades in from 40% opacity; presses move 1–3 px or scale to 0.96–0.98; a myth card flips to show the fact.
- **Splash (phones only).** Once per session, tap anywhere or a 44 px skip button to close, announced as a status; the logo, words, a highlighter sweep and five dots appear in order.
- **3D world.** A device check sorts devices into quality levels, and the scene is built only when it comes near the screen.

## 7. Checks on this doc

- Docs only: no product code, no build, no test change. Committed on `claude/sleep1109-hkico`.
- No real names from the pack (it was made signed in) and no prices.
- Snippets quoted: two short lines, each with the site URL.
