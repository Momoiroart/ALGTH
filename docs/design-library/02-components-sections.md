# Design Pattern Catalog: Components & Sections

> **Date:** 2026-11-11  
> **Status:** Active builder reference for the Algorithmics Thailand Full Platform UI Overhaul  
> **Governing rules:** Owner design-reference rule (9 Nov 2026, `CLAUDE.md`), `docs/design-library/README.md`, UI/UX Pro Max & Impeccable design gates  
> **Scope:** Navigation bars, Footers, Calls-to-Action (CTAs), 404 & Empty States, Hero Sections, and Feature Showcase Presentations  

---

## Sources Covered & Fetch Status

| Source | Reference Focus | Fetch Status | Fallback Used |
|---|---|---|---|
| `https://navbar.gallery` | Navigation bar patterns & mobile overlays | **HTTP 200 OK** (WebFetch) | None |
| `https://footer.design` | Footer architectures, sitemaps, trust strips | **HTTP 200 OK** (WebFetch) | None |
| `https://cta.gallery` | Call-to-action sections & conversion units | **HTTP 200 OK** (WebFetch) | None |
| `https://404s.design` | 404 error screens & empty-state recoveries | **HTTP 200 OK** (WebFetch) | None |
| `https://supahero.io` | Hero sections & above-the-fold compositions | **HTTP 200 OK** (WebFetch) | None |
| `https://appshot.gallery` | App screenshot frames & feature showcases | **HTTP 200 OK** (WebFetch) | None |

*Total sources fetched:* 6 / 6 successful. No search fallbacks required.

---

## 1. Navigation Bar Patterns (src: navbar.gallery)

### [Pattern 1.1: Contextual Stepper Top Bar] — src: navbar.gallery
- **What:** A progress-pinned navigation bar designed for multi-step active task execution that anchors position, progress, and exit actions in a single low-profile header.
- **Mechanics:**
  - *Slots:* Left: Back/Exit escape icon button + curriculum badge; Center: Segmented stage pill indicators (numbered or icon-based) with active, completed, and upcoming visual states; Right: Utility controls (Theme toggle, EN/TH language switch) + Primary action button ("Check Code" / "Next Step").
  - *Alignment & Geometry:* Fixed top bar, height `56px` (`h-14`), full width with inner max-width container or flex justify-between with `16px` padding gutters.
  - *Responsive behavior:* On desktop (>=1024px), all step nodes display with step labels. On tablet (768px–1023px), labels hide, leaving numbered nodes. On mobile (<768px), center steps collapse into a fractional text counter ("Step 3 of 7" / "ขั้นที่ 3 จาก 7") over a continuous `2px` progress line pinned to the bar's bottom edge.
  - *Interaction states:* Completed steps are clickable to jump backwards; upcoming steps are disabled; active step has high-contrast accent ring. Sticky background uses `backdrop-filter: blur(12px)` with subtle bottom border (`1px solid var(--border-subtle)`).
- **Why it works:** Keeps students oriented without visual clutter; combines orientation (where am I?), progression (how much is left?), and execution (next action) into a single glanceable scan line.
- **Adapt for us:**
  - *Surface:* **Student Lesson Top Bar** (HKICO Scratch/Blockly, POSN Python, Luau stages).
  - *EN/TH considerations:* Fractional counters and labels require `line-height: 1.4` and font pairing (e.g., Sarabun/Prompt for Thai with sufficient cap-height clearance so tone marks never clip against the top border).
  - *Light/Dark theming:* Light: surface `rgba(255, 255, 255, 0.85)`, border `#E2E8F0`, active node `#2563EB`. Dark: surface `rgba(15, 23, 42, 0.85)`, border `#1E293B`, active node `#38BDF8`.

---

### [Pattern 1.2: Utility-Dense Operations Top Bar with Command Palette] — src: navbar.gallery
- **What:** A high-information-density navigation bar built for administrative power users, combining organizational context, quick search, and role utilities.
- **Mechanics:**
  - *Slots:* Left: Institution brand mark + active Branch/Campus switcher dropdown; Center: Expandable global search input with hotkey hint (`Ctrl+K` / `⌘K`); Right: Live system status indicator, notification drawer trigger with unread badge count, bilingual switch, and staff avatar profile trigger.
  - *Alignment & Geometry:* Height `52px`, horizontal padding `20px`, surface flush with viewport top.
  - *Responsive behavior:* Desktop features visible search input (`w-64` expanding to `w-96` on focus). On mobile/tablet (<768px), search input collapses to a search icon button opening a full-screen command modal; branch switcher collapses to a compact icon badge.
  - *Interaction states:* Search input shows focus ring with instant dropdown results. Hover states on icon buttons use rounded background tints (`var(--bg-muted)`). Profile click toggles a floating flyout menu with elevation shadow.
