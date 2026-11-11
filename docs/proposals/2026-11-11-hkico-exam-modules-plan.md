# HKICO Exam-Based Modules Plan: Scratch & Blockly Curriculum Architecture (GPT Plan)

GPT builder, 11 Nov 2026, branch `gpt/sleep1109-next-phase-plan` from Sleep1109 `33de1c93` (worktree `.worktrees/gpt-sleep1109-plan`).

---

## 1. Executive Summary & Context

### Authority & Directives
1. **Owner 9 Nov Next-Phase Directive**:
   > "But after tonight build finished we push to more lesson implement on all hkico use more real exam on course all game for their own module and loaded in all lesson. Plan first, build on your go."
2. **Owner 31 Oct Unique Games & Island Plan**:
   > "a game/story per lesson, an island per exam; 9 Nov: after tonight, more HKICO lessons from real exams + a game per module in every lesson; plan, then build on go."
3. **Owner 10 Nov Roadmap Notes**:
   > "Can we make it like dune and you ride a Sand Seal from Zelda BOTW?" · "Riding Sand Seal" · "Pong Riding Sand Seal, also make a boat for other Normal island."
4. **Relief RESUME DIRECTIVE (11 Nov 18:46)**:
   > "Plan next exam-based HKICO modules (Scratch/Blockly exam question mappings per Owner directive). Owner is traveling home, so we are keeping all tracks advancing."

### Ownership Boundaries & Security Constraints
- **Strict Data & Exam Access Boundary**: GPT **never opens `exams/`, `data/`, or `review/` packs**. All syllabus structures, module progressions, question archetypes, and block constraints are derived exclusively from public catalog definitions (`platform/courses/posn/src/catalog.ts`), existing shipped lesson architectures (`hkico-sc1-l1..l4`, `hkico-bl1-l1..l4`), and standard published HKICO competition syllabi.
- **Role Ownership**:
  - **GPT owns**: 2D / Lite stage looks, landmark vector assets, slot responsiveness, game mechanics integration in 2D (`SpriteStage.tsx`, `sandstorm.ts`, `sprite.ts`), lesson step specification models, and unit tests.
  - **Claude owns**: Foundation, student `/learn` portal, courses runner runtime, 3D assets (`Stage3D.tsx`, `desert3d.ts`), exam analysis (`exams/`), and lesson runner registries.
  - **Relief owns**: QA, database windows, pgTAP, full Playwright e2e, review decks, gates, and Sleep1109 integration merges.
- **Docs-Only Contract**: This is an architectural proposal and curriculum mapping plan. **No production build, code edits, or schema changes occur without explicit Owner approval ("go").**

---

## 2. Complete HKICO Scratch Curriculum Architecture (sc1 to sc5 + Final)

The HKICO Scratch course prepares primary and lower secondary learners for the international competition through an expedition across the Great Sand Sea. Pong and the loyal Sand Seal journey between distinct desert outposts, with every module introducing authentic competition block mechanisms.

### Overview of Modules

| Module ID | Module Title (EN / TH) | Landmark / Outpost | Vehicle / Travel Mode | Core Exam Concepts |
|---|---|---|---|---|
| `sc1` (Shipped) | Motion & Stage Coordinates / พิกัดและการเคลื่อนที่ | Desert Beacon Camp (`camp`) | On foot / Footprints | `go to x:y:`, `change x/y by`, `point in direction`, `move`, `turn`, `repeat` |
| `sc2` (Next Phase) | Looks, Costumes & Sensing / รูปลักษณ์และเซนเซอร์ | Shifting Dunes Oasis (`oasis`) | Sand Seal Sled (glide) | `next costume`, `say ... for`, `touching edge?`, `touching color?`, `ask and wait`, `answer` |
| `sc3` (Next Phase) | Events & Broadcast / เหตุการณ์และการส่งสัญญาณ | Signal Tower Mesa (`tower`) | Sand Seal Relay | `when flag clicked`, `when key pressed`, `broadcast [msg]`, `when I receive [msg]`, 2-sprite coordination |
| `sc4` (Next Phase) | Conditionals & Nested Loops / เงื่อนไขและลูปซ้อน | Dune Canyon Gate (`gate`) | Sand-Runner Buggy | `if then`, `if then else`, `repeat until`, `and`, `or`, `not`, nested logic trees |
| `sc5` (Next Phase) | Custom Blocks, Pen & Clones / บล็อกสร้างเองและโคลน | Nana's Foundry Workshop (`nana`) | Mechanized Sand-Boat | `define block(param)`, `pen down/up`, `set pen color`, `create clone`, `when start as clone` |
| `sc-final` | HKICO Scratch Championship / การสอบชิงแชมป์ Scratch | The Grand Sand Sea Crossing (`sea`) | Full Expedition Fleet | Multi-problem authentic competition paper synthesis (15 pts) |

---

### Detailed Lesson Specifications: Scratch

#### Module sc1 (Shipped Baseline): Motion & Stage Coordinates (`hkico-sc-motion`)
- **sc1-l1**: *x and y on the stage* (x และ y บนเวที) — Coordinates, center origin `(0,0)`, positive/negative quadrants.
- **sc1-l2**: *Direction, move and turn* (ทิศทาง การเดิน และการหมุน) — Heading degrees (90 right, 0 up, 180 down, -90 left), turn angles.
- **sc1-l3**: *Repeat* (การทำซ้ำด้วย repeat) — Loop iteration counts, path perimeter repeats.
- **sc1-l4**: *Variables and the sprite* (ตัวแปรกับตัวละคร) — Storing step size, speed modifiers, coordinate registers.

