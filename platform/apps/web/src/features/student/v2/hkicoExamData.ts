import type { HkicoExamPaper } from './HkicoExamRunner';

/**
 * Authentic HKICO Past-Paper Curriculum & Question Bank
 * Strictly formatted with the 5-point contract:
 * - Do: What action to take
 * - Have: Starting parameters and constraints
 * - Done-When: Success criterion
 * - Check: Concrete assertion check
 * - Learn: Educational concept takeaway
 *
 * All questions are fully localized in Thai (TH) and English (EN).
 */

export const hkico2024FinalPaper: HkicoExamPaper = {
  id: 'hkico-2024-final',
  year: 2024,
  season: { en: 'Final Round', th: 'รอบชิงชนะเลิศ' },
  title: {
    en: 'HKICO 2024: Sand Seal Expedition',
    th: 'HKICO 2024: การสำรวจทะเลทรายของแมวน้ำทราย',
  },
  storyCompanion: {
    name: { en: 'Sully', th: 'ซัลลี่' },
    species: { en: 'Sand Seal', th: 'แมวน้ำทราย' },
    role: { en: 'Desert Navigator', th: 'ผู้นำทางทะเลทราย' },
  },
  questions: [
    {
      id: 'q1-coord-drift',
      questionNumber: 1,
      title: {
        en: 'Dune Drift Tracking',
        th: 'ตามรอยการเลื่อนของเนินทราย',
      },
      category: 'coordinates',
      task: {
        title: {
          en: 'Task 1: Track the Drift',
          th: 'ภารกิจที่ 1: ตามรอยการเคลื่อนที่',
        },
        do: {
          en: 'Calculate the Sand Seal final position after 3 drift steps across the dune ridge.',
          th: 'คำนวณตำแหน่งสุดท้ายของแมวน้ำทรายหลังเลื่อนข้ามสันเนินทรายไปข้างหน้า 3 ก้าว',
        },
        have: {
          en: 'Initial coordinates (10, 50) and per-step vector dx = 10, dy = -5.',
          th: 'พิกัดเริ่มต้น (10, 50) และเวกเตอร์ต่อก้าว dx = 10, dy = -5',
        },
        doneWhen: {
          en: 'Final coordinate variables match (40, 35) with fuel remaining >= 70.',
          th: 'ตัวแปรพิกัดสุดท้ายตรงกับ (40, 35) และพลังงานคงเหลือ >= 70',
        },
        check: {
          en: 'Assert seal_x == 40, seal_y == 35, and fuel >= 70.',
          th: 'ตรวจสอบว่า seal_x == 40, seal_y == 35 และ fuel >= 70',
        },
        learn: {
          en: 'Linear displacement accumulates as the sum of step vectors: final_pos = start_pos + steps * vector.',
          th: 'การกระจัดเชิงเส้นสะสมเป็นผลบวกของเวกเตอร์ก้าวเดิน: พิกัดสุดท้าย = พิกัดเริ่ม + จำนวนก้าว * เวกเตอร์',
        },
        hints: [
          {
            en: 'Each iteration adds 10 to seal_x and subtracts 5 from seal_y.',
            th: 'ในแต่ละรอบลูป จะเพิ่มค่า seal_x ทีละ 10 และลดค่า seal_y ทีละ 5',
          },
          {
            en: 'After 3 iterations: x = 10 + (3 * 10) = 40, y = 50 + (3 * -5) = 35.',
            th: 'หลังผ่านไป 3 รอบ: x = 10 + (3 * 10) = 40, y = 50 + (3 * -5) = 35',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'seal_x, seal_y = 10, 50' },
        { lineNum: 2, code: 'fuel = 100' },
        { lineNum: 3, code: 'for step in range(3):' },
        { lineNum: 4, code: '    seal_x += 10' },
        { lineNum: 5, code: '    seal_y -= 5' },
        { lineNum: 6, code: '    fuel -= 10' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { seal_x: 10, seal_y: 50, step: 0, fuel: 100 },
          seal: { x: 10, y: 50, heading: 90, fuel: 100 },
        },
        {
          lineNum: 2,
          variables: { seal_x: 10, seal_y: 50, step: 0, fuel: 100 },
          seal: { x: 10, y: 50, heading: 90, fuel: 100 },
        },
        {
          lineNum: 4,
          variables: { seal_x: 20, seal_y: 45, step: 1, fuel: 90 },
          seal: { x: 20, y: 45, heading: 90, fuel: 90 },
        },
        {
          lineNum: 4,
          variables: { seal_x: 30, seal_y: 40, step: 2, fuel: 80 },
          seal: { x: 30, y: 40, heading: 90, fuel: 80 },
        },
        {
          lineNum: 5,
          variables: { seal_x: 40, seal_y: 35, step: 3, fuel: 70 },
          seal: { x: 40, y: 35, heading: 90, fuel: 70 },
        },
      ],
      expectedOutcome: {
        finalVariables: { seal_x: 40, seal_y: 35, fuel: 70 },
        passCondition: vars =>
          vars.seal_x === 40 && vars.seal_y === 35 && Number(vars.fuel) >= 70,
        failMessage: {
          en: 'Coordinates did not reach ridge at (40, 35) or fuel was depleted.',
          th: 'พิกัดยังไม่ถึงสันเนินทรายที่ (40, 35) หรือพลังงานหมดก่อน',
        },
        passMessage: {
          en: 'Sully navigated the dune drift accurately with plenty of fuel!',
          th: 'ซัลลี่เลื่อนผ่านสันเนินทรายได้อย่างแม่นยำและรักษาพลังงานได้อย่างดี!',
        },
      },
      xpReward: 50,
    },
    {
      id: 'q2-oasis-arrival',
      questionNumber: 2,
      title: {
        en: 'Oasis Arrival & Resource Planning',
        th: 'มุ่งสู่โอเอซิสและการวางแผนทรัพยากร',
      },
      category: 'loops',
      task: {
        title: {
          en: 'Task 2: Glide to the Oasis',
          th: 'ภารกิจที่ 2: ร่อนสู่โอเอซิส',
        },
        do: {
          en: 'Execute a while loop to advance toward the Oasis at x = 100 while keeping fuel >= 40.',
          th: 'ใช้ลูป while เคลื่อนที่มุ่งหน้าสู่โอเอซิสที่ x = 100 โดยรักษาพลังงานไม่ให้ต่ำกว่า 40',
        },
        have: {
          en: 'Current position (40, 35), step increment dx = 20, dy = 1, and fuel cost = 10 per step.',
          th: 'ตำแหน่งปัจจุบัน (40, 35), เพิ่มระยะ dx = 20, dy = 1 และใช้พลังงานก้าวละ 10',
        },
        doneWhen: {
          en: 'Sand Seal reaches Oasis coordinate (100, 38) with fuel exactly at 40.',
          th: 'แมวน้ำทรายถึงพิกัดโอเอซิสที่ (100, 38) โดยมีพลังงานคงเหลืออยู่ที่ 40 พอดี',
        },
        check: {
          en: 'Assert seal_x == 100, seal_y == 38, and fuel == 40.',
          th: 'ตรวจสอบว่า seal_x == 100, seal_y == 38 และ fuel == 40',
        },
        learn: {
          en: 'Loop termination condition while seal_x < 100 stops precisely when reaching or exceeding the bound.',
          th: 'เงื่อนไขหยุดของลูป while seal_x < 100 จะหยุดทันทีเมื่อค่าถึงหรือเกินขอบเขตเป้าหมาย',
        },
        hints: [
          {
            en: 'From x = 40 to x = 100 requires (100 - 40) / 20 = 3 iterations.',
            th: 'จาก x = 40 ถึง x = 100 ต้องเดิน (100 - 40) / 20 = 3 รอบ',
          },
          {
            en: 'Starting fuel = 70. 3 steps consume 3 * 10 = 30 fuel. 70 - 30 = 40.',
            th: 'พลังงานเริ่มต้น = 70 เดิน 3 ก้าวใช้พลังงาน 3 * 10 = 30 จะเหลือ 70 - 30 = 40',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'while seal_x < 100:' },
        { lineNum: 2, code: '    seal_x += 20' },
        { lineNum: 3, code: '    seal_y += 1' },
        { lineNum: 4, code: '    fuel -= 10' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { seal_x: 40, seal_y: 35, fuel: 70 },
          seal: { x: 40, y: 35, heading: 90, fuel: 70 },
        },
        {
          lineNum: 2,
          variables: { seal_x: 60, seal_y: 36, fuel: 60 },
          seal: { x: 60, y: 36, heading: 90, fuel: 60 },
        },
        {
          lineNum: 2,
          variables: { seal_x: 80, seal_y: 37, fuel: 50 },
          seal: { x: 80, y: 37, heading: 90, fuel: 50 },
        },
        {
          lineNum: 4,
          variables: { seal_x: 100, seal_y: 38, fuel: 40 },
          seal: { x: 100, y: 38, heading: 90, fuel: 40 },
        },
      ],
      expectedOutcome: {
        finalVariables: { seal_x: 100, seal_y: 38, fuel: 40 },
        passCondition: vars =>
          vars.seal_x === 100 && vars.seal_y === 38 && Number(vars.fuel) >= 40,
        failMessage: {
          en: 'Sully ran out of fuel or missed the Oasis coordinates.',
          th: 'ซัลลี่พลังงานหมดหรือคลาดเคลื่อนจากพิกัดโอเอซิส',
        },
        passMessage: {
          en: 'Oasis reached safely! Sully drinks cool spring water and refuels.',
          th: 'ถึงโอเอซิสอย่างปลอดภัย! ซัลลี่ได้ดื่มน้ำแร่และพักเติมพลังงาน',
        },
      },
      xpReward: 60,
    },
    {
      id: 'q3-quicksand-evasion',
      questionNumber: 3,
      title: {
        en: 'Quicksand Hazard Navigation',
        th: 'นำทางหลบหลุมทรายดูดอันตราย',
      },
      category: 'logic',
      task: {
        title: {
          en: 'Task 3: Avoid Quicksand Trap',
          th: 'ภารกิจที่ 3: อ้อมหลบหลุมทรายดูด',
        },
        do: {
          en: 'Use a conditional branch (if / else) to detect the proximity of the quicksand hazard at (130, 65) and steer north.',
          th: 'ใช้คำสั่งเงื่อนไข (if / else) ตรวจจับระยะใกล้หลุมทรายดูดที่ (130, 65) แล้วเบี่ยงเส้นทางขึ้นทิศเหนือ',
        },
        have: {
          en: 'Departing Oasis at (100, 38). Quicksand center at (130, 65) with danger radius 20.',
          th: 'ออกจากโอเอซิสที่ (100, 38) หลุมทรายดูดอยู่ที่ (130, 65) มีรัศมีอันตราย 20 หน่วย',
        },
        doneWhen: {
          en: 'Sand Seal avoids the quicksand area and arrives at ridge waypoint (145, 30) safely.',
          th: 'แมวน้ำทรายหลบพ้นพื้นที่ทรายดูดและเข้าสู่จุดตรวจสันเนิน (145, 30) ได้อย่างปลอดภัย',
        },
        check: {
          en: 'Assert hazard_detected == True, trap_avoided == True, and seal_x == 145.',
          th: 'ตรวจสอบว่า hazard_detected == True, trap_avoided == True และ seal_x == 145',
        },
        learn: {
          en: 'Sensors in robotics and algorithmic simulations evaluate distance predicates to branch into evasive maneuvers.',
          th: 'เซ็นเซอร์ในหุ่นยนต์และการจำลองอัลกอริทึมจะประเมินเงื่อนไขระยะทางเพื่อสลับทิศทางหลบหลีกสิ่งกีดขวาง',
        },
        hints: [
          {
            en: 'When seal_x approaches 120, check if seal_y is heading toward the quicksand pit.',
            th: 'เมื่อ seal_x เข้าใกล้ 120 ให้ตรวจสอบว่า seal_y กำลังมุ่งหน้าลงไปทางหลุมทรายดูดหรือไม่',
          },
          {
            en: 'Steering north changes heading to 45° and adds dy = -8 to climb the safe upper dune.',
            th: 'การเบี่ยงขึ้นเหนือจะเปลี่ยนทิศทางเป็น 45° และปรับ dy = -8 เพื่อไต่ขึ้นเนินทรายด้านบนที่ปลอดภัย',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'trap_x, trap_y = 130, 65' },
        { lineNum: 2, code: 'hazard_detected = False; trap_avoided = False' },
        { lineNum: 3, code: 'for step in range(3):' },
        { lineNum: 4, code: '    seal_x += 15' },
        { lineNum: 5, code: '    if seal_x >= 120:' },
        { lineNum: 6, code: '        hazard_detected = True' },
        { lineNum: 7, code: '        seal_y -= 4; heading = 45' },
        { lineNum: 8, code: '    else:' },
        { lineNum: 9, code: '        seal_y += 2' },
        { lineNum: 10, code: 'trap_avoided = (seal_y < 50)' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { seal_x: 100, seal_y: 38, heading: 90, hazard_detected: false, trap_avoided: false },
          seal: { x: 100, y: 38, heading: 90, fuel: 80 },
        },
        {
          lineNum: 4,
          variables: { seal_x: 115, seal_y: 40, heading: 90, hazard_detected: false, trap_avoided: false },
          seal: { x: 115, y: 40, heading: 90, fuel: 75 },
        },
        {
          lineNum: 6,
          variables: { seal_x: 130, seal_y: 36, heading: 45, hazard_detected: true, trap_avoided: false },
          seal: { x: 130, y: 36, heading: 45, fuel: 70 },
        },
        {
          lineNum: 10,
          variables: { seal_x: 145, seal_y: 32, heading: 45, hazard_detected: true, trap_avoided: true },
          seal: { x: 145, y: 32, heading: 45, fuel: 65 },
        },
      ],
      expectedOutcome: {
        finalVariables: { seal_x: 145, seal_y: 32, hazard_detected: true, trap_avoided: true },
        passCondition: vars =>
          vars.seal_x === 145 && vars.hazard_detected === true && vars.trap_avoided === true,
        failMessage: {
          en: 'Sully slipped toward the quicksand trap. Check conditional branch.',
          th: 'ซัลลี่ไถลเข้าใกล้หลุมทรายดูด ตรวจสอบเงื่อนไขการเลี้ยวหลบ',
        },
        passMessage: {
          en: 'Evasive maneuver successful! Sully crested the upper ridge safely.',
          th: 'การหลบหลีกสำเร็จ! ซัลลี่ไต่ขึ้นสันเนินทรายด้านบนได้อย่างปลอดภัย',
        },
      },
      xpReward: 70,
    },
    {
      id: 'q4-sandboat-yard',
      questionNumber: 4,
      title: {
        en: 'Sand-Boat Yard Final Sprint',
        th: 'สปรินต์สุดท้ายสู่ลานต่อเรือทราย',
      },
      category: 'heading',
      task: {
        title: {
          en: 'Task 4: Reach Destination Yard',
          th: 'ภารกิจที่ 4: เข้าสู่ลานเรือทราย',
        },
        do: {
          en: 'Align heading to 90° (East) and sprint down the final slope into Nana’s Sand-Boat Yard at (190, 50).',
          th: 'ปรับทิศทางมุ่งตรง 90° (ทิศตะวันออก) และเร่งสปีดลงทางลาดเข้าสู่ลานต่อเรือทรายของนานะที่ (190, 50)',
        },
        have: {
          en: 'Starting from upper ridge (145, 32). Distance to Yard is dx = 45, dy = 18.',
          th: 'เริ่มจากสันเนินบน (145, 32) ระยะทางไปยังลานต่อเรือคือ dx = 45, dy = 18',
        },
        doneWhen: {
          en: 'Final coordinates arrive at (190, 50) and final heading equals 90° with remaining fuel >= 40.',
          th: 'พิกัดสุดท้ายถึง (190, 50) และทิศทางมุ่งตรง 90° โดยมีพลังงานคงเหลือ >= 40',
        },
        check: {
          en: 'Assert seal_x == 190, seal_y == 50, and heading == 90.',
          th: 'ตรวจสอบว่า seal_x == 190, seal_y == 50 และ heading == 90',
        },
        learn: {
          en: 'Multi-variable synchronization coordinates speed, orientation, and energy for precision target docking.',
          th: 'การประสานหลายตัวแปรช่วยควบคุมความเร็ว ทิศทาง และพลังงานเพื่อให้เข้าจอดเทียบท่าได้อย่างแม่นยำ',
        },
        hints: [
          {
            en: 'Rotate heading from 45° to 90° on the first sprint step.',
            th: 'หมุนทิศทางจาก 45° กลับมาเป็น 90° ในก้าวแรกของการสปรินต์',
          },
          {
            en: 'A 3-step loop with dx = 15, dy = 6 lands exactly at (145 + 45 = 190, 32 + 18 = 50).',
            th: 'ลูป 3 ก้าวด้วย dx = 15, dy = 6 จะพาซัลลี่ถึงพิกัด (145 + 45 = 190, 32 + 18 = 50) พอดี',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'heading = 90' },
        { lineNum: 2, code: 'for sprint in range(3):' },
        { lineNum: 3, code: '    seal_x += 15' },
        { lineNum: 4, code: '    seal_y += 6' },
        { lineNum: 5, code: '    fuel -= 8' },
        { lineNum: 6, code: 'arrived_at_yard = (seal_x == 190 and seal_y == 50)' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { seal_x: 145, seal_y: 32, heading: 90, fuel: 65, sprint: 0 },
          seal: { x: 145, y: 32, heading: 90, fuel: 65 },
        },
        {
          lineNum: 3,
          variables: { seal_x: 160, seal_y: 38, heading: 90, fuel: 57, sprint: 1 },
          seal: { x: 160, y: 38, heading: 90, fuel: 57 },
        },
        {
          lineNum: 3,
          variables: { seal_x: 175, seal_y: 44, heading: 90, fuel: 49, sprint: 2 },
          seal: { x: 175, y: 44, heading: 90, fuel: 49 },
        },
        {
          lineNum: 6,
          variables: { seal_x: 190, seal_y: 50, heading: 90, fuel: 41, sprint: 3, arrived_at_yard: true },
          seal: { x: 190, y: 50, heading: 90, fuel: 41 },
        },
      ],
      expectedOutcome: {
        finalVariables: { seal_x: 190, seal_y: 50, heading: 90, arrived_at_yard: true },
        passCondition: vars =>
          vars.seal_x === 190 && vars.seal_y === 50 && vars.heading === 90 && vars.arrived_at_yard === true,
        failMessage: {
          en: 'Sully did not reach Nana’s Sand-Boat Yard at (190, 50).',
          th: 'ซัลลี่ยังไปไม่ถึงลานต่อเรือทรายของนานะที่พิกัด (190, 50)',
        },
        passMessage: {
          en: 'Expedition Completed! Nana welcomes Sully to the Sand-Boat Yard with celebration fireworks!',
          th: 'ภารกิจสำรวจสำเร็จสมบูรณ์! นานะต้อนรับซัลลี่สู่ลานต่อเรือทรายด้วยพลุฉลองชัยชนะ!',
        },
      },
      xpReward: 80,
    },
  ],
};