- **Why it works:** Administrative staff and teachers handle high-frequency tasks (checking attendance, jumping between student submissions, changing batches) and need instant search and branch context without navigating away.
- **Adapt for us:**
  - *Surface:* **Staff Console Top Bar** (Teacher Classroom Console & Admin Operations Portal).
  - *EN/TH considerations:* Search placeholder text must clearly accommodate Thai keywords (e.g. "ค้นหานักเรียน, รหัสชั้นเรียน, หรือข้อสอบ..." / "Search students, classes, or exams...").
  - *Light/Dark theming:* Light mode uses crisp slate borders (`#CBD5E1`) and clean white surface; dark mode uses deep charcoal (`#0F172A`) with high-contrast text (`#F8FAFC`) to minimize eye fatigue during prolonged evening grading sessions.

---

### [Pattern 1.3: Floating Pill Header with Mobile Drawer Sheet] — src: navbar.gallery
- **What:** A detached, capsule-shaped floating header suspended at the top of the viewport for marketing and onboarding pages.
- **Mechanics:**
  - *Slots:* Left: Brand logo; Center: Primary navigation anchor links (Programs, Competition, About, Verification); Right: Parent Portal Login trigger + Primary Trial Booking CTA button.
  - *Alignment & Geometry:* `position: fixed; top: 16px; left: 50%; transform: translateX(-50%); width: calc(100% - 32px); max-width: 1080px; height: 56px; border-radius: 9999px;`.
  - *Responsive behavior:* On screens <768px, center links and login trigger are omitted from the pill; the pill keeps only brand, primary CTA button, and a hamburger trigger. Hamburger click summons an animated bottom sheet drawer with 48px touch-target list items.
  - *Interaction states:* Resting background is semi-transparent frosted glass (`rgba(255, 255, 255, 0.75)` or dark equivalent). On page scroll past 100px, container elevation increases with an elevated drop shadow and border opacity transition.
- **Why it works:** Feels lightweight, modern, and inviting; leaves breathing room at the top edges, directing initial visual attention immediately into the hero headline.
- **Adapt for us:**
  - *Surface:* **Parent Public Landing Page & Parent Invite Verification Landing**.
  - *EN/TH considerations:* Pill layout must allow flexible text widths since Thai phrasing can run ~15–20% longer than English equivalents.
  - *Light/Dark theming:* Light theme: white frosted glass with dark neutral text; dark theme: slate glass (`rgba(30, 41, 59, 0.75)`) with bright accent CTA (`#38BDF8` or `#4ADE80`).

---

## 2. Footer Patterns (src: footer.design)

### [Pattern 2.1: Multi-Column Authority Sitemap with Accreditation Badges] — src: footer.design
- **What:** An extensive, structured sitemap footer that reinforces institutional credibility, competition affiliations, and clear categorical navigation.
- **Mechanics:**
  - *Slots:* Top band: Brand statement, school accreditation badges, and authorized HKICO / POSN partner stamps. Main grid: 4 categorical columns (1: Competition Tracks: HKICO, Scratch, POSN Python; 2: Student Learning Portal & Rules; 3: Parent Hub & Schedule; 4: Campus Locations in Bangkok with phone & LINE contact). Bottom band: Copyright, Thai Ministry of Education compliance notes, PDPA privacy link, and bilingual locale switch.
  - *Alignment & Geometry:* Padding `64px 24px 32px 24px`, responsive CSS grid (`grid-template-columns: repeat(4, 1fr)` on desktop, 2x2 on tablet, single column stacked accordion on mobile).
  - *Responsive behavior:* Mobile transforms category columns into collapsible accordion headers to prevent extreme vertical scrolling.
  - *Interaction states:* Links feature underline animations on hover; contact channels (LINE, Phone) have dedicated quick-action tap targets.
