# Relief re-gate: S sign-in, claude/t1-kit-s-p1 @ 5c4f74ab: NEEDS WORK (2 fixes, 1 small)

- **Target:** PLAN_NOW S, `docs/plan/pictures/built/login-old.png`.
- **Old fix list:** `gate-S-89c7a5df.md`, items 1-22.
- **Pictures:** `review/2026-11-14_s-regate/`. The contact sheets are in `sheets/`, the loader probe in `loaderbox/`, and every measure in `facts.jsonl`.
- **Who looked:** I opened all 22 contact sheets myself, and both pictures for every row below. Helpers only measured.
- **Code checks:** these are from Claude's sheet: vitest 538/538, tsc 0, vite build OK. I did not rerun them.
- **Not run by me:** e2e and db reset. No data changed: the 4 role sign-ins only read data and then signed out.

## Old items, rechecked at 5c4f74ab
- **Fixed in code:**
  - 2: LoginPage.tsx:54 uses SignInField, DoorChoice pills and ShowPasswordButton.
  - 3: BoatJourney.tsx:271 uses IslandSceneFrame with grain.
  - 4: loaders.css:73-75 makes the ring calm under `[data-calm=true]`.
  - 11: after a wrong password, focus goes to `login-password` and the username is kept.
  - 12: browser Back goes to /login.
  - 13: the first Tab lands on "Skip to content".
  - 14-16: targets are 48 px, the smallest text is 16 px, and the stroke is 2.25.
  - 17: the doors are now pills in one bar (journey.css:154), so no card sits inside a card.
  - 18: FriendDemo.tsx:50 has a Pause button.
  - 19: `key={current}` is gone.
  - 20: the kit Thai line heights are 1.65 or more. stage.css:5-6 is still 1.5 (minor).
  - 21: Claude's sheet covers the laptop sizes, 110% zoom, the error view, and calm and lite.
  - 22: `.impeccable/config.json` now gives the reason.
- **Fixed in the pictures:**
  - 1: Sign in is in view at 1366x657, y 547.
  - 5: the heading reads "Welcome back", Mok is in the fog, and the doors are one row of pills.
  - 7-10: fixed.
- **Item 6, motion, improved:**
  - the door views change 3.2-4.8% of pixels;
  - the first view changes 0.36-0.6%, and 3.8% at EN 1366x768;
  - Pause gives 0 changed pixels.
- **Checked, not defects:**
  - **The 20 fps first view.** The idle wake in scene.ts:302 is set on purpose (`1000/24`). The door views run at 59.9 fps.
  - **The Thai "หมอก" name at line height 1.4.** It is a 28-44 px heading, and the heading minimum is 1.35.
  - **The 9th keyboard stop has no ring.** That stop is the page itself, when Tab wraps round.

## Open fix list
1. **Loader card cut off at 1366x768, first view.**
   - Measured: `.kit-orbital` 393x106 at 611,391 sits inside `.journey-still[data-loading]`, which ends at y 458 (journey.css:8, :160, :165, :197).
   - So the label at y 461 is hidden. For about 1.5-3 s a half cream box shows with only the ring.
   - At 1440x900 the card is whole.
   - Fix: let the loader box fit at short heights. Then show it at 1366x768 and 1280x609 in your sheet.
2. **The sun disc sits behind the "Sign in as" pill in the first view.**
   - It overlaps at 1440x900, 1366x768 and 1280x609, in EN and TH.
   - It touches the pill at 1366x657 and peeks out behind it at 375.
   - Your own sheet notes this at 1366x768 ("Moon disc touches the pill row").
   - Fix: move the disc, or keep the pill bar clear of it, at every size.
3. **(Small) At 375, in the door view, Pause is only a 66x48 switch with no visible word.** At 768 and above it has its label. It does have an accessible name. Show the word "Pause motion" on the phone too, or say why not in your sheet.

## Relief score sheet (rule 11)
Mock for every row: `docs/plan/pictures/built/login-old.png`. Live: `review/2026-11-14_s-regate/sheets/<file>`.

| Screen | Size | Lang | Live picture | What is wrong (written first) | Score |
|---|---|---|---|---|---|
| S | 1920x1080 | EN | en-1920x1080.png | Nothing blocking. Mok is a little smaller than in the mock. | 90 |
| S | 1920x1080 | TH | th-1920x1080.png | As EN. Thai fits, with no sideways scroll. | 90 |
| S | 1440x900 | EN | en-1440x900.png, en-1440.png | Sun disc behind the "Sign in as" pill (fix 2). | 86 |
| S | 1440x900 | TH | th-1440x900.png | As EN (fix 2). | 86 |
| S | 1366x768 | EN | en-1366x768.png, en-1366.png, loaderbox/ | Loader card cut off for 1.5-3 s (fix 1); sun overlaps the pill (fix 2). | 82 |
| S | 1366x768 | TH | th-1366x768.png | As EN (fixes 1 and 2). | 82 |
| S | 1366x657 | EN | en-1366x657.png | Sun touches the pill (fix 2). Sign in at y 547, in view. | 88 |
| S | 1366x657 | TH | th-1366x657.png | As EN. | 88 |
| S | 1280x609 | EN | en-1280x609.png | Sun overlaps the pill (fix 2). Sign in is in view. | 86 |
| S | 1280x609 | TH | th-1280x609.png | As EN. | 86 |
| S | 1536x753 | EN | en-1536x753.png | Nothing blocking. | 90 |
| S | 1536x753 | TH | th-1536x753.png | Nothing blocking. | 90 |
| S | 1366x657 @110% | EN | en-1366x657z110.png | Nothing blocking. The board row is clear of the dock. | 90 |
| S | 1366x657 @110% | TH | th-1366x657z110.png | Nothing blocking. | 90 |
| S | 768x1024 | EN | en-768x1024.png | Some empty sea low in the first view. Not blocking. | 90 |
| S | 768x1024 | TH | th-768x1024.png | As EN. | 90 |
| S | 375x812 | EN | en-375x812.png | Pause in the door view has no word (fix 3); sun peeks behind the pill (fix 2). | 88 |
| S | 375x812 | TH | th-375x812.png, th-375.png | As EN. A long Thai username fits. A wrong password shows the error, and Sign in stays in view. | 88 |
| S calm | 375x812 | EN/TH | en-/th-375x812.png (calm rows) | Still island, no loop. Nothing blocking. | 90 |
| S lite | 375x812 | EN/TH | en-/th-375x812.png (lite rows) | The card list and the Previous / Next bar work. | 90 |
| S calm/lite | 1440x900 | EN | en-1440x900.png | The second row of lite cards is cut by the scroll box. Previous / Next shows, so this is not blocking. | 90 |
| Flows | 1440x900 | EN/TH | flows.png | All 4 roles land: admin today, parent family, student learn and teacher today. Each signs out to /login. | pass |

**Result:** 10 views score under 90, so the gate is NEEDS WORK. After fixes 1-3, I re-capture only the first view and the door view at those sizes.
