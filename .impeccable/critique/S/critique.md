# S · Sign-in · Impeccable critique + UI/UX Pro Max checklist (Claude, 2026-11-13)

Design file: `design.md` "Lantern Isles" (hook on, reads Lantern Isles). Mode: Experience on the first view, Operate on the sign-in pane.

## What the target asks (PLAN_NOW S)
Live 3D island with at least the old motion, Mok the fog spirit, lanterns, "Back to the boat", a visible Pause motion button, two doors each with its own path (Student = username + own password; adult = email + password), no word "card", orbital-ring loader while loading, nothing loops with reduced motion or Pause.

## Critique
1. Look matches the target: the island scene sits left at 57 %, the sign-in pane right at 43 % (target 1094/1920 = 57 %). The sign-in sky now eases from the warm painted sky of the boat ride to a blue evening dusk, like the target. Mist on Mok's island clears while signing in so the form never sits on grey fog.
2. Remaining gaps against the picture: the dusk is paler than the target's deep blue; stars are faint because the camera looks down at the island; Mok is drawn smaller (the accepted whole-island framing test pins the camera). Doors are icon doors (kit DoorChoice) where the target has pills: this is the kit piece and the run-now list, not a slip.
3. Every screen says where you are and what next: the place label ("The Dock", "Mok"), "Who is signing in?", a door note under each door, one primary button, a help line under it.
4. Phone: the scene becomes a 17dvh strip with the place name only; Back + Pause are a sticky bar with a fade edge; doors side by side. Mok is small there (scored 89).
5. Lite 375 first view shows a still list whose second item is cut at the fold (scored 88).

## UI/UX Pro Max checklist (priority 1-8)
- Accessibility: PASS. Labels on every field; door note tied to the field; focus ring 2 px+; Pause motion is a named switch; icon-only eye button has a name; Thai and English line heights from tokens (Thai body 1.6+).
- Touch: PASS. Doors 221×88 (1440) and 159×102 (375); buttons ≥48 px; 8 px+ gaps.
- Performance: PASS. Quality probe picks Lite on weak devices; still picture for Lite and calm.
- Style: PASS. Tokens only (themeColors test); lucide icons, stroke 2.25.
- Layout: PASS. hscroll 0 on all 16 views; Sign in in view at 1366×768 and 375×812.
- Type and colour: PASS. Nunito / Sarabun; text ≥12 px ("small": [] on every view).
- Motion: PASS. Sky ease 250 ms time constant, snaps when calm; nothing loops with reduced motion or Pause (scene tests).
- Forms: PASS. Visible labels, show/hide password, help line with a recovery path, no word "card".
- Not checked: the orbital-ring loader by picture; motion clip.

## Hook disclosure
`.impeccable/config.json` has an ignoreValues entry for `design-system-font` on `var(--font-code)` (the code font token). It has no recorded reason in the file; Relief to confirm it may stay.
