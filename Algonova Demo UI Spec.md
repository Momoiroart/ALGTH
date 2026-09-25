# Algonova Demo Platform — UI Spec

Source: live inspection of https://learn.algonova.id/demo (desktop 1920×1001 and mobile 390×844), 25 Sep 2026.
Scope: documents the current UI and defines required improvements. Values marked "(est.)" were read from screenshots, not measured.

---

## 1. Overview

Algonova (by Algorithmics) is a coding-education platform for kids. The demo lets a visitor enter without credentials as a mock student ("Demo Algorithmics") and explore the dashboard, course map, a sample lesson, and the Laboratory (project space).

### Goals
- Let a prospective parent/student experience the product in under 1 minute.
- Show the course structure, a playable lesson, and the reward/profile system.
- Push toward enrollment without confusing or broken states.

### Non-goals
- Real authentication, scheduling, or project saving.

---

## 2. Routes

| Route | Title | Purpose |
|---|---|---|
| `/demo` | Sign in to Algonova | Demo entry with language picker |
| `/main` | Main | Student dashboard |
| `/course` | Course | Module and lesson map |
| `/lesson?module=&lesson=&task=&level=` | Task name (e.g. "Training the robot") | Interactive block-coding task |
| `/laboratory?sort=&filter=` | Laboratory | Projects, files, bin |
| `/my-avatar` | — | Avatar customization |

---

## 3. Design Tokens (current)

### Color
| Token | Value | Usage |
|---|---|---|
| `primary` | `rgb(131, 58, 224)` / `#833AE0` | Primary button, lesson circles |
| `on-primary` | `#FFFFFF` | Text on primary |
| `primary-soft` | light lilac (est. `#EEDDFB`) | Secondary buttons, next-lesson card |
| `surface-muted` | light grey (est. `#F3F4F6`) | Profile card, page background on Course |
| `accent-warm` | peach (est. `#FFF3E3`) | Goals and achievements section |
| `lesson-bar` | dark navy (est. `#111827`) | Lesson top bar |
| `cta-lesson` | yellow (est. `#FFD43B`) | "LET'S GO!", "RUN" |
| `banner-warn` | pink (est. `#FDE2E4`) | View-only banner |

### Typography
- Family: `"Cera CY", Helvetica, Arial, sans-serif`
- Button: 18px
- Page heading (est.): 28–32px bold
- Label/caption (est.): 12–13px, uppercase for section labels ("NEXT LESSON:", "MY PROFILE", "LANGUAGE")

### Shape & sizing
- Primary button: height 48px, radius 12px
- Cards: large radius (est. 20–24px), no heavy shadows
- Content max width (est.): ~1180px, centered

---

## 4. Screens

### 4.1 Demo Entry (`/demo`)
Layout: fixed left panel (~325px at 1920w) + full-bleed illustration.

Components:
- Logo "Algonova by Algorithmics"
- Heading: "Demonstration of the learning platform"
- Label "LANGUAGE" + combobox (flag + language name, default English)
- Primary button "Enter" → `/main`

Requirements:
- R1.1 Left panel should scale (min 360px, or ~30% width) so the form is not lost in whitespace.
- R1.2 Add one line of value copy under the heading (what the demo shows, ~1 min).
- R1.3 Language combobox must be keyboard-operable and announce the selected value.

### 4.2 Main Dashboard (`/main`)
Header (global): logo → `/main`, nav links (Course, Online lesson, Laboratory), user chip (avatar, "Algorithmics / Demo", dropdown).

Cards:
1. Next lesson — mascot, "NEXT LESSON:" + status pill ("Not scheduled"), course name, teacher status ("Not assigned"), buttons "Go to lessons" → `/course`, "Go to online lesson".
2. My profile — avatar, "Customize" → `/my-avatar`, name, stats (Followers, Projects, Likes).
3. Goals and achievements — heading, subtitle, "Avatar customization" button, reward carousel (Level card, reward type "UNIQUE"), prev/next arrows.

Onboarding: a YouTube video modal ("Onboarding demo") opens automatically on first load.

Requirements:
- R2.1 Do NOT auto-open the video modal. Replace it with a dismissible "Watch intro (1 min)" card on the dashboard.
- R2.2 If a modal is shown: close button ≥ 44×44px, inside the modal, Esc closes it, focus is trapped and then returned.
- R2.3 If the video fails to load, show a fallback (poster + "Open on YouTube") instead of the provider's error.
- R2.4 In demo mode, "Go to online lesson" is disabled with the tooltip "Available after enrollment" (or opens a sample recording).
- R2.5 Replace "PromoAlgAcademy EN" with a customer-facing course name.
- R2.6 Achievements carousel: when there are fewer items than the row holds, hide the arrows and show 2–3 locked "next reward" previews to fill the row.

### 4.3 Course (`/course`)
Layout: left sidebar (course card + module list) + main panel.

