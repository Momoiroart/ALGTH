import { advancedLessons } from './advanced-lessons.ts';
import type { Copy, Lesson, SceneState } from './types';
export const c = (en: string, th: string): Copy => ({ en, th });
const scene = (a = .68, b = 0, solid = true, gate = false): SceneState => ({
  Platform: { Transparency: a, CanCollide: solid, Color: '#a4848d' },
  Platform2: { Transparency: b, CanCollide: b === 0, Color: '#a4848d' },
  Gate: { Transparency: gate ? 0 : 1, CanCollide: gate, Color: '#5e2036' },
});
export const lessons: Lesson[] = [
  {
    id: 'find-the-platform', title: c('Find the missing platform', 'ค้นหาแพลตฟอร์มที่หายไป'), short: c('Find an object', 'ค้นหาวัตถุ'),
    stage: c('Fix a bug', 'แก้บั๊ก'), time: 5,
    description: c('Our bridge is almost invisible. The script in the editor should reveal it, but one object name in it is wrong. Look in Explorer, fix the name, then press \'Run code\'. You\'re done when the Mission check shows ✓ and you can see the platform. You\'ll learn: every name in an object path must match exactly.', 'สะพานของเราเกือบมองไม่เห็น สคริปต์ในช่องเขียนโค้ดควรทำให้สะพานกลับมาให้เห็น แต่มีชื่อวัตถุผิดอยู่หนึ่งชื่อ ดูชื่อในแผง สำรวจวัตถุ (Explorer) แก้ให้ถูก แล้วกด \'รันโค้ด\' เสร็จเมื่อข้อในภารกิจขึ้นเครื่องหมาย ✓ และมองเห็นแพลตฟอร์มแล้ว สิ่งที่จะได้เรียนรู้: ทุกชื่อในเส้นทางของวัตถุต้องตรงกันทุกตัวอักษร'),
    concept: c('An object path is like an address. workspace.Bridge.Platform means: open Workspace, open Bridge, then find Platform. Capital and small letters must match.', 'เส้นทางของวัตถุเหมือนที่อยู่ workspace.Bridge.Platform หมายถึงเปิด Workspace เปิด Bridge แล้วหา Platform ตัวพิมพ์ใหญ่และเล็กต้องตรงกัน'),
    docs: [
      c('Everything in your game lives inside Workspace, like folders inside folders on a computer. workspace.Bridge.Platform is a path: start at Workspace, open the Bridge folder, then find the object named Platform.', 'ทุกอย่างในเกมอยู่ใน Workspace เหมือนโฟลเดอร์ซ้อนในโฟลเดอร์บนคอมพิวเตอร์ workspace.Bridge.Platform คือเส้นทาง เริ่มที่ Workspace เปิดโฟลเดอร์ Bridge แล้วหาวัตถุชื่อ Platform'),
      c('Spelling must match exactly, letter for letter. The computer does not guess. "Platfrom" is not the same as "Platform", so the game cannot find it and your script stops with an error.', 'การสะกดต้องตรงกันทุกตัวอักษร คอมพิวเตอร์ไม่เดาให้ "Platfrom" ไม่เหมือนกับ "Platform" เกมจึงหาไม่เจอ และสคริปต์จะหยุดพร้อมข้อผิดพลาด'),
    ],
    recap: {
      did: c('You read an object path and fixed a spelling mistake so the script could find the platform.', 'ได้อ่านเส้นทางของวัตถุ และแก้คำที่สะกดผิด เพื่อให้สคริปต์หาแพลตฟอร์มเจอ'),
      changed: c('The name Platfrom became Platform, and the platform’s Transparency became 0 (fully visible).', 'ชื่อ Platfrom กลายเป็น Platform และค่า Transparency ของแพลตฟอร์มเป็น 0 (มองเห็นเต็มที่)'),
      bigIdea: c('A path is an address. Every name in it must be spelled exactly right, or the game cannot find the object.', 'เส้นทางคือที่อยู่ ทุกชื่อในนั้นต้องสะกดให้ถูกเป๊ะ ไม่งั้นเกมจะหาวัตถุไม่เจอ'),
      tryAtHome: c('In Roblox Studio, make a Part, rename it, and reach it with workspace.<name>. Misspell it on purpose and watch it fail — then fix it.', 'ใน Roblox Studio สร้าง Part เปลี่ยนชื่อ แล้วเรียก Part นั้นด้วย workspace.<ชื่อ> ลองสะกดผิดดูว่าพังยังไง แล้วค่อยแก้'),
    },
    starter: '-- Find the platform inside Bridge\nlocal platform = workspace.Bridge.Platfrom\n\n-- 0 = visible, 1 = invisible\nplatform.Transparency = 0',
    solution: 'local platform = workspace.Bridge.Platform\nplatform.Transparency = 0',
    hints: [c('Expand Bridge in Explorer. Compare the object name with line 2.', 'เปิด Bridge ในแผง สำรวจวัตถุ แล้วเทียบชื่อวัตถุกับบรรทัดที่ 2'), c('The name is Platform, not Platfrom. Fix the spelling after Bridge.', 'ชื่อที่ถูกคือ Platform ไม่ใช่ Platfrom แก้ตัวสะกดหลัง Bridge')],
    initial: scene(),
    checks: [{ label: c('Make Platform fully visible', 'ทำให้ Platform มองเห็นเต็มที่'), test: r => r.scene.Platform.Transparency === 0 }],
    adapt: {
      goal: c('Now change it: make the same Platform INVISIBLE instead (Transparency = 1). Press \'Run code\'. You\'re done when this card shows ✓ Done. You\'ll learn: one number decides if a part shows or hides.', 'ลองเปลี่ยนดู: ทำให้ Platform ตัวเดิม “มองไม่เห็น” แทน (Transparency = 1) กด \'รันโค้ด\' เสร็จเมื่อการ์ดนี้ขึ้น ✓ เสร็จแล้ว สิ่งที่จะได้เรียนรู้: ตัวเลขตัวเดียวกำหนดว่าชิ้นส่วนจะเห็นหรือหายไป'),
      hint: c('Keep the path the same. Change the number you assign from 0 to 1.', 'ใช้เส้นทางเดิม เปลี่ยนแค่ตัวเลขที่กำหนดจาก 0 เป็น 1'),
      success: c('You flipped the value! Same object, different result.', '{learner}สลับค่าได้แล้ว! วัตถุเดิมแต่ผลต่างออกไป'),
      check: r => r.scene.Platform.Transparency === 1,
    },
    source: 'Algorithmics M1L5 · object paths and properties',
  },
  {
    id: 'use-a-variable', title: c('Give your variable a job', 'ให้ตัวแปรทำงาน'), short: c('Use a variable', 'ใช้ตัวแปร'), stage: c('Complete the code', 'เติมโค้ด'), time: 6,
    description: c('We want a slightly see-through platform. The variable fade holds 0.25, but the platform has not changed. Under the line that starts with --, use fade to set the platform\'s Transparency, then press \'Run code\'. You\'re done when both Mission checks show ✓. You\'ll learn: a variable changes nothing until you give its value to a property.', 'เราอยากให้แพลตฟอร์มโปร่งใสนิดหน่อย ตัวแปร fade มีค่า 0.25 แต่แพลตฟอร์มยังไม่เปลี่ยน ใต้บรรทัดที่ขึ้นต้นด้วย -- ลองใช้ fade ไปตั้งค่า Transparency ของแพลตฟอร์ม แล้วกด \'รันโค้ด\' เสร็จเมื่อภารกิจทั้ง 2 ข้อขึ้นเครื่องหมาย ✓ สิ่งที่จะได้เรียนรู้: ตัวแปรไม่เปลี่ยนอะไรเลย จนกว่าจะเอาค่าไปใส่ให้พร็อพเพอร์ตี (ค่าที่บอกลักษณะของวัตถุ)'),
    concept: c('A variable just keeps a copy of a number. It is not tied to the platform. Changing fade does nothing to the platform until you give that number to the platform’s Transparency.', 'ตัวแปรแค่จำตัวเลขไว้ ไม่ได้ผูกอยู่กับแพลตฟอร์ม เปลี่ยนค่า fade อย่างเดียว แพลตฟอร์มก็ยังเหมือนเดิม ต้องเอาค่านั้นไปใส่ให้ Transparency ของแพลตฟอร์มด้วย'),
    docs: [
      c('A variable is a labelled box that holds one value. local fade = 0.25 puts the number 0.25 into a box named fade, so you can use the name fade later instead of typing the number again.', 'ตัวแปรคือกล่องมีป้ายชื่อที่เก็บค่าหนึ่งค่า local fade = 0.25 คือใส่เลข 0.25 ลงกล่องชื่อ fade เพื่อให้เรียกใช้ชื่อ fade ได้ทีหลัง โดยไม่ต้องพิมพ์ตัวเลขซ้ำ'),
      c('Putting a number in a box does not change the platform. A variable only remembers a value. To change the world you must give that value to a property, like this: platform.Transparency = fade.', 'การใส่เลขลงกล่องไม่ได้เปลี่ยนแพลตฟอร์ม ตัวแปรแค่จำค่าไว้ ถ้าจะเปลี่ยนโลกจริง ต้องเอาค่านั้นไปใส่ให้พร็อพเพอร์ตี (property: ค่าที่บอกลักษณะของวัตถุ ดูได้ในแผง คุณสมบัติ) เช่น platform.Transparency = fade'),
    ],
    recap: {
      did: c('You used a variable to set a property.', 'ได้ใช้ตัวแปรเพื่อกำหนดค่าให้พร็อพเพอร์ตี'),
      changed: c('Platform.Transparency became 0.25 — the value came from the variable fade.', 'Platform.Transparency กลายเป็น 0.25 โดยค่ามาจากตัวแปร fade'),
      bigIdea: c('A variable only holds a value. Nothing in the world changes until you assign that value to an object’s property.', 'ตัวแปรแค่เก็บค่าไว้ ไม่มีอะไรในโลกเปลี่ยน จนกว่าจะนำค่านั้นไปกำหนดให้พร็อพเพอร์ตีของวัตถุ'),
      tryAtHome: c('Make a variable with a different number (like 0.5) and use it to set Transparency. Guess what you’ll see before you press Run.', 'สร้างตัวแปรที่มีเลขอื่น (เช่น 0.5) แล้วใช้ตัวแปรนั้นตั้งค่า Transparency ลองเดาผลก่อนกดรัน'),
    },
    starter: 'local platform = workspace.Bridge.Platform\nlocal fade = platform.Transparency\n\nfade = 0.25\n-- Use fade to change the platform below\n',
    solution: 'local platform = workspace.Bridge.Platform\nlocal fade = 0.25\nplatform.Transparency = fade',
    hints: [c('Assign a value with object.Property = value.', 'กำหนดค่าด้วย object.Property = value'), c('Add: platform.Transparency = fade', 'เพิ่มบรรทัด: platform.Transparency = fade')],
    initial: scene(),
    checks: [
      { label: c('Set Platform transparency to 0.25', 'ตั้ง Transparency ของ Platform เป็น 0.25'), test: r => r.scene.Platform.Transparency === .25 },
      { label: c('Assign a local variable to a property', 'นำตัวแปร local ไปกำหนดให้พร็อพเพอร์ตี'), test: r => r.concepts.variable },
    ],
    adapt: {
      goal: c('Adapt your code: change the variable so the platform is half see-through (Transparency = 0.5). Press \'Run code\'. You\'re done when this card shows ✓ Done. You\'ll learn: a variable lets you change a value in one place.', 'ปรับโค้ด: เปลี่ยนค่าตัวแปรให้แพลตฟอร์มโปร่งใสครึ่งหนึ่ง (Transparency = 0.5) กด \'รันโค้ด\' เสร็จเมื่อการ์ดนี้ขึ้น ✓ เสร็จแล้ว สิ่งที่จะได้เรียนรู้: ตัวแปรช่วยให้แก้ค่าได้ในจุดเดียว'),
      hint: c('Only the value in your variable needs to change — set it to 0.5, then keep assigning it to the property.', 'เปลี่ยนแค่ค่าของตัวแปรเป็น 0.5 แล้วนำไปกำหนดให้พร็อพเพอร์ตีเหมือนเดิม'),
      success: c('One variable, one change — the whole result updates. That is why variables are handy.', 'เปลี่ยนตัวแปรจุดเดียว ผลลัพธ์เปลี่ยนตาม นี่คือข้อดีของตัวแปร'),
      check: r => r.scene.Platform.Transparency === 0.5 && r.concepts.variable,
    },
    source: 'MyCustomCode/AIScript.lua · variable vs. property',
  },
  {
    id: 'make-it-solid', title: c('A bridge you can stand on', 'สะพานที่ยืนได้จริง'), short: c('Change properties', 'เปลี่ยนพร็อพเพอร์ตี'), stage: c('Change the behavior', 'เปลี่ยนพฤติกรรม'), time: 6,
    description: c('A visible bridge is not always a solid bridge. The starter code already makes Platform fully visible. Under the line that starts with --, turn on collisions so a player can stand on it, then press \'Run code\'. You\'re done when both Mission checks show ✓. You\'ll learn: seeing a part and standing on it are two different properties.', 'สะพานที่มองเห็นอาจเดินทะลุได้ โค้ดเริ่มต้นทำให้ Platform มองเห็นเต็มที่แล้ว ใต้บรรทัดที่ขึ้นต้นด้วย -- ให้เปิดการชน ผู้เล่นจะได้ยืนบนสะพานได้ แล้วกด \'รันโค้ด\' เสร็จเมื่อภารกิจทั้ง 2 ข้อขึ้นเครื่องหมาย ✓ สิ่งที่จะได้เรียนรู้: การมองเห็นกับการเดินทะลุใช้พร็อพเพอร์ตี (ค่าที่บอกลักษณะของวัตถุ) คนละตัว'),
    concept: c('Transparency controls what you see. CanCollide controls whether things can pass through. true and false are booleans: yes/no values. Do not put quotation marks around them.', 'Transparency คุมเรื่องการมองเห็น ส่วน CanCollide คุมว่าเดินทะลุได้ไหม true กับ false เป็นค่าบูลีน (boolean: ค่าใช่/ไม่ใช่) ไม่ต้องใส่เครื่องหมายคำพูด'),
    docs: [
      c('Every part has two separate ideas: how it LOOKS and how it BEHAVES. Transparency is about looking — 0 means you can see the part, 1 means it is invisible.', 'ทุกชิ้นส่วนมีสองเรื่องแยกกัน คือ "หน้าตา" กับ "พฤติกรรม" Transparency คือเรื่องการมองเห็น — 0 คือเห็นชิ้นส่วนนั้น 1 คือมองไม่เห็น'),
      c('CanCollide is about touching. When CanCollide is true, the part is SOLID: a player stands on it and cannot walk through. When CanCollide is false, the part is a GHOST: you fall or walk straight through it, even though you can still see it.', 'CanCollide คือเรื่องการชน/การแตะ เมื่อ CanCollide เป็น true ชิ้นส่วนจะ "ตัน" ผู้เล่นยืนบนได้และเดินทะลุไม่ได้ เมื่อ CanCollide เป็น false ชิ้นส่วนจะเป็น "ผี" คือเดินหรือตกทะลุไปเลย ถึงจะยังมองเห็นอยู่ก็ตาม'),
      c('That is why a bridge can look finished but still drop you: it is visible (Transparency 0) but not solid (CanCollide false). A safe bridge needs BOTH. true and false are booleans — yes/no values, written with no quotation marks.', 'เพราะแบบนี้ สะพานอาจดูเสร็จแล้วแต่ยังทำให้ตกได้ คือมองเห็น (Transparency 0) แต่ไม่ตัน (CanCollide false) สะพานที่ปลอดภัยต้องมีทั้งสองอย่าง ค่า true และ false เป็นบูลีน คือค่าใช่/ไม่ใช่ เขียนโดยไม่ต้องมีเครื่องหมายคำพูด'),
    ],
    recap: {
      did: c('You made the platform both visible and solid.', 'ได้ทำให้แพลตฟอร์มทั้งมองเห็นได้และยืนได้จริง'),
      changed: c('Platform.Transparency = 0 (you can see it) and Platform.CanCollide = true (you can stand on it).', 'Platform.Transparency = 0 (มองเห็น) และ Platform.CanCollide = true (ยืนได้)'),
      bigIdea: c('Looking and touching are different. Transparency is about seeing; CanCollide is about whether things pass through. A safe platform needs both.', 'การมองเห็นกับการแตะเป็นคนละเรื่อง Transparency เกี่ยวกับการเห็น ส่วน CanCollide เกี่ยวกับการเดินทะลุ แพลตฟอร์มที่ปลอดภัยต้องมีทั้งสองอย่าง'),
      tryAtHome: c('In Studio, set a Part’s CanCollide to false and walk into it — you pass right through, even though you can still see it.', 'ใน Studio ตั้งค่า CanCollide ของ Part เป็น false แล้วลองเดินชนดู จะทะลุผ่านไปเลย ทั้งที่ยังมองเห็น Part นั้นอยู่'),
    },
    starter: 'local platform = workspace.Bridge.Platform\n\nplatform.Transparency = 0\n-- Make the platform solid here\n',
    solution: 'local bridge = workspace.Bridge.Platform\nbridge.Transparency = 0\nbridge.CanCollide = true',
    hints: [c('Click Platform in Explorer. Which property in Properties says false right now?', 'กดเลือก Platform ในแผง สำรวจวัตถุ (Explorer) แล้วดูในแผง คุณสมบัติ ว่าช่องไหนเป็น false อยู่'), c('Add platform.CanCollide = true. Keep Transparency at 0.', 'เพิ่ม platform.CanCollide = true และคง Transparency ไว้ที่ 0')],
    initial: scene(.68, 0, false),
    checks: [
      { label: c('Make Platform fully visible', 'ทำให้ Platform มองเห็นเต็มที่'), test: r => r.scene.Platform.Transparency === 0 },
      { label: c('Make Platform solid', 'ทำให้ Platform ยืนได้'), test: r => r.scene.Platform.CanCollide },
    ],
    adapt: {
      goal: c('Adapt it: keep Platform visible, but make it a GHOST — turn collisions OFF (CanCollide = false). Press \'Run code\'. You\'re done when this card shows ✓ Done. You\'ll learn: a part you can see can still let players walk through.', 'ปรับดู: ให้ Platform ยังมองเห็น แต่กลายเป็น “ผี” — ปิดการชน (CanCollide = false) กด \'รันโค้ด\' เสร็จเมื่อการ์ดนี้ขึ้น ✓ เสร็จแล้ว สิ่งที่จะได้เรียนรู้: ชิ้นส่วนที่มองเห็นอาจยังเดินทะลุได้'),
      hint: c('Leave Transparency at 0. Change CanCollide from true to false.', 'คง Transparency ไว้ที่ 0 เปลี่ยน CanCollide จาก true เป็น false'),
      success: c('Nice — you can see it but walk through it. Looking and touching really are separate!', 'เยี่ยม มองเห็นแต่เดินทะลุได้ การมองเห็นกับการแตะแยกกันจริง ๆ'),
      check: r => r.scene.Platform.Transparency === 0 && !r.scene.Platform.CanCollide,
    },
    source: 'Algorithmics M1L9 · visibility and collision',
  },
  {
    id: 'call-a-function', title: c('One function. Two platforms.', 'หนึ่งฟังก์ชัน สองแพลตฟอร์ม'), short: c('Call a function', 'เรียกใช้ฟังก์ชัน'), stage: c('Reuse your code', 'ใช้โค้ดซ้ำ'), time: 8,
    description: c('Both bridge pieces need repairing. The repair function fixes any part you give it. Your code already calls it for Platform. Under the line that starts with --, call it again for Platform2, then press \'Run code\'. You\'re done when all three Mission checks show ✓. You\'ll learn: one function can fix many parts.', 'สะพานทั้งสองชิ้นต้องซ่อม ฟังก์ชัน (ชุดคำสั่งที่ตั้งชื่อไว้ใช้ซ้ำ) repair ซ่อมชิ้นไหนก็ได้ที่เราส่งให้ ตอนนี้โค้ดเรียก repair กับ Platform แล้ว ใต้บรรทัดที่ขึ้นต้นด้วย -- ลองเรียกอีกครั้งกับ Platform2 แล้วกด \'รันโค้ด\' เสร็จเมื่อภารกิจทั้ง 3 ข้อขึ้นเครื่องหมาย ✓ สิ่งที่จะได้เรียนรู้: ฟังก์ชันเดียวซ่อมได้หลายชิ้น'),
    concept: c('A parameter is a name for whatever you hand to a function. Here, part means a different platform each time you call repair.', 'พารามิเตอร์คือชื่อที่ใช้เรียกของที่เราส่งให้ฟังก์ชัน ในบทนี้ part จะหมายถึงแพลตฟอร์มคนละอันในแต่ละครั้งที่เรียก repair'),
    docs: [
      c('A function is a set of steps you save once and reuse. local function repair(part) ... end teaches the game how to repair "some part", without saying which one yet.', 'ฟังก์ชันคือชุดขั้นตอนที่บันทึกไว้ครั้งเดียวแล้วใช้ซ้ำได้ local function repair(part) ... end คือสอนให้เกมรู้วิธีซ่อม "ชิ้นส่วนหนึ่ง" โดยยังไม่บอกว่าชิ้นไหน'),
      c('The word in the brackets, part, is a parameter — an empty slot. When you call repair(workspace.Bridge.Platform), the real platform slides into that slot, so part means Platform this time. Call it again with Platform2 and part means Platform2. One recipe, many parts.', 'คำในวงเล็บ part คือพารามิเตอร์ เหมือนช่องว่าง เมื่อเรียก repair(workspace.Bridge.Platform) แพลตฟอร์มจริงจะเข้าไปอยู่ในช่องนั้น part จึงหมายถึง Platform ในครั้งนี้ พอเรียกอีกครั้งด้วย Platform2 part ก็หมายถึง Platform2 สูตรเดียว ใช้ได้หลายชิ้น'),
    ],
    recap: {
      did: c('You called the same function a second time with a different part.', 'ได้เรียกฟังก์ชันเดิมอีกครั้ง โดยส่งชิ้นส่วนอื่นเข้าไป'),
      changed: c('Both Platform and Platform2 became visible and solid — using one function, not two.', 'ทั้ง Platform และ Platform2 มองเห็นได้และยืนได้ โดยใช้ฟังก์ชันเดียว ไม่ใช่สองอัน'),
      bigIdea: c('Write the steps once, reuse them many times. A parameter lets the same function work on different objects.', 'เขียนขั้นตอนครั้งเดียว ใช้ซ้ำได้หลายครั้ง พารามิเตอร์ทำให้ฟังก์ชันเดิมทำงานกับวัตถุต่างชิ้นได้'),
      tryAtHome: c('In Studio, add a third part and repair all three by calling your function three times. Notice you never rewrote the steps.', 'ใน Studio เพิ่มชิ้นส่วนที่สาม แล้วซ่อมทั้งสามชิ้นด้วยการเรียกฟังก์ชันสามครั้ง สังเกตว่าไม่ต้องเขียนขั้นตอนใหม่เลย'),
    },
    starter: 'local function repair(part)\n    part.Transparency = 0\n    part.CanCollide = true\nend\n\nrepair(workspace.Bridge.Platform)\n-- Repair Platform2 with another call\n',
    solution: 'local function fix(part)\n part.Transparency = 0\n part.CanCollide = true\nend\nfix(workspace.Bridge.Platform)\nfix(workspace.Bridge.Platform2)',
    hints: [c('You can use the same function with a different object.', 'ใช้ฟังก์ชันเดิมได้ โดยส่งวัตถุชิ้นอื่นเข้าไป'), c('Add repair(workspace.Bridge.Platform2). You do not need a second function.', 'เพิ่ม repair(workspace.Bridge.Platform2) ไม่ต้องสร้างฟังก์ชันใหม่')],
    initial: scene(.68, .68, false),
    checks: [
      { label: c('Repair Platform', 'ซ่อม Platform'), test: r => r.scene.Platform.Transparency === 0 && r.scene.Platform.CanCollide },
      { label: c('Repair Platform2', 'ซ่อม Platform2'), test: r => r.scene.Platform2.Transparency === 0 && r.scene.Platform2.CanCollide },
      { label: c('Use a function', 'ใช้ฟังก์ชัน'), test: r => r.concepts.function },
    ],
    adapt: {
      goal: c('Reuse your repair function on the Gate too, so the Gate becomes visible and solid. Press \'Run code\'. You\'re done when this card shows ✓ Done. You\'ll learn: one function works on any part you pass in.', 'ใช้ฟังก์ชัน repair ตัวเดิมกับ Gate ด้วย ให้ Gate มองเห็นและตัน กด \'รันโค้ด\' เสร็จเมื่อการ์ดนี้ขึ้น ✓ เสร็จแล้ว สิ่งที่จะได้เรียนรู้: ฟังก์ชันเดียวใช้ได้กับทุกชิ้นที่ส่งเข้าไป'),
      hint: c('You do not need new steps — just call repair(workspace.Gate) as well.', 'ไม่ต้องเขียนขั้นตอนใหม่ แค่เรียก repair(workspace.Gate) เพิ่ม'),
      success: c('One function, three parts! That is the power of reusing code.', 'ฟังก์ชันเดียว ใช้ได้สามชิ้น! นี่คือพลังของการใช้โค้ดซ้ำ'),
      check: r => r.scene.Platform.CanCollide && r.scene.Platform2.CanCollide && r.scene.Gate.CanCollide && r.scene.Gate.Transparency === 0 && r.concepts.function,
    },
    source: 'Algorithmics M1L5 · functions expanded into explicit practice',
  },
  {
    id: 'build-the-route', title: c('Build your own way across', 'สร้างทางข้ามด้วยตัวเอง'), short: c('Build it yourself', 'เขียนด้วยตัวเอง'), stage: c('Your challenge', 'โจทย์ท้าทาย'), time: 10,
    description: c('Your turn! Repair both bridge platforms, then make Gate invisible and pass-through. Start from a blank script and use what you have learned. There is more than one solution. Press \'Run code\'. You\'re done when all three Mission checks show ✓. You\'ll learn: to break a big job into small steps you already know.', 'ถึงตา{learner}แล้ว! ซ่อมสะพานทั้งสองชิ้น แล้วทำให้ Gate มองไม่เห็นและเดินทะลุได้ เริ่มจากสคริปต์ว่าง ใช้สิ่งที่เรียนมา โจทย์นี้มีวิธีแก้ได้มากกว่าหนึ่งแบบ กด \'รันโค้ด\' เสร็จเมื่อภารกิจทั้ง 3 ข้อขึ้นเครื่องหมาย ✓ สิ่งที่จะได้เรียนรู้: แบ่งงานใหญ่เป็นขั้นเล็ก ๆ ที่เคยทำมาแล้ว'),
    concept: c('Break a big problem into small actions: find the objects, repair the bridge, open the gate. Use variables or functions to keep your code clear.', 'แบ่งปัญหาใหญ่เป็นขั้นเล็ก ๆ: ค้นหาวัตถุ ซ่อมสะพาน เปิดประตู ใช้ตัวแปรหรือฟังก์ชันเพื่อให้โค้ดอ่านง่าย'),
    docs: [
      c('Big tasks are just small tasks in a row. Here the plan is: repair both platforms, then open the gate. Do one step at a time and run often to check.', 'งานใหญ่ก็แค่งานเล็ก ๆ ต่อกันเป็นแถว แผนตรงนี้คือ ซ่อมแพลตฟอร์มทั้งสอง แล้วเปิดประตู ทำทีละขั้น แล้วรันบ่อย ๆ เพื่อตรวจ'),
      c('Opening the gate is the opposite of repairing a platform: make it invisible (Transparency = 1) and let players pass through (CanCollide = false). You can reuse your repair function for the platforms and write two lines for the gate. There is more than one correct program.', 'การเปิดประตูตรงข้ามกับการซ่อมแพลตฟอร์ม คือทำให้มองไม่เห็น (Transparency = 1) และเดินทะลุได้ (CanCollide = false) ใช้ฟังก์ชัน repair ซ้ำกับแพลตฟอร์มได้ แล้วเขียนสองบรรทัดให้ประตู โจทย์นี้มีวิธีแก้ถูกได้หลายแบบ'),
    ],
    recap: {
      did: c('You planned and wrote a whole solution from a blank script.', 'ได้วางแผนและเขียนคำตอบทั้งหมดเองจากสคริปต์ว่าง'),
      changed: c('Both platforms were repaired (visible + solid) and the Gate was opened (invisible + pass-through).', 'ซ่อมแพลตฟอร์มทั้งสอง (มองเห็น + ยืนได้) และเปิดประตู (มองไม่เห็น + เดินทะลุได้)'),
      bigIdea: c('Break a big problem into small steps, then solve them one by one — and reuse what you already made.', 'แบ่งปัญหาใหญ่เป็นขั้นเล็ก ๆ แล้วแก้ทีละขั้น และใช้สิ่งที่เคยทำไว้ซ้ำได้'),
      tryAtHome: c('Design your own tiny obstacle in Studio — a wall that vanishes, a floor that turns solid — and script it using a variable and a function.', 'ออกแบบด่านเล็ก ๆ ของตัวเองใน Studio เช่น กำแพงที่หายไป หรือพื้นที่กลายเป็นตัน แล้วเขียนสคริปต์โดยใช้ตัวแปรและฟังก์ชัน'),
    },
    starter: '-- Build a safe route to the flag.\n',
    solution: 'local function repair(part)\n part.Transparency = 0\n part.CanCollide = true\nend\nrepair(workspace.Bridge.Platform)\nrepair(workspace.Bridge.Platform2)\nlocal gate = workspace.Gate\ngate.Transparency = 1\ngate.CanCollide = false',
    hints: [c('The bridge pieces are inside workspace.Bridge. Gate is directly inside workspace.', 'ชิ้นสะพานอยู่ใน workspace.Bridge ส่วน Gate อยู่ใน workspace โดยตรง'), c('Bridge: Transparency = 0, CanCollide = true. Gate: Transparency = 1, CanCollide = false.', 'สะพาน: Transparency = 0, CanCollide = true ประตู: Transparency = 1, CanCollide = false')],
    initial: scene(.68, .68, false, true),
    checks: [
      { label: c('Repair both bridge platforms', 'ซ่อมสะพานทั้งสองชิ้น'), test: r => ['Platform', 'Platform2'].every(id => { const p = r.scene[id as 'Platform']; return p.Transparency === 0 && p.CanCollide; }) },
      { label: c('Make Gate invisible', 'ทำให้ Gate มองไม่เห็น'), test: r => r.scene.Gate.Transparency === 1 },
      { label: c('Make Gate pass-through', 'ทำให้เดินทะลุ Gate ได้'), test: r => !r.scene.Gate.CanCollide },
    ],
    adapt: {
      goal: c('Now build the opposite world: make both platforms ghosts (visible but not solid) and CLOSE the gate (visible and solid). Press \'Run code\'. You\'re done when this card shows ✓ Done. You\'ll learn: to plan a whole level from its goal.', 'คราวนี้สร้างโลกตรงข้าม: ทำให้พื้นทั้งสองเป็นผี (มองเห็นแต่ไม่ตัน) และปิดประตู (มองเห็นและตัน) กด \'รันโค้ด\' เสร็จเมื่อการ์ดนี้ขึ้น ✓ เสร็จแล้ว สิ่งที่จะได้เรียนรู้: วางแผนทั้งด่านจากเป้าหมาย'),
      hint: c('Platforms: Transparency = 0, CanCollide = false. Gate: Transparency = 0, CanCollide = true.', 'พื้น: Transparency = 0, CanCollide = false ประตู: Transparency = 0, CanCollide = true'),
      success: c('You redesigned the whole route from scratch. That is real problem-solving!', '{learner}ออกแบบเส้นทางใหม่ทั้งหมดได้ด้วยตัวเอง! นี่คือการแก้ปัญหาจริง ๆ'),
      check: r => ['Platform', 'Platform2'].every(id => { const p = r.scene[id as 'Platform']; return p.Transparency === 0 && !p.CanCollide; }) && r.scene.Gate.Transparency === 0 && r.scene.Gate.CanCollide,
    },
    source: 'Original capstone · adapted from M1L8 practice and custom scripts',
  },
];

lessons.push(...advancedLessons);