- **Why it works:** Thai parents evaluating private education prioritize legitimacy, physical branch credibility, and official competition recognition. An authoritative footer provides reassurance at the end of the page.
- **Adapt for us:**
  - *Surface:* **Public Portal Footer & Parent Hub Terminal Section**.
  - *EN/TH considerations:* Legal and PDPA compliance text must be provided in full Thai legal terminology with clean, readable font weights (400 regular, `14px`).
  - *Light/Dark theming:* Light: deep slate background (`#0F172A`) with light gray text (`#94A3B8`) for visual grounding; Dark: deepest pitch navy (`#020617`) with distinct divider borders (`#1E293B`).

---

### [Pattern 2.2: Minimal Operational Status Strip Footer] — src: footer.design
- **What:** A low-profile, single-row persistent utility footer dedicated to operational stability, latency indicators, and live classroom feedback.
- **Mechanics:**
  - *Slots:* Left: Live service health indicator dot (pulsing green SVG + "All Classroom Systems Active" / "ระบบห้องเรียนปกติ"); Center: Build hash / release version + local server region (Bangkok); Right: Quick Help & LINE Support trigger + Keyboard shortcut cheatsheet toggle.
  - *Alignment & Geometry:* Height `36px` (`h-9`), padding `0 16px`, full width, docked flush at page bottom or table boundary.
  - *Responsive behavior:* On screens <640px, build hash and keyboard shortcuts hide; status dot and emergency support trigger remain visible.
  - *Interaction states:* Status dot tooltip displays real-time WebSocket connection state and ping latency to the local Supabase instance.
- **Why it works:** Provides continuous psychological reassurance to teachers and students during timed coding exams and classroom lessons without consuming vertical viewport space.
- **Adapt for us:**
  - *Surface:* **Teacher Classroom Dashboard, Admin Operations Console, and Student IDE Footer**.
  - *EN/TH considerations:* Short, unambiguous status terms in both languages ("Online" / "ออนไลน์", "Connected" / "เชื่อมต่อแล้ว").
  - *Light/Dark theming:* Muted neutral tones that seamlessly blend into the IDE background: Light mode `#F1F5F9`, dark mode `#090D16`.

---

### [Pattern 2.3: Actionable Card-Deck Terminal Gateway] — src: footer.design
- **What:** A terminal section replacing static link lists with a row of interactive pathway cards that guide unconverted visitors to their specific user persona.
- **Mechanics:**
  - *Slots:* 3 discrete card units sitting above a minimal legal copyright line: Card A: "For Students: Practice Scratch & Python"; Card B: "For Parents: Track Child's Progress via LINE"; Card C: "For Schools: Host HKICO Preliminaries". Each card includes an icon, title, 2-line explanation, and arrow button.
  - *Alignment & Geometry:* 3-column grid with `16px` gap, `16px` inner card padding, rounded corners (`16px`), elevated border (`1px solid var(--border-subtle)`).
  - *Responsive behavior:* Stacks into a single vertical column on mobile with full-width tap cards.
  - *Interaction states:* Card hover triggers subtle `-4px` vertical lift, border accent glow, and arrow translation (`translateX(4px)`).
- **Why it works:** Visitors who scroll to the very bottom without clicking an earlier CTA are undecided; presenting three clear persona pathways gives them a specific, frictionless next step.
- **Adapt for us:**
  - *Surface:* **Parent Invite Landing Page & Course Overview Pages**.
  - *EN/TH considerations:* Action verbs must be natural in Thai (e.g. "เข้าสู่ระบบผู้ปกครอง", "ทดลองเขียนโค้ดทันที").
  - *Light/Dark theming:* Cards use subtle contrast elevation over the base page background: Light mode white cards on `#F8FAFC` base; dark mode `#1E293B` cards on `#0F172A` base.

---

## 3. Call-to-Action (CTA) Section Patterns (src: cta.gallery)