#### Module sc2 (Next Phase): Costumes, Looks & Sensing (`hkico-sc-sensing`)
*Theme: Crossing the Shifting Dunes to the Oasis with the friendly Sand Seal.*
1. **sc2-l1: Costumes & Sprite Animation (การเปลี่ยนชุดตัวละครและการขยับท่าทาง)**
   - **Exam Stem**: *"What is the costume number of the sprite after the script finishes?"* / *"ชุดตัวละครหมายเลขใดแสดงอยู่เมื่อโปรแกรมทำงานจบ?"*
   - **Story (EN/TH)**: Pong straps sand goggles onto the Sand Seal. With every running stride across the sand waves, the Seal switches costumes to glide smoothly. / ป๋องสวมแว่นกันทรายให้แมวน้ำทราย ทุกก้าวที่ไถลข้ามคลื่นทราย แมวน้ำทรายจะเปลี่ยนชุดตัวละคร (costume) เพื่อทำท่าไถลอย่างลื่นไหล
   - **Key Blocks**: `switch costume to [costume2]`, `next costume`, `costume [number v]`.
   - **Game Action**: Pong and Sand Seal glide 1 leg toward the Oasis. Replay animates the sprite frame cycle over the dunes.
2. **sc2-l2: Speech Bubbles & Sound Cues (กล่องคำพูดและเสียงบอกทาง)**
   - **Exam Stem**: *"What does the sprite say at the end of the script?"* / *"ตัวละครพูดว่าอะไรในตอนท้ายของโปรแกรม?"*
   - **Story (EN/TH)**: Pong uses a signal horn to call out distance markers. Speech bubbles show the message on stage while code advances. / ป๋องใช้แตรสัญญาณบอกระยะทาง กล่องคำพูดจะแสดงข้อความบนเวทีขณะที่โปรแกรมทำงานต่อ
   - **Key Blocks**: `say [Hello!] for (2) secs`, `say [text]`, `think [Hmm...]`.
   - **Game Action**: Pong's speech bubble pops up with exact computed strings; Sand Seal perks up ears.
3. **sc2-l3: Touching Edge & Boundary Detection (การแตะขอบเวทีและสิ่งกีดขวาง)**
   - **Exam Stem**: *"How many times does the sprite bounce or turn before stopping?"* / *"ตัวละครสะท้อนหรือหมุนกี่ครั้งก่อนที่จะหยุดเดิน?"*
   - **Story (EN/TH)**: High rocky dunes border the trail. When the Sand Seal touches the dune edge, it steers back onto the open trail. / เนินหินสูงชันล้อมรอบเส้นทาง เมื่อแมวน้ำทรายแตะโดนขอบทาง มันจะหักเลี้ยวกลับเข้าสู่เส้นทางโล่ง
   - **Key Blocks**: `touching [edge v]?`, `if on edge, bounce`, `touching color [#color]?`.
   - **Game Action**: Sprite checks boundary condition; stage displays boundary glow; obstacle detection ripple.
4. **sc2-l4: Asking & Answering (การถามและรับคำตอบด้วย ask/answer)**
   - **Exam Stem**: *"What does the program display when given the input 45?"* / *"โปรแกรมแสดงผลลัพธ์ใดเมื่อใส่ค่า 45 เข้าไป?"*
   - **Story (EN/TH)**: The Oasis gatekeeper asks for the travelers' expedition pass number. The `answer` block feeds into travel calculations. / ผู้ดูแลประตูโอเอซิสถามรหัสผ่านคณะเดินทาง บล็อก `answer` จะรับค่าเพื่อนำไปคำนวณการเดินทางต่อ
   - **Key Blocks**: `ask [Enter distance:] and wait`, `answer`, `join [text1] [text2]`.
   - **Game Action**: Interactive prompt box appears; Sand Seal nods when input satisfies entry criteria.

#### Module sc3 (Next Phase): Events & Broadcast Messaging (`hkico-sc-events`)
*Theme: Relaying signals across the Firefly Mesa Signal Towers.*
1. **sc3-l1: Green Flag & Sprite Click Triggers (เหตุการณ์เมื่อเริ่มและเมื่อคลิกตัวละคร)**
   - **Exam Stem**: *"Which action causes the sprite to move to (100, 50)?"* / *"การกระทำใดทำให้ตัวละครย้ายไปยังตำแหน่ง (100, 50)?"*
   - **Story (EN/TH)**: At the mesa base, each beacon awakens with a distinct signal trigger. Clicking a lantern lights its flame. / ที่ฐานเขาหิ่งห้อย ประภาคารแต่ละแห่งจะตื่นขึ้นด้วยสัญญาณต่างกัน การคลิกที่ตะเกียงจะจุดไฟนำทาง
   - **Key Blocks**: `when green flag clicked`, `when this sprite clicked`.
   - **Game Action**: Tapping lanterns lights stage beacons; Pong salutes from the tower ledge.
2. **sc3-l2: Key Press Controls & Steering (การควบคุมทิศทางด้วยแป้นพิมพ์)**
   - **Exam Stem**: *"After pressing 'Right Arrow' 3 times and 'Up Arrow' 2 times, where is the sprite?"* / *"หลังจากกดปุ่ม 'ลูกศรขวา' 3 ครั้งและ 'ลูกศรขึ้น' 2 ครั้ง ตัวละครจะอยู่ที่ตำแหน่งใด?"*
   - **Story (EN/TH)**: Steering the Sand Seal across windy cross-currents requires precise keyboard steering commands. / การบังคับแมวน้ำทรายฝ่ากระแสลมขวาง ต้องใช้ปุ่มลูกศรควบคุมทิศทางอย่างแม่นยำ
   - **Key Blocks**: `when [space v] key pressed`, `key [any v] pressed?`.
   - **Game Action**: Discrete key steps drive Sand Seal maneuvers over the sandstone terrain.
