# Overnight build, Track 1: what is new, item by item

For the Owner's morning page. Written by Claude, 13 Nov 2026, for Relief to use.

- **Old** is the 12 Nov evening build (c0ae6acd). **New** is Relief's gate build (90c8ebc4) on http://127.0.0.1:5176.
- Password for all accounts: `LocalDemo!2026`.
  - Student: login choice "Student", username `demo.student.ready`.
  - Parent: login choice "Parent, teacher or admin", `demo.parent.a@example.test`. Nothing in Track 1 changes for parents.
  - Teacher: same choice, `demo.teacher.a@example.test`. Nothing in Track 1 changes for teachers.
  - Admin: same choice, `demo.admin.a@example.test`. Nothing in Track 1 changes for admins.
- All Track 1 changes are on student pages.
- **One gap affects several items.** In the demo data, every HKICO Python lesson is locked for `demo.student.ready`. Unlocking one needs the Owner's go. Until then, the Python lesson parts can only be seen in Relief's test harness, not on the live site. The Blockly lesson and every course page can be opened.

Short links used below:
- **Blockly lesson 1:** http://127.0.0.1:5176/learn/lesson/f1600000-0000-4000-8000-000000000101
- **Python course page:** http://127.0.0.1:5176/learn/courses?course=d1000000-0000-4000-8000-000000000005
- **Blockly course page:** http://127.0.0.1:5176/learn/courses?course=d1000000-0000-4000-8000-000000000006

---

## P1 · The lesson screen / หน้าบทเรียน

- **Open:** Blockly lesson 1, as the student. Go to step 6 of 8, which is a code step.
- **Before:** The screen had three side-by-side panels: code notes on the left, task cards in the middle and the stage on the right. The buttons sat in different panels, so it was not always clear which one to press next. On a phone, the panels became tabs.
- **Now:** The step and its work sit in one column, with "Step x of 8" (TH "ข้อ x จาก 8") on top. Pong's stage stays on the right. A bar along the bottom has Back on the left and one big main button on the right, and that button is always in the same place. On a code step it says Run first, then Check.
- **Where to look:** the bottom bar, and the single main button on the right.
- **Not finished or not checked:**
  - A Python code step on the live site (those lessons are locked).
  - The "lesson done" screen is still the old one.
  - The Blockly block group names are still in English.

## P1·B · Loading with the sand boat / เรือทรายระหว่างรอโหลด

- **Open:** Blockly lesson 1, step 6. The boat shows for a moment while the block area opens. On a fast computer it can be too quick to see.
- **Before:** The sand boat said only a general line, such as that the lesson is loading. The waiting bar was striped, and the tip under it was in small 14 px text.
- **Now:** While a code step's work area opens, the sand boat says what is opening, in that step's own words. The bar is one plain track, and the tip is 16 px, easier to read. In the HKICO exam, the buttons now show a clear ring when you move to them with the keyboard.
- **Where to look:** the sand boat and its words while a code step opens.
- **Not finished or not checked:** On a fast machine the boat may flash by too quickly to see. A slowed-down network in the browser shows it.

## P2 · Pong's expedition, the HKICO course page / เส้นทางผจญภัยของป๋อง (หน้าคอร์ส HKICO)