### [Pattern 3.1: High-Contrast Split Reassurance Card with Dual CTA] — src: cta.gallery
- **What:** A boxed, high-contrast banner section that couples a bold value proposition with a high-intent primary button, a no-risk secondary escape, and visible trust badges.
- **Mechanics:**
  - *Slots:* Container: Rounded card container (`border-radius: 24px`, inner padding `48px`). Left column: Eyebrow badge ("HKICO 2026 Preparation"), strong heading, 2-sentence explanatory body, and trust checklist (3 items with green checkmark SVGs: "Bilingual instruction", "Certified instructors", "No prior coding needed"). Right column: Dominant primary action button (`h-14`, high contrast), low-commitment secondary button or link ("Inquire via LINE" / "สอบถามผ่าน LINE"), and micro-reassurance text ("Takes 2 minutes • Instant confirmation").
  - *Alignment & Geometry:* 2-column flex or grid on desktop (60% copy / 40% action); centered vertical stack on mobile (<768px).
  - *Responsive behavior:* On mobile, button stretches to full width (`w-full`) with `48px` minimum height for thumb tapping.
  - *Interaction states:* Primary button has hover brightness boost and active press scale (`0.98`); secondary button features subtle ghost border.
- **Why it works:** Eliminates decision paralysis by presenting one clear primary choice while providing a non-threatening secondary alternative for cautious parents.
- **Adapt for us:**
  - *Surface:* **Parent Invite Acceptance & Free Trial Class Booking**.
  - *EN/TH considerations:* Thai parents value direct LINE chat options; the secondary CTA linking directly to the official LINE OA (`@algorithmics_th`) provides immediate conversion for high-context inquiries.
  - *Light/Dark theming:* Light mode container uses deep royal indigo (`#1E1B4B`) with crisp white text and bright amber/emerald CTA; dark mode uses rich card slate (`#1E293B`) with electric cyan primary CTA (`#06B6D4`).

---

### [Pattern 3.2: Docked Mobile Bottom Conversion Strip] — src: cta.gallery
- **What:** A persistent viewport-docked bottom strip that appears smoothly when the user scrolls past the main hero fold.
- **Mechanics:**
  - *Slots:* Left: Quick summary pill with thumbnail avatar group and short copy ("Next Class Batch: Saturday • 4 Seats Left"); Right: High-contrast action button ("Reserve Spot" / "จองที่นั่ง").
  - *Alignment & Geometry:* `position: fixed; bottom: 0; left: 0; right: 0; z-index: 40; height: 68px; padding: 12px 20px; backdrop-filter: blur(16px);`.
  - *Responsive behavior:* On desktop (>=1024px), can be rendered as a floating floating capsule or suppressed in favor of page CTAs. On mobile (<768px), spans full viewport width with safe-area-inset bottom padding for iOS/Android home indicators.
  - *Interaction states:* Slides up with a smooth CSS transform transition (`translateY(0)` from `translateY(100%)`) after passing 400px scroll threshold; dismissible via a small close cross icon that sets a session storage flag.
- **Why it works:** Parents browsing course details on smartphones frequently lose track of the enrollment trigger; keeping the button persistently docked to the thumb zone drives high conversion rates.
- **Adapt for us:**
  - *Surface:* **Parent Course Catalog, Competition Detail Page, and Mobile Trial Signup**.
  - *EN/TH considerations:* Keep label concise so it fits beside the badge on narrow screens (e.g., "จองสิทธิ์" / "Book Now").
  - *Light/Dark theming:* Light: `rgba(255, 255, 255, 0.92)` with top border `#E2E8F0`; Dark: `rgba(15, 23, 42, 0.92)` with top border `#334155`.

---

### [Pattern 3.3: Integrated Single-Field Fast-Capture Strip] — src: cta.gallery
- **What:** A streamlined inline input-and-button combination designed for rapid parent phone number or LINE ID collection with zero page reload.
- **Mechanics:**
  - *Slots:* Leading icon slot (phone or LINE icon) + single text/tel input field + embedded right-aligned submission button ("Get Free Assessment" / "รับสิทธิ์ประเมินฟรี").
  - *Alignment & Geometry:* Single unified container with pill radius (`border-radius: 9999px`), height `56px`, outer boundary `1px solid var(--border-medium)`. Input field has borderless transparent styling.
  - *Responsive behavior:* On wide screens, single horizontal strip (max-w-lg). On mobile (<480px), input and button break into a stacked rounded column with full-width elements to prevent cramped typing.
  - *Interaction states:* Focus on input highlights the outer container border ring; typing valid 10-digit Thai phone format triggers instant green validation check; submit triggers an inline button spinner and success confirmation checkmark.