3. **sc3-l3: Broadcast & Receiver Chains (การส่งและรับสัญญาณ broadcast)**
   - **Exam Stem**: *"In what order are the messages received and processed?"* / *"ข้อความสัญญาณถูกรับและประมวลผลตามลำดับใด?"*
   - **Story (EN/TH)**: The watchtower fires an amber flare (`broadcast [storm-alert]`). Every outpost station receives the flare and seals its shutters. / หอสังเกตการณ์ยิงพลุสัญญาณสีอำพัน (`broadcast [เตือนพายุ]`) ทุกสถานีย่อยได้รับสัญญาณและปิดหน้าต่างหลบลม
   - **Key Blocks**: `broadcast [message1]`, `broadcast [message1] and wait`, `when I receive [message1]`.
   - **Game Action**: Visual flare arches across the stage; receiver markers flash sequentially.
4. **sc3-l4: Two-Sprite Coordination (การทำงานประสานกันระหว่าง 2 ตัวละคร)**
   - **Exam Stem**: *"What does Sprite 2 say when Sprite 1 arrives at the marker?"* / *"ตัวละครที่ 2 จะพูดว่าอะไรเมื่อตัวละครที่ 1 เดินทางมาถึงจุดหมาย?"*
   - **Story (EN/TH)**: Pong and Wun work together at the relay station: Pong signals arrival, and Wun unlocks the supply cache. / ป๋องกับวุ้นทำงานร่วมกันที่สถานีสื่อสาร เมื่อป๋องส่งสัญญาณถึงจุดหมาย วุ้นจะปลดล็อกคลังเสบียง
   - **Key Blocks**: Multi-sprite message handoffs, synchronizing movement with `broadcast and wait`.
   - **Game Action**: Two sprites interact on stage; handoff animation marks step success.

#### Module sc4 (Next Phase): Conditionals & Nested Flow (`hkico-sc-control`)
*Theme: Navigating the Dune Canyon Gate labyrinth.*
1. **sc4-l1: Single-Branch Decisions with `if then` (การตัดสินใจทางเดียวด้วย if then)**
   - **Exam Stem**: *"Does the sprite enter the canyon chamber under the given conditions?"* / *"ตัวละครจะเดินเข้าสู่ห้องหุบเขาหรือไม่ภายใต้เงื่อนไขที่กำหนด?"*
   - **Story (EN/TH)**: Ancient canyon doors only open when the sun sensor detects sufficient daylight (`sunlight > 80`). / ประตูหุบเขาโบราณจะเปิดก็ต่อเมื่อเซนเซอร์ตรวจพบแสงแดดเพียงพอเท่านั้น
   - **Key Blocks**: `if <condition> then`, relational operators (`<`, `=`, `>`).
   - **Game Action**: Door stone mechanism slides open if condition holds; Sand Seal slips through.
2. **sc4-l2: Dual-Branch Flow with `if then else` (ทางเลือกสองทางด้วย if then else)**
   - **Exam Stem**: *"What is the final value of variable 'route' when energy is 35?"* / *"ค่าสุดท้ายของตัวแปร 'route' คืออะไรเมื่อค่าพลังงานเท่ากับ 35?"*
   - **Story (EN/TH)**: The trail forks: if the canyon path is clear, go forward; otherwise, take the higher ridge bypass. / เส้นทางแยกเป็นสองสาย: ถ้าทางหุบเขาโล่งให้เดินตรงไป มิฉะนั้นให้เลี่ยงขึ้นทางสันเขาด้านบน
   - **Key Blocks**: `if <condition> then ... else ...`.
   - **Game Action**: Stage path highlights chosen fork based on variable state.
3. **sc4-l3: Goal-Seeking Loops with `repeat until` (การทำซ้ำจนกว่าจะบรรลุเป้าหมาย)**
   - **Exam Stem**: *"How many steps does the sprite take until touching the goal marker?"* / *"ตัวละครก้าวเดินกี่ก้าว จนกระทั่งแตะเครื่องหมายเป้าหมาย?"*
   - **Story (EN/TH)**: Pong rides forward step by step until the Sand Seal reaches the canyon spring (`repeat until <touching spring>`). / ป๋องนั่งไถลไปข้างหน้าทีละก้าว จนกระทั่งแมวน้ำทรายถึงตาน้ำหุบเขา (`repeat until <แตะตาน้ำ>`)
   - **Key Blocks**: `repeat until <touching [target v]?>`, step counter increments.
   - **Game Action**: Iterative walking animation halts dynamically upon reaching target marker.
4. **sc4-l4: Compound Logic & Multi-Sensor Guarding (ตรรกะเชิงซ้อน and / or / not)**
   - **Exam Stem**: *"Which inputs make the alarm trigger (TRUE)?"* / *"ค่าตัวแปรใดที่ทำให้สัญญาณเตือนภัยทำงาน (TRUE)?"*
   - **Story (EN/TH)**: Navigating the narrow chasm requires both adequate light AND low wind speed (`light > 50 and wind < 20`). / การผ่านซอกเขาแคบต้องอาศัยทั้งแสงที่พอเหมาะและแรงลมที่เบา (`แสง > 50 and ลม < 20`)
   - **Key Blocks**: `<> and <>`, `<> or <>`, `not <>`.
   - **Game Action**: Dual-gauge dials on the 2D stage reflect truth values; gate unlocks on true compound test.

