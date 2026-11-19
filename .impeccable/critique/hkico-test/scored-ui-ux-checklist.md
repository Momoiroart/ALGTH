# UI/UX Pro Max checklist: HKICO full test, scored mode

Synthetic pictures (`capture/scored/`), code at d0939ecb. Pass = measured or seen; "not checked" says so.

| Rule | Result | Proof |
|---|---|---|
| color-not-only | Pass | Each mark is an icon + words (card mark, dock chip, mark grid labels). |
| color-contrast | Pass (tokens) | Only design tokens used; same pairs as the gated lesson dock and cards. Not re-measured with a contrast tool this round. |
| touch-target-size (48 learners) | Pass | Choice cards, Check, Next, Try it, mark grid items are 48 px or more; the 13 px radio dots sit inside the card target. |
| keyboard-nav / focus-states | Pass (code) | Native radios and buttons; the score heading takes focus on the last page (focus ring hidden only on that heading). Not walked with a keyboard in a browser this round. |
| error-feedback / error-recovery | Pass | Server cannot mark: "We could not mark that just now. Your pick is still here..." shows, the question stays open (unit test). |
| confirmation before lock | Pass | Lock hint beside the buttons on every open question; stage note. |
| horizontal-scroll | Pass | scrollWidth = viewport in all 60 pictures. |
| fixed-element-offset | Pass | 0 top-bar overlaps; the dock never covers the choices it acts on (measured first-choice limits). |
| content-priority (phone) | Pass | Phones show the reference picture, then choices; the score page shows the score first. |
| heading-hierarchy | Pass | Step heading h2 per question; score page h2. |
| primary-action | Pass | One filled main button (Next / Mark my whole test); Check and Try it are secondary. |
| multi-step-progress | Pass | Stepper shows the question number and total; the finished test keeps the new stepper. |
| i18n (no hard-coded strings) | Pass | New text in `pysteps/copy.ts` TH + EN; TH unit test. |
| Thai line height / spacing | Pass | Same text classes as the gated lesson; no new letter spacing. |
| reduced-motion | Pass | No new motion added. |
| touch-density on phone | Minor | EN open dock 3 rows, 147 px (score sheet minor 1). |

## Round 2 (fixes 1-8, pictures `capture/shots-r2/`)

| Rule | Result | Proof |
|---|---|---|
| color-not-only (unmarked) | Pass | Unmarked chip: slashed-circle icon + "Not marked" / "ไม่ตรวจ" + ink edge; dock words; screen-reader label from copy `markSay` + `unmarkedMark`: "Question 8: not marked, does not count" / "ข้อที่ 8 ไม่ได้ตรวจ ไม่นับคะแนน" (unit test "its chip says Not marked"). |
| error-recovery (closed, lost reply, 0 keys) | Pass (unit + seen) | Closed test: lock icon + words in dock and Pong card (seen 1366/1440/390); lost reply reloads state; 15 s RPC timeout; 0 keys = not-ready card (unit tests). |
| primary-action in first screen | Pass (fixed this round) | 1366x768 button bottom 676 / 689 px (was 774 / 780); phones 752-800 of 812, 784-832 of 844 (sticky). |
| touch-target-size | Pass | Chips 48 px (68 px with the "Not marked" line); main button 48 px; small = 0 on the score page. |
| horizontal-scroll | Pass | side scroll 0 in all 32 round-2 pictures. |
| fixed-element-offset | Pass | Phone sticky bar has a surface and a top border; the last chip row clears it at the end of the page. |
| touch-density on phone | Pass (fixed) | EN open dock 2 rows, 91 px (was 3 rows, 147 px). |
| i18n | Pass | No new text in this round's CSS fixes; fixes 1-8 text in copy.ts / student i18n TH + EN. |
| reduced-motion | Pass | No motion added (sticky is position only). |
| keyboard | Not checked in a browser | Native buttons only; order unchanged (the sticky bar is the last item in the card). |

Kit pieces used: the existing lesson workspace (`kit-stepper`, `kit-zone`, top bar, dock) and `BlockSandbox`; no new kit piece.
Craft tool output: not applicable (no stills, video or sound in this job).

## Round 4 (Relief items 1-7 + self-score fixes 8-10; 118 views, `scored-score-sheet.md` round 4)

Searches run: `"chip collection reflow" --domain ux`, `"focus not obscured" --domain ux` (both returned the matching rule).

| Rule | Result | Proof |
|---|---|---|
| horizontal-scroll | Pass | Page side scroll 0 in all 118 views (measure files). |
| chip-collection-reflow | Pass | Overview and score chips wrap (auto-fill grid), labels never cut; every chip as tall as the 2-line "Not marked" chip. |
| compact-label-overflow (top bar pills) | Pass | Names fold to counts only when measured too wide (`data-tight`, ResizeObserver + font load); each pill keeps its aria label. Phones: the row scrolls inside the bar cell, every pill reachable by swipe or Tab, none hidden. |
| gesture-conflicts | Pass | The only sideways scroll is the pill row in the top bar, not the lesson content. |
| color-not-only | Pass | Radio colour change (item 3) is decoration only; picked state is still the native radio + card edge. |
| color-semantic (tokens) | Pass | New CSS uses `var(--color-primary)` etc.; detector 0 findings on added lines. |
| touch-target-size (48) | Pass | Chips 48 px, pills at least 44 px wide on phones (`min-width:44px`; pill height not measured this round), sandbox buttons 48 px; small hits = 13 px radio dots inside 48 px cards only. |
| primary-action | Pass | One filled main button per view (Next question / Start a new round / Back to class / Run in Try it). |
| focus-states / focus-not-obscured | Pass (measured) | Heading ring shows after keyboard Next (`:focus-visible` true), none after a mouse click (false), 5188 harness. Dock never covers the focused choice (round 4 F1 rule, below 1280). |
| content-priority (phone) | Pass | Picture, then task and choices; Try it and overview below; done page cards before the thought box. |
| line-height / Thai | Pass | Thai wraps between phrases (item 2, `Phrases`), no mid-word break in Pong's line or the stage note. |
| reduced-motion | Pass | No motion added. |
| keyboard-nav | Not checked in a browser end to end | Native buttons, radios and links; inline Try it sits after the picture in DOM order. |
| color-contrast | Pass (tokens) | Same token pairs as the gated lesson; not re-measured with a contrast tool. |