- **Why it works:** Reduces form friction to an absolute minimum; in Thailand, asking for phone or LINE ID yields dramatically higher initial completion than demanding multi-step account creation.
- **Adapt for us:**
  - *Surface:* **Parent Landing Trial Capture, Competition Information Request, and Batch Waitlist**.
  - *EN/TH considerations:* Input mask automatically formats Thai phone numbers (`08X-XXX-XXXX` or `09X-XXX-XXXX`) or LINE IDs with helpful bilingual placeholder ("เบอร์โทรศัพท์ หรือ LINE ID").
  - *Light/Dark theming:* Light: pure white background with subtle shadow, deep blue button; Dark: dark slate `#1E293B`, vibrant teal button.

---

## 4. 404 & Empty-State Patterns (src: 404s.design)

### [Pattern 4.1: Character-Led Empathetic Error Recovery] — src: 404s.design
- **What:** A warm, mascot-illustrated error screen that diffuses anxiety and confusion for young learners while offering a single, unambiguous return action.
- **Mechanics:**
  - *Slots:* Top: Original friendly mascot illustration (e.g., an animated robot or explorer character looking at a puzzle map with a quizzical expression); Center: Large friendly title ("Oops! This Coding Island is Floating Away" / "อุ๊ย! เกาะบทเรียนนี้หาไม่เจอ"), followed by a reassuring 1-sentence explanation ("The lesson link might be outdated or closed by your teacher."); Bottom: High-contrast primary action button ("Back to My Course Island" / "กลับสู่แผนที่การเรียน") + Secondary link ("Ask Teacher via Chat" / "แจ้งคุณครูผู้สอน").
  - *Alignment & Geometry:* Centered vertical column (`max-w-md`), generous spacing (`py-16`), responsive illustration dimensions (max `280px` width on desktop, `200px` on mobile).
  - *Responsive behavior:* Perfectly centered across phone, tablet, and desktop viewports with zero horizontal scrolling.
  - *Interaction states:* Primary button has cheerful hover scale effect; character illustration has subtle ambient CSS floating bob animation (`@keyframes float`).
- **Why it works:** Young students (ages 8–15) often panic or assume they broke the computer when confronted with cryptic error codes. Empathetic character framing turns an error into a playful moment with a clear way back.
- **Adapt for us:**
  - *Surface:* **Student Portal 404 Error Page & "Lesson Closed" / "Module Locked" State**.
  - *EN/TH considerations:* Tone of voice must be encouraging, polite, and age-appropriate in Thai (avoiding harsh direct translations of "Error" or "Not Found").
  - *Light/Dark theming:* Light mode: soft sky blue and warm cloud background; dark mode: deep cosmic navy background with glowing constellation accents.

---

### [Pattern 4.2: Actionable Operational Empty State with Remedy Steps] — src: 404s.design
- **What:** A structured empty-state placeholder for operational dashboards that explains *why* data is absent and provides instant buttons to resolve the state.
- **Mechanics:**
  - *Slots:* Centered container inside the data grid or table card. Top: Rounded icon container (`64px x 64px`, muted background, subtle icon e.g. graduation cap or folder); Center: Bold title ("No Active Students in This Batch" / "ไม่พบข้อมูลนักเรียนในห้องเรียนนี้"), followed by a diagnostic bullet list or short explanation ("1. Check the branch selector. 2. Verify student enrollments have been published."); Bottom: Dual button group: Primary Action ("Enroll New Student" / "เพิ่มนักเรียน") + Secondary Action ("Reset Filters" / "ล้างตัวกรอง").
  - *Alignment & Geometry:* Embedded directly inside table container or card area, min-height `320px`, centered flexbox column.
  - *Responsive behavior:* Adapts to container width, resizing comfortably from small dashboard cards to full-screen administrative tables.
  - *Interaction states:* Reset filter button immediately restores default search parameters with a single click.
- **Why it works:** Prevents administrative paralysis; teachers and administrators immediately understand whether the empty view is normal, a filter accident, or requires new student enrollment.
- **Adapt for us:**
  - *Surface:* **Teacher Attendance Roster, Admin "Class Not Found", and Grading Submission Queue**.
  - *EN/TH considerations:* Clear, precise terminology for administrative actions ("ล้างตัวกรอง", "เพิ่มรายชื่อนักเรียน").
  - *Light/Dark theming:* Light: border dashed `#CBD5E1`, surface `#F8FAFC`; Dark: border dashed `#334155`, surface `#0F172A`.