#### Module sc5 (Next Phase): Custom Blocks, Pen & Clones (`hkico-sc-advanced`)
*Theme: Nana's Automaton Workshop & Foundry.*
1. **sc5-l1: My Blocks / Custom Procedures (การสร้างบล็อกฟังก์ชันของตัวเอง)**
   - **Exam Stem**: *"How many total moves does the program execute across all procedure calls?"* / *"โปรแกรมสั่งเดินทั้งหมดกี่ก้าวจากการเรียกใช้บล็อกคำสั่งย่อยทั้งหมด?"*
   - **Story (EN/TH)**: Nana teaches Pong how to define reusable movement routines (`define sand-patrol`) so the program stays organized. / ยายสอนให้ป๋องสร้างชุดคำสั่งที่ใช้ซ้ำได้ (`define ตรวจทราย`) เพื่อให้โปรแกรมเป็นระเบียบ
   - **Key Blocks**: `define [block_name]`, `[block_name]`.
   - **Game Action**: Reusable pattern plays out cleanly; Pong tracks subroutine execution.
2. **sc5-l2: Procedures with Numeric & String Inputs (บล็อกคำสั่งย่อยที่รับพารามิเตอร์)**
   - **Exam Stem**: *"What does the sprite say after running `draw-steps (4) (20)`?"* / *"ตัวละครพูดว่าอะไรหลังจากเรียกใช้คำสั่ง `draw-steps (4) (20)`?"*
   - **Story (EN/TH)**: Custom blocks take distance and turn angle as inputs, allowing one block to create varied trail patterns. / บล็อกคำสั่งย่อยรับระยะทางและมุมเลี้ยวเป็นค่าพารามิเตอร์ ทำให้บล็อกเดียววาดลายทางเดินได้หลากหลาย
   - **Key Blocks**: `define [walk (steps) and turn (angle)]`, parameter slots.
   - **Game Action**: Parameter values pop into place inside the execution stack; sprite moves dynamically.
3. **sc5-l3: Pen Trails & Geometric Patterns (การวาดเส้นและรูปทรงเรขาคณิตด้วยปากกา)**
   - **Exam Stem**: *"Which geometric shape does the pen trace on the stage?"* / *"ปากกาวาดรูปทรงเรขาคณิตใดลงบนเวที?"*
   - **Story (EN/TH)**: The Sand Seal draws surveyor markers in the smooth sand using a tail-rake pen. Regular polygons emerge from loop repeats. / แมวน้ำทรายใช้คราดหางลากเส้นสำรวจลงบนผืนทรายเรียบ เกิดเป็นรูปเรขาคณิตสมมาตรจากการวนซ้ำ
   - **Key Blocks**: `pen down`, `pen up`, `set pen color to [#color]`, `set pen size to (3)`.
   - **Game Action**: Stage vector canvas traces sharp geometric vector lines following sprite movement.
4. **sc5-l4: Clones & Multi-Instance Obstacles (การสร้างร่างโคลนและการสแตมป์)**
   - **Exam Stem**: *"How many total active sprites and clones exist when the script ends?"* / *"มีตัวละครจริงและร่างโคลนรวมกันทั้งหมดกี่ตัวเมื่อโปรแกรมทำงานจบ?"*
   - **Story (EN/TH)**: Nana deploys mini scout probes across the desert grid. Each clone navigates independently before self-deleting. / ยายปล่อยหุ่นสำรวจจิ๋วออกไปทั่วผืนทราย ร่างโคลนแต่ละตัวจะออกเดินทางสำรวจด้วยตนเองก่อนสลายตัว
   - **Key Blocks**: `create clone of [myself v]`, `when I start as a clone`, `delete this clone`.
   - **Game Action**: Multi-sprite fleet fans out across the 2D stage; synchronized inspection.

---

## 3. Complete HKICO Blockly Curriculum Architecture (bl1 to bl5 + Final)

The HKICO Blockly competition tests rigorous computational thinking through visual block programming. Each lesson uses the authentic HKICO exam prompt stem: **"What is the expected output?"** / **"ผลลัพธ์ที่ได้คืออะไร"**.

### Overview of Modules

| Module ID | Module Title (EN / TH) | Destination Landmark | Vehicle / Theme | Core Exam Concepts |
|---|---|---|---|---|
| `bl1` (Shipped) | Values, Math, Strings & Logic / ค่า ข้อมูล และตรรกะ | Oasis Grove (`oasis`) | Caravan Foot-trail | Variables, arithmetic, string concatenation, substring, if/else |
| `bl2` (Next Phase) | Loops, Counting & Accumulators / ลูปและการสะสมค่า | Waypoint Well (`well`) | Supply Wagon | `count with`, `repeat while/until`, accumulators, running totals, break/continue |
| `bl3` (Next Phase) | Lists & Collections / ลิสต์และชุดข้อมูล | Warehouse Depot (`depot`) | Cargo Transporter | List indexing (1-based), append/insert, list traversal, finding min/max |
| `bl4` (Next Phase) | Functions & Return Values / ฟังก์ชันและการคืนค่า | Celestial Observatory (`observatory`) | Brass Astrolabe | Function definition, arguments, return values, recursion basics |
| `bl5` (Next Phase) | Algorithms, Searching & Sorting / ขั้นตอนวิธี ค้นหาและเรียงลำดับ | Sand-Boat Harbor (`yard`) | Sand-Runner Racer | Linear search, binary search concepts, bubble sort sequence tracing |
| `bl-final` | HKICO Blockly Championship / การสอบชิงแชมป์ Blockly | Grand Oasis Pavilion (`pavilion`) | Champion Sand-Boat | Full paper simulation, multi-variable tracing, timed output calculation |