Kit pieces used: lesson top bar, `LessonStepper` (20-dot window from 9 dots, `ALL_DOTS_MAX = 9`), `kit-zone`, dock,
`BlockSandbox` (inline mode new in the posn course, not a kit piece), lesson map. No new kit piece.
Craft tool output: not applicable (no stills, video or sound in this job).

## Round 5 (19 Nov 17:00): D1-D7

Searches run: `"focus not obscured" --domain ux`, `"fixed element offset" --domain ux` (round 4 results reused for the rest).

| Rule | Result | Proof |
|---|---|---|
| horizontal-scroll | Pass | Side scroll 0 in every measured view of round 5 (measure files in `capture/shots-r8`). |
| fixed-element-offset (D2, D5) | Pass | "More below" has its own 72 px band under the zone (`:has(> [data-room])`), never over a control (overlap probe 0 at 1600/1920/2560). Sticky phone bar with `scroll-padding-top: 72px`. |
| focus-not-obscured (D5) | Pass (measured) | Bar sticky top 0 at 390/360/768 after scrolling; focus scroll padding clears it. |
| chip-collection-reflow (D1) | Pass | Overview chips `nowrap`, auto-fill grid; all 5 rows in view at 1600x1000 TH and EN (picture opened full size). |
| readable-font-size / line-height (D3) | Pass | 1366/1440 body 16 px unchanged; from 2200x1200 body 20 px. Thai body line height unchanged (1.6+). |
| touch-target-size (48) | Pass | Score chips 56-150 px tall from 1600x1000; choices 72+ px from 2200; phones unchanged. |
| line-length (D6) | Pass from 1440 | Review cards at least 19rem from 1440. 1366 cards 192 px (P3, see critique). |
| focus-states (D7) | Pass (probed on 5188) | Staff password h1 `[tabindex=-1]:focus` has no outline or shadow on load; buttons keep their rings. |
| color-semantic (tokens) | Pass | No new colour; detector 0 findings on added lines. |
| reduced-motion | Pass | No motion added. |

Kit pieces used: `kit-zone` / ZoneScroll (`lesson-shell.css`, `lessonShell.tsx`: the "More below" band), `kit-stage`
(`stage.css`: foot band), lesson top bar (sticky under 1024). No new kit piece. Craft tool output: not applicable.

## Round 6 (19 Nov 19:40): D2b, D6, D8, M1-M3 + self-score fixes

Searches reused from round 5 (focus-not-obscured, fixed-element-offset).

| Rule | Result | Proof |
|---|---|---|
| horizontal-scroll | Pass | Side scroll 0 in all 160 measured views (`capture/shots-r10` measure files). |
| focus-not-obscured (M1, phone Next) | Pass (measured) | Placed headers subtract the sticky bar (`barCover()`): "Your score" at 80 px (768) / 74 px (390), bar 57. A full test's next question focuses its heading with `preventScroll` and starts at the top: zone head 74 px at 360/375/390 TH+EN (was 36 at 360 EN). |
| fixed-element-offset (D2b) | Pass (measured) | Run row portalled into the reference zone's foot; Run 100% visible at 1600, 1920, 2560 and TV, TH and EN; one row; overlap 0. |
| loading-states (M2) | Pass | `aria-busy` stays until `VEIL_FADE_MS` (280) after Pong is in; unit test advances the fade. |
| line-length (D6) | Pass | Review cards at least 21rem from 1024; 1366 cards 818/402/402 (was 192 px x3). |
| image-dimension (D8) | Pass | Done stage `aspect-ratio:3/4`, max `100dvh - 32px`, sticky: 1920 730x973. |
| visual-hierarchy (M3) | Pass | Stop card centred from 1024x700, larger from 1600x1000 (32/40 px title). |
| focus-states (done heading) | Pass (probed) | `.py-done>h2[tabindex="-1"]:focus` no outline on arrival; Tab to "Look back" shows the ring. |
| responsive scaling (flat trail) | Pass | Flat trail sizes in `cqmin` of its stage (Pong `max(132px,34cqmin)`); stages up to ~390 px unchanged. |
| color-semantic (tokens) | Pass | No new colour. |
| reduced-motion | Pass | Run's scroll to the stage is instant under reduced motion; no new animation. |

Kit pieces used: `kit-zone` ZonePanel `footer` (the Run row's slot), `kit-stage`, lesson top bar (sticky under 1024). No new
kit piece. Craft tool output: not applicable.

## Round 7 (19 Nov 22:34): D9 + R1
- Accessibility: closed state is one message (role=alert line unchanged); pills stay buttons, Tab scrolls them into view; the fade is a mask only, nothing hidden from screen readers. PASS.
- Touch: pills 44 px, row swipes sideways (overscroll contained). PASS.
- Layout: page overflow 0 at 360/375/390 TH+EN (measured). PASS.
- Typography / copy: TH + EN through copy.ts, no hard-coded strings. PASS.
- Motion: none added. n/a.