---

### [Pattern 4.3: Interactive Mini-Canvas Recovery Playground] — src: 404s.design
- **What:** A playful 404 screen featuring an embedded, lightweight interactive 3D/canvas widget where the user can manipulate a small character or block before returning home.
- **Mechanics:**
  - *Slots:* Split or stacked view: One half displays an interactive Three.js mini-stage (a low-poly rover or rover-cube that turns and responds to arrow keys/mouse drag); The other half displays the error code badge ("Error 404"), a playful message ("You programmed yourself outside the sandbox!"), and a fast navigation drawer linking to active courses.
  - *Alignment & Geometry:* Split 50/50 desktop layout, stacked vertical on mobile with fixed canvas height (`240px`).
  - *Responsive behavior:* Canvas maintains proper aspect ratio and respects device pixel ratio; disabled smoothly if WebGL is unavailable or user enables `prefers-reduced-motion`.
  - *Interaction states:* Mouse movement or touch drag rotates the 3D rover model; clicking the model causes it to do a joyful jump animation.
- **Why it works:** Showcases the school's high-tech identity (Three.js, 3D, creative coding) even during a failure state; leaves visitors with an impression of craftsmanship.
- **Adapt for us:**
  - *Surface:* **Global Platform 404 Page (Students, Parents, Public)**.
  - *EN/TH considerations:* Short code snippet comments shown as decorative background elements can feature bilingual Python/Scratch syntax.
  - *Light/Dark theming:* Seamless background matching the global theme with zero canvas edge seams.

---

## 5. Hero Section Patterns (src: supahero.io)

### [Pattern 5.1: Asymmetric Split Hero with Live Interactive Simulation Stage] — src: supahero.io
- **What:** An authoritative above-the-fold composition dividing the canvas between a strong value proposition on the left and an active, interactive coding simulation on the right.
- **Mechanics:**
  - *Slots:* Left Column: Announcement badge pill ("🏆 HKICO 2026 Gold Medal Pathway"), display headline with bold accent span, 2-sentence explanatory paragraph, dual CTA buttons (Primary: "Book Free Coding Assessment", Secondary: "View Competition Syllabus"), and social proof badge strip (5-star rating + "Over 2,500 Thai students taught"). Right Column: A realistic browser/editor mockup displaying an active Blockly puzzle or Python turtle/rover script running in real time.
  - *Alignment & Geometry:* 12-column responsive grid (7 cols left, 5 cols right on desktop; full-width stacked on mobile). Max-width `1200px`, padding `64px 24px`.
  - *Responsive behavior:* On screens <1024px, layout stacks vertically: Headline and CTA first, interactive stage directly below, social proof anchored at the bottom.
  - *Interaction states:* Visitors can click "Run" on the simulated editor to watch the rover solve a maze or move blocks in real time.
- **Why it works:** Demonstrates real student capability immediately above the fold rather than just making abstract marketing claims; builds immediate confidence among academic parents.
- **Adapt for us:**
  - *Surface:* **Platform Homepage & HKICO Competition Landing Page**.
  - *EN/TH considerations:* Thai headlines need generous line height (`1.3` to `1.4`) and clear font weights to prevent vowel/tone-mark overlap with upper lines.
  - *Light/Dark theming:* Light: vibrant clean surface with indigo/emerald accents; Dark: deep space background with subtle gradient glow behind the interactive stage frame.

---

### [Pattern 5.2: Bento-Matrix Proof & Progression Hero] — src: supahero.io
- **What:** A modular multi-cell hero matrix that presents the core message alongside simultaneous evidence tiles (exam statistics, student project spotlight, curriculum tags).
- **Mechanics:**
  - *Slots:* Top center: Hero headline + core call to action. Directly beneath: A 4-cell bento grid: Cell A (wide 2-col): Interactive code snippet showing Scratch-to-Python transition; Cell B (1-col): Key competition outcome metric ("100% Pass Rate in HKICO Thailand Preliminary"); Cell C (1-col): Live instructor verification badge; Cell D (2-col): Interactive course track badges (Scratch, Roblox Luau, POSN Python).
  - *Alignment & Geometry:* CSS Grid `grid-template-columns: repeat(3, 1fr)`, gap `16px`, container max-width `1140px`.
  - *Responsive behavior:* On tablet (2 cols), on mobile (single column stack).
  - *Interaction states:* Hovering any bento card provides subtle elevation and highlights related curriculum links.