---

### Detailed Lesson Specifications: Blockly

#### Module bl1 (Shipped Baseline): Values and Blocks (`hkico-bl-values`)
- **bl1-l1**: *Variables: set, change and print* (ตัวแปร: set, change และ print) — Variable initialization, reassignment, stdout display.
- **bl1-l2**: *Math blocks* (บล็อกคณิตศาสตร์) — Division, modulo remainder, rounding, operator precedence.
- **bl1-l3**: *Text blocks* (บล็อกข้อความ) — String concatenation, length of string, 1-based character extraction.
- **bl1-l4**: *Compare, logic and if* (การเปรียบเทียบ ตรรกะ และ if) — Boolean operators (`and`/`or`/`not`), multi-way conditional branching.

#### Module bl2 (Next Phase): Loops, Counting & Accumulators (`hkico-bl-loops`)
*Theme: Measuring supply distances along the Waypoint Trail.*
1. **bl2-l1: Count with Loops & Index Tracking (ลูปนับจำนวนและการใช้ตัวแปรนับ)**
   - **Exam Stem**: *"What is the expected output?"* / *"ผลลัพธ์ที่ได้คืออะไร"*
   - **Story (EN/TH)**: Pong counts mile-markers from 1 to 5 along the caravan route. Each loop round prints the marker number. / ป๋องนับหลักกิโลเมตรจาก 1 ถึง 5 ตลอดเส้นทางคาราวาน แต่ละรอบของลูปจะพิมพ์เลขหลักกิโลเมตรออกมา
   - **Key Blocks**: `count with [i] from (1) to (5) by (1) do`, `print [i]`.
   - **Game Action**: Pong walks successive trail legs; each loop cycle prints one numbered milestone.
2. **bl2-l2: Accumulators & Running Totals (ตัวสะสมและผลรวมสะสม)**
   - **Exam Stem**: *"What is the expected output?"* / *"ผลลัพธ์ที่ได้คืออะไร"*
   - **Story (EN/TH)**: Water rations are tallied at each stop. An accumulator variable `total` sums values across loop iterations. / มีการรวมยอดเสบียงน้ำในแต่ละจุดแวะ ตัวแปรสะสม `total` จะบวกค่าเพิ่มขึ้นเรื่อยๆ ในแต่ละรอบ
   - **Key Blocks**: `set [total] to (0)`, `change [total] by [ration]`, loop accumulation.
   - **Game Action**: Pong's cargo basket fills with water jars; status counter increments in 2D HUD.
3. **bl2-l3: While & Until Conditional Loops (ลูปเงื่อนไข while และ until)**
   - **Exam Stem**: *"What is the expected output?"* / *"ผลลัพธ์ที่ได้คืออะไร"*
   - **Story (EN/TH)**: The caravan travels while daylight remains (`while daylight > 0`). Each step consumes light until sunset triggers camp setup. / คาราวานเดินทางตราบใดที่ยังมีแสงสว่าง (`while แสงสว่าง > 0`) แต่ละก้าวใช้แสงไปเรื่อยๆ จนกระทั่งตะวันตกดิน
   - **Key Blocks**: `repeat while <condition> do`, `repeat until <condition> do`.
   - **Game Action**: Sky gradient darkens step by step; Pong sets camp lantern on loop termination.
4. **bl2-l4: Nested Loops & Grid Patterns (ลูปซ้อนลูปและตารางตัวเลข)**
   - **Exam Stem**: *"What is the expected output?"* / *"ผลลัพธ์ที่ได้คืออะไร"*
   - **Story (EN/TH)**: Inspecting tent rows: for each row 1 to 3, inspect slots A and B. Outer loop index and inner loop index combine. / การตรวจแถวเต็นท์: สำหรับแต่ละแถว 1 ถึง 3 ให้ตรวจช่อง A และ B ตัวนับลูปนอกและลูปในจะทำงานร่วมกัน
   - **Key Blocks**: Nested `count with` blocks, formatted string concatenation output.
   - **Game Action**: Pong traces a 2D grid matrix across the campsite; checkpoint checkmarks appear.

#### Module bl3 (Next Phase): Lists & Collections (`hkico-bl-lists`)
*Theme: Managing cargo inventory at the Oasis Supply Warehouse.*
1. **bl3-l1: List Creation & 1-Based Indexing (การสร้างลิสต์และการเข้าถึงข้อมูลด้วยดัชนี)**
   - **Exam Stem**: *"What is the expected output?"* / *"ผลลัพธ์ที่ได้คืออะไร"*
   - **Story (EN/TH)**: Supplies are stored in numbered warehouse bins. In Blockly, list positions start from 1 (first item is at index 1). / เสบียงถูกเก็บในลังคลังสินค้าหมายเลข 1 ถึง N ใน Blockly ดัชนีเริ่มต้นจาก 1 (ข้อมูลแรกอยู่ที่ตำแหน่ง 1)
   - **Key Blocks**: `create list with [...]`, `in list [list] get # (index)`.
   - **Game Action**: Labeled crates appear at warehouse dock; Pong opens the requested crate.