Sidebar:
- Course card: name, "Next lesson / Not scheduled", button "Connect to the lesson".
- Modules (with progress ring): 1. Visual programming, 2. Python, 3. Game-design, 4. Digital Literacy, 5. Web-site development. Active module has a purple outline.

Main panel:
- Module title, tabs "All tasks (5)" / "Incomplete (5)".
- Grouped by "LESSON N"; each task is an 80px (est.) purple circle with a number, a progress badge ("0/18"), and a title below.
- Floating button: "Video about the course" (bottom right).

Requirements:
- R3.1 "Connect to the lesson" disabled in the demo, with an explanation.
- R3.2 Add a "Start here" marker on the first task.
- R3.3 Task links need an accessible name in the form "Task 1: Training the robot, 0 of 18 levels complete".
- R3.4 The tab counters (superscript) need to be ≥ 12px.

### 4.4 Lesson (`/lesson`)
Layout: dark top bar (back button, level dots 1–18, user button) + split workspace (block palette + script area | 3D stage) + "RUN".

Level states: current (outlined), available (numbered), locked (lock icon). The demo unlocks levels 1–10.

Intro modal: illustration, "Drag the commands to the right.", button "LET'S GO!".

Requirements:
- R4.1 Show a loading skeleton/spinner immediately. The workspace currently renders blank for several seconds.
- R4.2 All stage text must follow the selected language (the scene currently shows Russian "Добро пожаловать!").
- R4.3 Back button: `aria-label="Back to course"`. Locked levels: `aria-label="Level 11, locked"` and `aria-disabled="true"`.
- R4.4 Increase contrast of the palette blocks and block labels on the grey editor background.
- R4.5 Locked-level click shows "Unlock with the full course" instead of doing nothing.

### 4.5 Laboratory (`/laboratory`)
Components: view-only banner, sidebar (MY LABORATORY: Projects, Files, Bin), heading "Projects", sort (Date, A–Z), "Create project", filters (All, Scratch), empty state.

Requirements:
- R5.1 In view-only mode, hide or disable "Create project" (currently it looks active while the banner says view-only).
- R5.2 The banner claims "These projects were made by students" but the list is empty. Either show sample student projects or change the copy.
- R5.3 The empty state should include an illustration and one action ("Try a lesson").

---

## 5. Responsive

| Breakpoint | Behavior |
|---|---|
| ≥ 1024px | Top nav, two-column cards |
| < 768px | Cards stack; nav moves to a bottom tab bar (Laboratory, Course, Online lesson); no horizontal scroll (verified at 390px) |

Requirements:
- R6.1 Mobile header shows the logo or the current page title (currently only the avatar).
- R6.2 Lesson screen on mobile: show a "Best on tablet/desktop" notice or a stacked layout (not verified).
- R6.3 Touch targets ≥ 44×44px.

---

## 6. Accessibility

- Text contrast ≥ 4.5:1 (normal) and ≥ 3:1 (large). Audit the lilac buttons, grey captions ("Reward:", stat labels) and the small orange "UNIQUE" tag.
- All icon-only controls have accessible names (logo link, back arrow, carousel arrows, video close).
- Visible focus ring on all interactive elements (2px, primary color, 2px offset).
- `lang` attribute updates with the selected language (currently `en-US`).

---

## 7. Content & Branding

- Use one brand name (Algonova or Algorithmics) in all logos and titles, or explicitly lock up "Algonova by Algorithmics" everywhere.
- No internal names in the UI ("PromoAlgAcademy EN").
- Avoid emoticons in headings (":(") and use friendly, age-appropriate copy.

---

## 8. Demo-Mode Rules

| Element | Demo behavior |
|---|---|
| Online lesson / Connect to lesson | Disabled + tooltip, or play a recorded sample |
| Create project | Disabled + "Sign up to save projects" |
| Locked levels | Upsell popover |
| Stats (0 followers etc.) | Show sample values or hide |
| Persistent CTA | "Book a free trial lesson" in the header |

---

## 9. Priority Backlog

| # | Item | Severity | Req |
|---|---|---|---|
| 1 | Remove video auto-open, add failure fallback | High | R2.1–R2.3 |
| 2 | Lesson loading state | High | R4.1 |
| 3 | Fix contradictory demo actions | High | R2.4, R3.1, R5.1 |
| 4 | Contrast fixes on soft buttons and blocks | Medium | §6, R4.4 |
| 5 | Unified branding + course name | Medium | §7, R2.5 |
| 6 | Localize the 3D stage | Medium | R4.2 |
| 7 | ARIA labels on icon/locked controls | Medium | R3.3, R4.3 |
| 8 | Fill empty space (carousel, entry panel) | Low | R1.1, R2.6 |
| 9 | Mobile header identity | Low | R6.1 |

---

## 10. Acceptance Criteria

- The first screen after "Enter" is the dashboard, not a modal.
- The lesson page shows visible feedback within 300ms of navigation.
- No clickable control in demo mode leads to a dead end or error.
- Lighthouse accessibility score ≥ 90 on `/main`, `/course` and `/laboratory`.
- No untranslated strings when English is selected.