- **Why it works:** Analytical parents (especially those preparing children for selective exams like POSN Computer Science) want structured facts, outcomes, and curriculum clarity without endless scrolling.
- **Adapt for us:**
  - *Surface:* **Python for POSN & HKICO Advanced Track Landing Page**.
  - *EN/TH considerations:* Metric cards must clearly distinguish between Thai national POSN olympiad criteria and international HKICO competition tracks in both languages.
  - *Light/Dark theming:* Bento cards use subtle border gradients (`linear-gradient(135deg, rgba(255,255,255,0.2), transparent)`) in dark mode and clean drop shadows in light mode.

---

### [Pattern 5.3: Centered Motivational Hero with Ambient 3D Depth] — src: supahero.io
- **What:** A focused, centered typographic hero framed by subtle floating 3D voxel tokens and ambient geometric shapes that respond gently to pointer movement.
- **Mechanics:**
  - *Slots:* Center stack: Level/Grade badge pill ("Age 8–15 Coding Adventure") -> Monumental display heading ("Build Games. Win Medals. Code the Future.") -> Clarifying paragraph (max-w-2xl) -> Primary button pair -> Ambient background layer: Floating low-poly code cubes and algorithmic tokens floating with subtle parallax depth.
  - *Alignment & Geometry:* Centered flex column, minimum height `80vh`, flex justify-center, items-center, text-center.
  - *Responsive behavior:* On mobile devices, ambient 3D elements settle into static background accents to conserve GPU and battery life.
  - *Interaction states:* Primary CTA button features an ambient glow halo that pulses gently; hovering secondary CTA reveals curriculum roadmap tooltip.
- **Why it works:** Creates an inspiring, premium atmosphere that excites both students and parents on their first visit, elevating the school above generic tutoring services.
- **Adapt for us:**
  - *Surface:* **Student Portal First-Time Welcome Screen & Island Map Entrance**.
  - *EN/TH considerations:* Dual-language toggle sits cleanly in the top bar while the centered heading maintains equal visual weight in English and Thai.
  - *Light/Dark theming:* Light theme features crisp white base with pastel blue/purple atmospheric radiance; dark theme features cosmic dark blue (`#0A0E1A`) with cyan neon particle accents.

---

## 6. App Screenshot & Feature Showcase Patterns (src: appshot.gallery)

### [Pattern 6.1: Perspective-Tilted Multi-Device Cross-Platform Showcase] — src: appshot.gallery
- **What:** A 3D isometric device showcase displaying the learning platform across a coordinated trio of desktop laptop, iPad/tablet, and mobile phone frames.
- **Mechanics:**
  - *Slots:* Left: Tablet frame showing student coding blocks; Center: Laptop frame (primary elevation) showing full IDE and Scratch stage; Right: Mobile phone frame showing parent progress notifications and badge achievements. Floating feature callout pins connect to key UI components.
  - *Alignment & Geometry:* Isometric projection using CSS transforms (`transform: perspective(1400px) rotateX(10deg) rotateY(-8deg)`) with deep layered drop shadows (`box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25)`).
  - *Responsive behavior:* On desktop, full 3D angled composition. On mobile/tablet (<768px), transforms flatten into a clean, horizontal swipeable carousel displaying one flat device frame at a time.
  - *Interaction states:* Hovering any device tilts it forward into focus (`scale(1.03)`, resets rotation) while dimming adjacent devices slightly.
- **Why it works:** Visually answers the most frequent parent question ("Does my child need a high-end PC, or can they practice on our family iPad?") in a single instantaneous image.
- **Adapt for us:**
  - *Surface:* **Parent Portal Introduction, Device Requirements Page, and Trial Booking Walkthrough**.
  - *EN/TH considerations:* Device screens must display localized Thai and English user interfaces simultaneously to demonstrate full bilingual capability.
  - *Light/Dark theming:* Device bezels render in clean neutral dark titanium or silver depending on the active theme, maintaining crisp contrast against the background.

---