2. **bl3-l2: List Modification: Insert, Set & Length (การแก้ไขลิสต์ แทรก แทนที่ และหาความยาว)**
   - **Exam Stem**: *"What is the expected output?"* / *"ผลลัพธ์ที่ได้คืออะไร"*
   - **Story (EN/TH)**: Loading fresh tools into the cargo manifest: `set # to value` updates an item, and `length of` counts total crates. / บันทึกเครื่องมือใหม่ลงในบัญชีเสบียง: คำสั่งแทนที่ค่าจะปรับปรุงข้อมูล และคำสั่งความยาวจะนับจำนวนลังทั้งหมด
   - **Key Blocks**: `in list [list] set # (index) as [value]`, `length of [list]`.
   - **Game Action**: Cargo manifests update dynamically; crate stacks adjust visually.
3. **bl3-l3: Traversing Lists with Loops (การวนลูปอ่านข้อมูลทุกตัวในลิสต์)**
   - **Exam Stem**: *"What is the expected output?"* / *"ผลลัพธ์ที่ได้คืออะไร"*
   - **Story (EN/TH)**: The clerk reads out every item in the cargo manifest from first to last using a `for each item` loop. / เสมียนอ่านชื่อสิ่งของทุกชิ้นในบัญชีเสบียงตั้งแต่ชิ้นแรกจนถึงชิ้นสุดท้ายด้วยลูป `for each item`
   - **Key Blocks**: `for each item [x] in list [list] do`, `print [x]`.
   - **Game Action**: Pong inspects crates sequentially along the conveyor; speech bubbles announce items.
4. **bl3-l4: Finding Extremes: Maximum & Minimum (การหาค่าสูงสุดและต่ำสุดในชุดข้อมูล)**
   - **Exam Stem**: *"What is the expected output?"* / *"ผลลัพธ์ที่ได้คืออะไร"*
   - **Story (EN/TH)**: Finding the heaviest supply pack to balance the sand boat: iterate through weights, keeping track of the largest seen so far. / การหากระเป๋าเสบียงที่หนักที่สุดเพื่อถ่วงเรือทรายให้สมดุล: วนอ่านค่าน้ำหนักทีละใบ แล้วเก็บค่าน้ำหนักที่มากที่สุดไว้
   - **Key Blocks**: `set [max_val] to (first item)`, loop compare with `if <item > max_val>`.
   - **Game Action**: Balance scale balances on the 2D stage; highest crate receives winner ribbon.

#### Module bl4 (Next Phase): Functions & Modular Logic (`hkico-bl-functions`)
*Theme: Celestial navigation calculations at the Star Observatory.*
1. **bl4-l1: Simple Procedures Without Return (ฟังก์ชันสั่งการทำงาน)**
   - **Exam Stem**: *"What is the expected output?"* / *"ผลลัพธ์ที่ได้คืออะไร"*
   - **Story (EN/TH)**: Activating the observatory lens: call procedure `light_beacon` multiple times without retyping the block sequence. / การเปิดเลนส์หอดูดาว: เรียกใช้คำสั่งย่อย `light_beacon` หลายครั้งโดยไม่ต้องต่อบล็อกเดิมซ้ำ
   - **Key Blocks**: `to [procedure_name] do [...]`, procedure call block.
   - **Game Action**: Astrolabe brass gears rotate upon procedure invocation.
2. **bl4-l2: Functions Returning Values (ฟังก์ชันที่ส่งคืนค่าผลลัพธ์)**
   - **Exam Stem**: *"What is the expected output?"* / *"ผลลัพธ์ที่ได้คืออะไร"*
   - **Story (EN/TH)**: Calculating star bearing angles: function `calc_angle(h, m)` calculates the degree offset and returns the numeric result. / การคำนวณมุมเล็งดาว: ฟังก์ชัน `calc_angle(h, m)` คิดคำนวณองศาแล้วส่งค่าตัวเลขผลลัพธ์กลับมา
   - **Key Blocks**: `to [func_name] do [...] return [value]`.
   - **Game Action**: Compass needle aligns with returned numeric angle on the 2D HUD.
3. **bl4-l3: Multi-Parameter Functions & Scope (ฟังก์ชันรับหลายพารามิเตอร์และขอบเขตตัวแปร)**
   - **Exam Stem**: *"What is the expected output?"* / *"ผลลัพธ์ที่ได้คืออะไร"*
   - **Story (EN/TH)**: Calculating journey travel time given `distance`, `speed`, and `wind_factor`. Arguments map cleanly into local parameter slots. / คำนวณเวลาเดินทางจาก `ระยะทาง`, `ความเร็ว`, และ `แรงลม` ค่าพารามิเตอร์จะถูกส่งเข้าทำงานภายในฟังก์ชันอย่างถูกต้อง
   - **Key Blocks**: Multi-input function blocks, local variable scope isolation.
   - **Game Action**: Slider controls on 2D stage input parameters; function badge displays result.
4. **bl4-l4: Recursive Function Foundations (พื้นฐานฟังก์ชันเรียกตัวเอง)**
   - **Exam Stem**: *"What is the expected output?"* / *"ผลลัพธ์ที่ได้คืออะไร"*
   - **Story (EN/TH)**: Signal countdown echo: function `countdown(n)` prints `n` and calls `countdown(n - 1)` until reaching 0. / เสียงสะท้อนสัญญาณถอยหลัง: ฟังก์ชัน `countdown(n)` พิมพ์ค่า `n` แล้วเรียกตัวเอง `countdown(n - 1)` จนกระทั่งถึง 0
   - **Key Blocks**: Recursive call with base case guard (`if n == 0 return`).
   - **Game Action**: Signal ripples outward in concentric vector circles until base case halts recursion.