- **Open:** the Blockly course page or the Python course page, as the student.
- **Before:** The course page opened on the 3D desert map. To find a lesson, you tapped a place on the map and then picked from a list on another screen. There was no single "what do I do next" button.
- **Now:** It is one page. At the top is a card with Pong, where you are ("Lesson x of y" and the lesson's game name) and **one button**: "Start / Continue / Review lesson N". Under it is the route of five places: camp, supply tent, oasis, workshop and sand-boat yard. Each place shows its lessons and says in words which are done, where you are now, what is open and what is locked. The 3D map is still there, one tap away, behind "See the desert map".
- **Where to look:** the top card and its one button, then the route of places under it.
- **Not finished or not checked:**
  - On the Python page the demo student sees "your teacher opens the next lesson" and no button, because the lessons are locked.
  - No demo student has finished a lesson yet, so "done" places have not been seen on the live site. Tests cover them.
  - Each lesson's game name is only a name for now. The games themselves are later work: see the "After" plan.

## P5 · The five-part task card on every Python lesson / การ์ดงาน 5 ส่วนในทุกบทเรียน Python

- **Open:** any HKICO Python lesson, as the student. These are locked for the demo student, so they can only be seen in Relief's test harness. The Blockly lesson 1 has had this card since October and shows what it looks like.
- **Before:** Only 6 of the 29 Python lessons and exams had the task card. The rest showed one line of instructions, so a child had to guess what "done" meant.
- **Now:** Every step of all 29 HKICO Python lessons and module exams has the same short card, in Thai and English:
  - what kind of step it is;
  - the goal in one line;
  - one to three things to do;
  - how you know you are done;
  - why it matters, folded away.
  Button names in the card look like the buttons. Exam cards say "question n of m". The card never gives away the answer.
- **Where to look:** the card at the top of each step, especially its "Done when" line.
- **Not finished or not checked:** not seen on the live site with the demo student, because the lessons are locked. Relief checked the wording of every card, and over 1,100 tests check the length, both languages and that each "Done when" matches what the code really shows.

## P6 · Pong the sand seal on the lesson stage / ป๋อง แมวน้ำทราย บนเวทีบทเรียน

- **Open:** Blockly lesson 1, as the student. The card is under the stage.
- **Before:** Pong walked along a trail on the stage, but nothing said who he is or why he walks. With motion turned off, the stage was a still, plain picture.
- **Now:**
  - A card under the stage says "Pong the sand seal" and gives his errand at each place, for example "fill his water bottle" at the oasis. When you arrive, it says what came of the errand.
  - Before the first step, it says how it works: each step you finish walks him one part, and a wrong try only blows some sand while Pong waits.
  - A small meter shows the parts walked, with a count such as "Part 5 of 8" (TH "ช่วง 5 จาก 8").
  - The flat desert now has sky, sun and dunes, with sand drifting and Pong breathing. All of that motion stops when the child or the device asks for less motion.
- **Where to look:** the Pong card and its meter under the stage, which moves one part after a right answer.
- **Not finished or not checked:**
  - In the 3D view Pong is still small; the card's face makes it clear who he is.
  - On a phone, the stage still sits below the work area.

## P9 · Real exam questions and "Guess first" practice / ข้อสอบจริง และฝึก "ทายก่อนดู"

- **Open:** the Python course page and the Blockly course page, as the student. Guess first is inside a Python lesson, which is locked for the demo student.
- **Before:** Nothing showed which lessons hold real HKICO exam questions. In a Python step that plays code line by line, the child could only press "Next line" and watch.
- **Now:**
  - A lesson that holds real HKICO exam questions says how many on its row, for example "1 real exam question" (TH "ข้อสอบจริง 1 ข้อ"). An exam day holds 5, and each place shows its total.
  - In a Python line-by-line step, a "Guess first" switch (off at first) asks the child to guess what a box will hold before the next line runs. It is practice only: no score. A wrong guess just shows the real value.
- **Where to look:** the "real exam question" tag on each lesson row.
- **Not finished or not checked:**
  - Guess first has not been seen on the live site, because the Python lessons are locked. That is the main gap.
  - The Blockly and Scratch players do not have Guess first.
  - No new questions were added; the counts come only from real papers already in the lessons.

## P10 · Flags and badges on the route / ธงและเหรียญรางวัลบนเส้นทาง

- **Open:** the Blockly course page or the Python course page, as the student. The badges sit beside the route on a wide screen and under it on a small one.
- **Before:** The course page had no badges, and finishing a place left no mark.
- **Now:**
  - A row of badges reads "x of y badges": first step, one for each place, first exam and every exam. Each badge says "Earned" or "Not yet", and how to earn it.
  - When a place is finished, a flag goes up on it, and the line along the route fills in up to where you are.
- **Where to look:** the badge shelf, and the route line between places.
- **Not finished or not checked:**
  - The demo student has finished nothing, so an earned badge and a raised flag have not been seen on the live site. Tests cover them.
  - Badges are worked out from lesson progress; nothing new is saved.