### [Pattern 6.2: Magnified UI Callout Feature Spotlight Card] — src: appshot.gallery
- **What:** A feature demonstration card that isolates a full software screenshot and magnifies a critical micro-interaction (e.g., autograder verdict or error explanation) with an annotated badge.
- **Mechanics:**
  - *Slots:* Base layer: Soft-blurred or slightly dimmed full screenshot of the student IDE. Focal layer: A circular or rounded-rectangular magnified crop of the code autograder / hint drawer, elevated with an intense drop shadow and border ring. Annotation layer: A floating badge connected via an SVG leader line explaining the feature ("AI-Guided Hints: Helps students fix logic errors without giving away the answer").
  - *Alignment & Geometry:* Card container with `16px` padding, max-width `680px`, elevated border.
  - *Responsive behavior:* On smaller viewports, the full screenshot hides and the card displays only the crisp, magnified UI snippet with its annotation.
  - *Interaction states:* Tapping the callout pin opens an expanded preview with interactive playback of that specific UI state.
- **Why it works:** Prevents screenshot fatigue; instead of overwhelming parents or teachers with dense full-screen captures, it focuses attention on the exact educational value proposition.
- **Adapt for us:**
  - *Surface:* **Teacher Evaluation Tools Showcase & Curriculum Quality Deep-Dive**.
  - *EN/TH considerations:* Annotations must be concisely written in Thai and English with clear font hierarchy.
  - *Light/Dark theming:* Callout badge uses high-contrast surface (`#FFFFFF` in light, `#0F172A` in dark) with contrasting SVG pointer lines.

---

### [Pattern 6.3: Step-by-Step Progressive Walkthrough Carousel] — src: appshot.gallery
- **What:** A sequential horizontal storyboard presenting an end-to-end student journey across numbered screenshot cards that map to lesson phases.
- **Mechanics:**
  - *Slots:* Top indicator: Numbered step pill rail ("1. Concept Briefing" -> "2. Interactive Block Coding" -> "3. Python Synthesis" -> "4. Competition Medal Submission"). Main body: Synchronized mockup card displaying the exact student interface during that phase, accompanied by a 2-line explanation and expected learning outcome badge.
  - *Alignment & Geometry:* Horizontal flex container with CSS scroll-snap (`scroll-snap-type: x mandatory`), each slide card `min-w-[85vw]` on mobile, `w-full` tabbed card on desktop.
  - *Responsive behavior:* Desktop features interactive tab buttons to jump between steps; mobile supports native horizontal touch swipe with indicator dots.
  - *Interaction states:* Active step tab highlights with smooth sliding indicator pill; automatic timer advances slides every 6 seconds unless user pauses by hovering or touching.
- **Why it works:** Demystifies the 90-minute classroom experience for parents, showing step-by-step how a child progresses from visual concepts to real textual code.
- **Adapt for us:**
  - *Surface:* **Parent Onboarding Flow, Curriculum Detail Pages, and Trial Confirmation Screen**.
  - *EN/TH considerations:* Step titles and outcome metrics must clearly map to recognized Thai educational milestones.
  - *Light/Dark theming:* Step rail uses tokenized indicators (`--accent-primary` for active, `--text-muted` for upcoming).

---

## Top Picks for Our Platform Overhaul

The following three patterns deliver the highest immediate return on investment for the Algorithmics Thailand redesign:

1. **[Pattern 1.1: Contextual Stepper Top Bar] (src: navbar.gallery)**
   - *Why it is essential:* Directly solves the interface fragmentation in the **Student Lesson Stage** (HKICO Scratch & POSN Python). By anchoring module progression, back escape, bilingual toggle, and the primary "Check Code / Next" action into a unified, responsive 56px top bar, it clears screen real estate for the coding stage and eliminates confusing floating controls.

2. **[Pattern 3.1: High-Contrast Split Reassurance Card with Dual CTA] (src: cta.gallery)**
   - *Why it is essential:* The single most critical conversion touchpoint is the **Parent Invite Acceptance & Trial Signup** flow. Providing a dominant primary commitment button paired with a frictionless direct LINE inquiry link and bilingual trust badges directly matches the communication habits of Thai parents.

3. **[Pattern 4.2: Actionable Operational Empty State with Remedy Steps] (src: 404s.design)**
   - *Why it is essential:* Eliminates administrative confusion in the **Teacher Classroom Console and Admin Management Screens**. When teachers open empty student rosters, batch lists, or submission queues, this pattern replaces blank screens with explicit diagnostic explanations and one-click corrective actions ("Enroll Student", "Reset Filters").
