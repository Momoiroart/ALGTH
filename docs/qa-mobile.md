# Phone and iPad readiness

Goal: children can read lessons, navigate, edit and run Python with touch controls on iPads, iPhones and Android phones. A responsive web app is sufficient; a separate native app or a new curriculum is not required for this change.

## Changes

- Reuse the navigation drawer from 761 to 1199px instead of taking 216px away from tablet content. Existing wider content grids remain available.
- Keep the compact Lesson / Code & result switch visible while scrolling.
- Add touch Undo, Redo and Outdent. Indent/Outdent act on line indentation and preserve selected code. New line uses Python-aware indentation.
- Parentheses and Quotes place the caret inside empty pairs or wrap the selected text. Each touch edit helper is a separate undo action, including rapid indentation taps.
- Explicitly disable code autocorrect/capitalization (CodeMirror already defaults to these settings). Keep touch input fields at least 16px.
- Add a separate production mobile test configuration with isolated output, real touch events and real Python execution. No runtime or robot output is mocked.

## Debug and review evidence

1. Before changes, touch-emulated Chromium reproduced `print` -> Parentheses -> `123` as `print()123` at 375, 820 and 1180px. A separate WebKit run reproduced the same. Quotes produced `name = ""Ada`. Colon inserted correctly, excluding a general lost-focus problem. The shared `replaceSelection` helper explicitly placed the cursor after its inserted text; it was not a CSS or OS-only problem.
2. After the paired-selection change, both engines produced `print(123)`. WebKit also produced `name = "Ada"`. A fast Chromium scripted second fill was inconsistent once; explicit settled-text assertions in the final helper suite pass across all profiles. Scripted fill/selection still does not establish physical keyboard behavior.
3. Independent source review found Indent replaced selected code with spaces. Changed it to CodeMirror `indentMore`, matching `indentLess`, preserving selected lines. Review also traced paired selection, history availability, refs across rerenders, and drawer/switch stacking.
4. Before layout changes, the mode switch was above the viewport after editing and the 820px tablet lost 216px to navigation. Reuse of the existing drawer and a sticky switch address these without a separate tablet interface.
5. Stronger selection tests initially used Windows Control+A with Apple browser profiles. A focused probe showed an empty selection with Control+A and the correct selection with Meta+A. Tests now assert a real text selection before checking wrapping, using the correct platform shortcut. This was a test input issue.
6. The Pixel profile then exposed genuine history grouping: rapidly tap Indent, Outdent, Undo and both indentation edits were undone together. CodeMirror groups nearby indentation transactions. A pure EditorState reproduction confirmed the same result; explicit before/after history boundaries restore just the latest tap. Only editing commands get these boundaries; Undo/Redo retain their normal behavior.
7. Baseline and changed app executed Python `math.factorial(5)` as 120 in both Chromium and WebKit touch profiles with no page errors.

## Automated verification

- Existing development regression: **97 passed** in one complete run (4.1 minutes).
- New production mobile suite: **15 passed** (4.2 minutes), covering five device profiles and three flows per profile.
- Expanded helper/navigation run: **5 navigation checks passed; 5 helper checks failed** (four platform-shortcut test issues, one real rapid-tap Undo grouping issue). Both causes are recorded in the ledger above.
- After correction and a fresh production rebuild, final helper rerun: **5 passed** (1.0 minute), including selected-text wrapping, multiline indentation preservation, Outdent and Undo.
- All **15 distinct mobile checks** are green across these relevant runs. The final history-only edit is covered by all five device helper reruns; the unchanged runtime/layout cases retain their earlier passing results.
- Independent source review: initial Indent selection-loss finding resolved; no remaining source findings.
- Visually inspected the iPhone portrait and iPad portrait captures; no clipping or horizontal overflow in these screenshots. Runtime tests verify factorial output, the simulated robot display, the lesson URL, and draft restoration.

Config: `playwright.mobile.config.js`; tests: `tests/mobile.mobile.spec.js`.

The suite uses iPhone 13 portrait/landscape and iPad (generation 7) portrait/landscape through WebKit, and Pixel 7 through Chromium. Device labels describe emulated viewport, user agent and touch settings, not physical hardware that was tested.

## Remaining release checks

Before promising device support, test the hosted build on actual iPad Safari, iPhone Safari and Android Chrome, including an older supported device. Agree the minimum OS/browser versions from those results.

- Open a lesson directly by its HTTPS URL; refresh it and navigate back.
- Use the real software keyboard: place the caret, select text, insert quotes/parentheses, indent a block, undo and redo; confirm caret and controls remain visible. Test portrait/landscape and an iPad split view.
- Run and stop Python, read errors, follow Go to line, retry, switch lessons and return to a saved draft. Check external keyboards as well as touch.
- Cold-load on a normal mobile connection and a slower connection, then rerun. Python assets total roughly 13 MB before transfer compression; runtime startup is limited to 30 seconds and each execution to 5 seconds. There is no device-memory cap or guaranteed offline mode.
- Background/resume the browser and verify the saved draft after reload. Private browsing and clearing browser storage can remove saved work.
- Try text zoom, VoiceOver/TalkBack, theme selection, file import/download, and clipboard on HTTPS. Native file pickers and system clipboard behavior are outside browser emulation.

## Access and product boundaries

The current preview binds to `127.0.0.1` on the PC. On a phone, that address means the phone itself. A public HTTPS deployment is needed for independent use while the PC is off; no deployment, remote push, firewall change or network exposure was made in this revision.

Lessons and the teaching robot simulation do not need the physical robot. Real robot upload still uses the separate verified Walnut desktop workflow. Drafts/progress are local to one browser and device; cross-device account sync is not implemented.

## Primary references

- [Playwright device emulation](https://playwright.dev/docs/emulation): profile options emulate browser context settings.
- [Playwright WebKit](https://playwright.dev/docs/browsers#webkit): patched WebKit differs from branded Safari and platform behavior can differ.
- [CodeMirror command reference](https://codemirror.net/docs/ref/#commands): history and line-indentation commands are used instead of manual destructive replacements.

No broad claim that all phones, old operating systems, native keyboards or physical robot connections pass is supported by these automated checks.