#### Module bl5 (Next Phase): Algorithms, Searching & Sorting (`hkico-bl-algorithms`)
*Theme: Sand-boat race registry and ranking at the Harbor Yard.*
1. **bl5-l1: Linear Search Algorithm (ขั้นตอนวิธีค้นหาแบบตามลำดับ)**
   - **Exam Stem**: *"What is the expected output?"* / *"ผลลัพธ์ที่ได้คืออะไร"*
   - **Story (EN/TH)**: Searching the racer registry for boat ID 42: scan index 1, 2, 3... until found or reaching list end. / ค้นหารหัสเรือแข่งหมายเลข 42: ตรวจดูทีละช่องจากตำแหน่ง 1, 2, 3... จนกว่าจะพบหรือหมดรายการ
   - **Key Blocks**: Linear search loop pattern, boolean `found` flag, early break.
   - **Game Action**: Magnifying glass highlights candidate cards on the stage; green check marks hit.
2. **bl5-l2: Binary Search Principles (หลักการค้นหาแบบทวิภาคบนรายการเรียงลำดับ)**
   - **Exam Stem**: *"How many comparisons are made to find the target number?"* / *"ต้องเปรียบเทียบข้อมูลทั้งหมดกี่ครั้งจึงจะพบตัวเลขที่ต้องการ?"*
   - **Story (EN/TH)**: Fast catalog lookup: split the sorted registry in half (`mid = (low + high) / 2`). Eliminate half the search space each step. / การค้นหาอย่างรวดเร็วในสมุดทะเบียนที่เรียงลำดับแล้ว: แบ่งครึ่งช่วงค้นหา ตัดข้อมูลที่ไม่เกี่ยวข้องออกทีละครึ่ง
   - **Key Blocks**: Index bisecting logic, range update (`set low to mid + 1`).
   - **Game Action**: Dual boundary markers bracket the candidate range on the 2D stage.
3. **bl5-l3: Trace of Bubble Sort Passes (การไล่รหัสขั้นตอนวิธีจัดเรียงข้อมูลแบบฟอง)**
   - **Exam Stem**: *"What is the state of the list after the first pass of Bubble Sort?"* / *"ลำดับข้อมูลในลิสต์จะเป็นอย่างไรหลังจากการทำงานรอบแรก (first pass) ของ Bubble Sort?"*
   - **Story (EN/TH)**: Arranging sand-boats by sail height: compare adjacent pairs and swap if the left is taller than the right. / จัดเรียงลำดับเรือทรายตามความสูงใบเรือ: เปรียบเทียบคู่ติดกันแล้วสลับตำแหน่งถ้าใบเรือซ้ายสูงกว่าขวา
   - **Key Blocks**: Adjacent comparison `if list[j] > list[j+1]`, temporary swap variable.
   - **Game Action**: Boat sprites animate swap motion on stage; sorted boats lock in place with blue ribbon.
4. **bl5-l4: Algorithm Efficiency & Step Counting (การวิเคราะห์ประสิทธิภาพและการนับจำนวนขั้นตอน)**
   - **Exam Stem**: *"What is the expected output?"* / *"ผลลัพธ์ที่ได้คืออะไร"*
   - **Story (EN/TH)**: Comparing algorithm speeds: counting total comparison steps to sort a 5-item manifest versus a 10-item manifest. / เปรียบเทียบความเร็วของขั้นตอนวิธี: นับจำนวนครั้งที่ต้องเปรียบเทียบข้อมูลจริงเพื่อดูประสิทธิภาพของโปรแกรม
   - **Key Blocks**: Step counter variables inserted inside nested algorithm loops.
   - **Game Action**: Digital efficiency meter on stage displays comparison count bar chart.

---

## 4. Standardized 5-Step Lesson Pedagogical Model

Every HKICO lesson adheres strictly to the proven 15-point, 5-phase structure, satisfying the **Owner 26 Oct lesson wording rule**:
> "lesson text EN+TH plain, human, localized + every task clear (do / have / done-when / check / learn); Relief checks both in every lesson gate."

```
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 1: Predict (0 pts)      - Multiple choice A-E; non-punitive       │
│ Phase 2: Learn / Place (2 pts)- Stepper replay / tick-many sentences   │
│ Phase 3: Change (3 pts)       - Mutation prediction (what if 1 block   │
│                                 changes?)                              │
│ Phase 4: Fix (4 pts)          - Bug hunt in real block workspace       │
│ Phase 5: Challenge / Write    - Authentic exam paper problem           │
│          (6 pts)                synthesis                              │
│ Total: 15 Points per Lesson                                            │
└────────────────────────────────────────────────────────────────────────┘
```

### Bilingual Prompt Contract Template
Every single step prompt contains all five explicit components:

```typescript
prompt: {
  en: "1) {do: Read the blocks from top to bottom}.\n" +
      "2) {have: You have the program's blocks and 4 answer choices}.\n" +
      "3) {done-when: Your choice matches the exact printed output}.\n" +
      "4) {check: Pick 1, then press 'Check'}.\n" +
      "5) {learn: You'll learn: how a variable accumulator stores running sums}.",
  th: "1) {do: อ่านบล็อกจากบนลงล่าง}.\n" +
      "2) {have: บนจอมีบล็อกโปรแกรมและตัวเลือกคำตอบ 4 ข้อ}.\n" +
      "3) {done-when: ข้อที่เลือกตรงกับผลลัพธ์ที่แสดงบนจอทุกประการ}.\n" +
      "4) {check: {learner} เลือก 1 ข้อ แล้วกด 'ตรวจคำตอบ'}.\n" +
      "5) {learn: สิ่งที่จะได้เรียนรู้: ตัวแปรสะสมค่าเก็บผลรวมต่อเนื่องอย่างไร}"
}
```

---

## 5. Visual Assets & Game Mechanics Integration

### 1. Sand Seal Mount (Zelda BOTW Inspiration from Owner 10 Nov)
- **Concept**: In Scratch expedition modules (sc2–sc5), Pong rides a swift, adorable desert Sand Seal towing a lightweight travel sled across the sand dunes.
- **2D Stage Representation (`SpriteStage.tsx`)**:
  - Crisp vector sprite rendered with layered SVGs (`#e08e45` amber hide, cream belly, emerald goggles, dual fin rudders).
  - Idle bob animation on sand ripples (`sin` wave offset).
  - High-speed glide motion across the trail when step passes.
  - Celebratory tail-slap spin upon reaching the destination outpost.
- **3D Alignment**: Positioned at Pong's root in `desert3d.ts` when trail mode is active.

### 2. Seam with Claude's FlatTrail Engine
In `platform/courses/posn/src/pysteps/TrailStage.tsx`:
- GPT mounts module-specific vector landmarks inside Claude's `.trek-place` container:
  - `camp`: Weathered timber beacon lantern post with warm radial amber glow.
  - `oasis`: Twin curved palm trees, layered emerald fronds, turquoise spring with water ripples.
  - `tent`: Sturdy teal expedition supply tent with guy ropes and stacked cargo crates.
  - `tower`: Tall sandstone signal tower with brass signal reflector.
  - `gate`: Ancient carved sandstone canyon portal with arched stone keystone.
  - `nana`: Sturdy woodcraft workbench, brass toolbox, interlocking precision gears.
  - `yard`: Desert sand-boat on dual runners with mast, linen sail, and wind pennant.
- **Accessibility**: All vector SVG landmarks include `aria-hidden="true"`, with status communicated via bilingual screen reader live lines (`aria-live="polite"`).

---

## 6. Phasing, Scope & Implementation Estimates

| Phase | Scope | Modules Included | Lessons | Estimated Builder Time | Key Deliverables |
|---|---|---|---|---|---|
| **Phase 1** | Blockly Iteration & Lists | `bl2`, `bl3` | 8 lessons | ~12–14 builder hours | Lesson files, runner traces, keys, 2D depot/well landmarks |
| **Phase 2** | Scratch Looks & Events | `sc2`, `sc3` | 8 lessons | ~14–16 builder hours | Lesson files, SpriteStage sensing handlers, Sand Seal vector |
| **Phase 3** | Blockly Functions & Algorithms | `bl4`, `bl5` | 8 lessons | ~14–16 builder hours | Lesson files, runner traces, astrolabe & yard landmarks |
| **Phase 4** | Scratch Advanced & Capstones | `sc4`, `sc5`, `sc-final`, `bl-final` | 10 lessons | ~18–20 builder hours | Labyrinth & Foundry stages, capstone competition scoring |
| **Total** | Full HKICO Curriculum | 8 new modules + 2 finals | **34 lessons** | **~58–66 builder hours** | Complete exam-aligned curriculum across both tracks |

*Note: All phases are client-side course package additions. Zero Supabase schema migrations, zero RPC changes, zero external dependencies.*

---

## 7. Old | New Switches & Owner Decisions for Gate Deck

### Old | New Switches (per Owner 10 Nov Rule)
1. **Module Progression View**:
   - **Old**: Generic 4-lesson introductory modules with static meadow backdrop.
   - **New**: Thematic 5-module competition journey across the Great Sand Sea with progressive outposts.
2. **Scratch Sprite Companion**:
   - **Old**: Lonely walking sprite on blank coordinate grid.
   - **New**: Pong riding the loyal Sand Seal with desert goggles and sled gear.
3. **Question Formulation**:
   - **Old**: Informal practice questions.
   - **New**: Rigorous HKICO competition stems (*"What is the expected output?"* / *"What does the sprite say?"*).
4. **2D Stage Landmarks**:
   - **Old**: Simple square waypoint marker.
   - **New**: Handcrafted vector outpost landmarks matching 3D desert assets (Oasis, Camp, Tent, Tower, Foundry, Yard).

### Concrete Owner Decision Points
1. **Sand Seal Riding Style**:
   - **Choice A (Recommended)**: Sand Seal glides in front towing Pong on a light sand sled (classic BOTW sand-seal surfing style).
   - **Choice B**: Pong sits directly on the Sand Seal's back with a desert saddle.
2. **Final Exam Delivery Format**:
   - **Choice A (Recommended)**: Standard 15-point, 5-phase lesson format matching the rest of the course so learners feel confident.
   - **Choice B**: Timed mock exam mode with 10 sequential questions and aggregate score certificate.

---

## 8. Verification & Test Plan

1. **Unit Testing**:
   - Every lesson verified via Vitest against `PyStepsLesson` contract schema.
   - Step ID integrity, point total invariant (15 points per lesson), and prompt component completeness (do, have, done-when, check, learn).
2. **Typecheck & Build**:
   - Full TypeScript compilation (`npx tsc --noEmit`) clean across all packages.
   - Vite production build test with placeholder environment.
3. **Relief Gate Readiness**:
   - Clean git branch handoff with isolated commits.
   - Synthetic demo accounts provided for all 4 roles (`Student`, `Parent`, `Teacher`, `Admin`).
   - Playwright review deck evidence with inline screenshots across PC, tablet, and phone viewports.
