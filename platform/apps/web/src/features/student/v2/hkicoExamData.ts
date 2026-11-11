import type { HkicoExamPaper } from './HkicoExamRunner';

/**
 * Authored Sand Seal trace practice. NOT a verified HKICO past paper.
 * Provenance: docs/proposals/sand-seal-practice-provenance.md.
 * These reference traces are demonstrations, not evidence of learner mastery.
 * Strictly formatted with the 5-point contract:
 * - Do: What action to take
 * - Have: Starting parameters and constraints
 * - Done-When: Success criterion
 * - Check: Concrete assertion check
 * - Learn: Educational concept takeaway
 *
 * All questions are fully localized in Thai (TH) and English (EN).
 */

export interface MilestoneBadge {
  id: string;
  stageThreshold: number;
  icon: string;
  name: { en: string; th: string };
  description: { en: string; th: string };
}

export const EXPEDITION_MILESTONES: readonly MilestoneBadge[] = [
  {
    id: 'dune-crosser',
    stageThreshold: 2,
    icon: 'compass',
    name: { en: 'Dune Crosser', th: 'ผู้ข้ามสันเนินทราย' },
    description: {
      en: 'Traversed the shifting sands and navigated safely to the Desert Oasis.',
      th: 'ฝ่าแนวเนินทรายเคลื่อนตัวและเดินทางสู่โอเอซิสได้อย่างปลอดภัย',
    },
  },
  {
    id: 'desert-navigator',
    stageThreshold: 4,
    icon: 'shield-check',
    name: { en: 'Desert Navigator', th: 'ผู้นำทางทะเลทราย' },
    description: {
      en: 'Evaded treacherous quicksand hazards and arrived at Nana’s Sand-Boat Yard.',
      th: 'หลบหลีกหลุมทรายดูดอันตรายและถึงลานต่อเรือทรายของนานะ',
    },
  },
  {
    id: 'mechanic-apprentice',
    stageThreshold: 6,
    icon: 'wrench',
    name: { en: 'Sand-Boat Engineer', th: 'วิศวกรเรือทราย' },
    description: {
      en: 'Balanced cargo payload distribution and calibrated 2D solar sail array.',
      th: 'คำนวณสมดุลน้ำหนักสัมภาระและปรับเทียบโครงข่ายใบเรือแสงอาทิตย์ 2 มิติ',
    },
  },
  {
    id: 'rune-scholar',
    stageThreshold: 8,
    icon: 'scroll',
    name: { en: 'Rune Scholar', th: 'นักถอดรหัสศิลาโบราณ' },
    description: {
      en: 'Deciphered ancient waypoint runes and scanned clearest paths through the dust storm.',
      th: 'ถอดรหัสอักขระศิลาโบราณและตรวจจับร่องทางที่ปลอดภัยท่ามกลางพายุฝุ่น',
    },
  },
  {
    id: 'citadel-captain',
    stageThreshold: 10,
    icon: 'trophy',
    name: { en: 'Citadel Captain', th: 'กัปตันแห่งซิทาเดล' },
    description: {
      en: 'Mastered canyon sluice gate deceleration and orchestrated flawless Grand Citadel docking.',
      th: 'ควบคุมการชะลอความเร็วผ่านประตูกลหุบเขาและเทียบท่าซิทาเดลแห่งดวงตะวันได้อย่างสมบูรณ์แบบ',
    },
  },
];

export const hkico2024FinalPaper: HkicoExamPaper = {
  id: 'sand-seal-authored-practice-v1',
  year: 2026,
  season: { en: 'Authored practice — not an exam', th: 'แบบฝึกแต่งขึ้น — ไม่ใช่ข้อสอบ' },
  title: {
    en: 'Sand Seal: Authored Trace Practice',
    th: 'แมวน้ำทราย: แบบฝึกอ่านโค้ดที่แต่งขึ้น',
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
          variables: { seal_x: 10, seal_y: 50, fuel: 100, step: 0 },
          seal: { x: 10, y: 50, heading: 90, fuel: 100 },
        },
        {
          lineNum: 4,
          variables: { seal_x: 20, seal_y: 45, fuel: 90, step: 1 },
          seal: { x: 20, y: 45, heading: 90, fuel: 90 },
        },
        {
          lineNum: 4,
          variables: { seal_x: 30, seal_y: 40, fuel: 80, step: 2 },
          seal: { x: 30, y: 40, heading: 90, fuel: 80 },
        },
        {
          lineNum: 6,
          variables: { seal_x: 40, seal_y: 35, fuel: 70, step: 3 },
          seal: { x: 40, y: 35, heading: 90, fuel: 70 },
        },
      ],
      expectedOutcome: {
        finalVariables: { seal_x: 40, seal_y: 35, fuel: 70 },
        passCondition: vars =>
          vars.seal_x === 40 && vars.seal_y === 35 && Number(vars.fuel) >= 70,
        failMessage: {
          en: 'Coordinates did not reach ridge point (40, 35).',
          th: 'พิกัดยังไปไม่ถึงจุดสันเนินทราย (40, 35)',
        },
        passMessage: {
          en: 'Sand Seal crested the first dune ridge accurately with 70% energy intact!',
          th: 'แมวน้ำทรายขึ้นถึงสันเนินทรายแรกได้อย่างแม่นยำ พร้อมพลังงานคงเหลือ 70%!',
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
          en: 'Task 2: Navigate to Oasis Spring',
          th: 'ภารกิจที่ 2: เดินทางสู่แหล่งน้ำโอเอซิส',
        },
        do: {
          en: 'Determine while loop termination conditions to glide from ridge (40, 35) to the Oasis (100, 38).',
          th: 'กำหนดเงื่อนไขการหยุดของลูป while เพื่อร่อนจากสันเนิน (40, 35) ไปยังโอเอซิส (100, 38)',
        },
        have: {
          en: 'Starting from (40, 35). Target Oasis located at x = 100. Step stride dx = 20, dy = 1, fuel cost = 10 per stride.',
          th: 'เริ่มจากพิกัด (40, 35) โอเอซิสอยู่ที่ x = 100 ก้าวละ dx = 20, dy = 1 สิ้นเปลืองพลังงาน 10 หน่วยต่อก้าว',
        },
        doneWhen: {
          en: 'Coordinates reach (100, 38) and remaining fuel is at least 40.',
          th: 'พิกัดถึง (100, 38) และพลังงานคงเหลือไม่ต่ำกว่า 40 หน่วย',
        },
        check: {
          en: 'Assert seal_x == 100, seal_y == 38, and fuel >= 40.',
          th: 'ตรวจสอบว่า seal_x == 100, seal_y == 38 และ fuel >= 40',
        },
        learn: {
          en: 'While loop bounds ensure autonomous agents stop precisely at goal thresholds without overshooting.',
          th: 'เงื่อนไขขอบเขตของลูป while ช่วยให้หุ่นยนต์และโปรแกรมหยุดที่เป้าหมายได้อย่างแม่นยำโดยไม่เลยจุดหมาย',
        },
        hints: [
          {
            en: 'The condition while seal_x < 100 repeats exactly 3 times from 40 to 100.',
            th: 'เงื่อนไข while seal_x < 100 จะทำงานซ้ำ 3 รอบพอดีจากพิกัด 40 ไปถึง 100',
          },
          {
            en: 'Each step consumes 10 fuel: 70 -> 60 -> 50 -> 40.',
            th: 'แต่ละก้าวใช้พลังงาน 10 หน่วย: 70 -> 60 -> 50 -> 40',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'while seal_x < 100:' },
        { lineNum: 2, code: '    seal_x += 20; seal_y += 1' },
        { lineNum: 3, code: '    fuel -= 10' },
        { lineNum: 4, code: 'oasis_reached = (seal_x == 100)' },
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
          variables: { seal_x: 100, seal_y: 38, fuel: 40, oasis_reached: true },
          seal: { x: 100, y: 38, heading: 90, fuel: 40 },
        },
      ],
      expectedOutcome: {
        finalVariables: { seal_x: 100, seal_y: 38, fuel: 40, oasis_reached: true },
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
          en: 'Sand Seal avoids the quicksand area and arrives at ridge waypoint (145, 32) safely.',
          th: 'แมวน้ำทรายหลบพ้นพื้นที่ทรายดูดและเข้าสู่จุดตรวจสันเนิน (145, 32) ได้อย่างปลอดภัย',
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
        { lineNum: 7, code: '        seal_y -= 2; heading = 45' },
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
          en: 'Expedition Milestone! Nana welcomes Sully to the Sand-Boat Yard!',
          th: 'หลักชัยการเดินทาง! นานะต้อนรับซัลลี่สู่ลานต่อเรือทรายอย่างอบอุ่น!',
        },
      },
      xpReward: 80,
    },
    {
      id: 'q5-cargo-loading',
      questionNumber: 5,
      title: {
        en: 'Cargo Loading & Weight Balance',
        th: 'การบรรทุกสัมภาระและการกระจายน้ำหนัก',
      },
      category: 'arrays',
      task: {
        title: {
          en: 'Task 5: Secure the Sand-Boat Cargo',
          th: 'ภารกิจที่ 5: จัดการน้ำหนักสัมภาระเรือทราย',
        },
        do: {
          en: 'Calculate the total weight of cargo crates using a list iteration and ensure the total does not exceed the maximum payload of 120 kg.',
          th: 'คำนวณน้ำหนักรวมของกล่องสัมภาระโดยวนซ้ำผ่านลิสต์ และตรวจสอบว่าน้ำหนักรวมไม่เกินพิกัดบรรทุกสูงสุด 120 กิโลกรัม',
        },
        have: {
          en: 'Cargo crate weights list cargo = [25, 40, 30, 20] and max payload threshold max_payload = 120.',
          th: 'ลิสต์น้ำหนักกล่องสัมภาระ cargo = [25, 40, 30, 20] และพิกัดบรรทุกสูงสุด max_payload = 120',
        },
        doneWhen: {
          en: 'total_weight equals 115 and is_safe_payload is True.',
          th: 'total_weight เท่ากับ 115 และ is_safe_payload เป็น True',
        },
        check: {
          en: 'Assert total_weight == 115 and is_safe_payload == True.',
          th: 'ตรวจสอบว่า total_weight == 115 และ is_safe_payload == True',
        },
        learn: {
          en: 'Linear scan and reduction over lists; guarding system capacity invariants with boundary predicates.',
          th: 'การท่องค้นเชิงเส้นและการรวมค่าในลิสต์ รวมถึงการควบคุมขอบเขตความปลอดภัยของระบบด้วยเงื่อนไขตรวจสอบ',
        },
        hints: [
          {
            en: 'Initialize total_weight = 0 before looping through the cargo list.',
            th: 'กำหนดค่าเริ่มต้น total_weight = 0 ก่อนเริ่มวนลูปผ่านลิสต์สัมภาระ',
          },
          {
            en: 'Compare total_weight <= max_payload to set is_safe_payload.',
            th: 'เปรียบเทียบ total_weight <= max_payload เพื่อกำหนดค่า is_safe_payload',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'cargo = [25, 40, 30, 20]' },
        { lineNum: 2, code: 'max_payload = 120' },
        { lineNum: 3, code: 'total_weight = 0' },
        { lineNum: 4, code: 'for weight in cargo:' },
        { lineNum: 5, code: '    total_weight += weight' },
        { lineNum: 6, code: 'is_safe_payload = (total_weight <= max_payload)' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { total_weight: 0, is_safe_payload: false },
          seal: { x: 190, y: 50, heading: 90, fuel: 85 },
        },
        {
          lineNum: 5,
          variables: { total_weight: 25, is_safe_payload: false, weight: 25 },
          seal: { x: 192, y: 49, heading: 90, fuel: 83 },
        },
        {
          lineNum: 5,
          variables: { total_weight: 65, is_safe_payload: false, weight: 40 },
          seal: { x: 194, y: 48, heading: 90, fuel: 81 },
        },
        {
          lineNum: 5,
          variables: { total_weight: 95, is_safe_payload: false, weight: 30 },
          seal: { x: 196, y: 47, heading: 90, fuel: 79 },
        },
        {
          lineNum: 5,
          variables: { total_weight: 115, is_safe_payload: false, weight: 20 },
          seal: { x: 198, y: 46, heading: 90, fuel: 77 },
        },
        {
          lineNum: 6,
          variables: { total_weight: 115, is_safe_payload: true, weight: 20 },
          seal: { x: 200, y: 45, heading: 75, fuel: 77 },
        },
      ],
      expectedOutcome: {
        finalVariables: { total_weight: 115, is_safe_payload: true },
        passCondition: vars =>
          vars.total_weight === 115 && vars.is_safe_payload === true,
        failMessage: {
          en: 'Cargo weight calculation error or payload exceeded safe limit.',
          th: 'คำนวณน้ำหนักสัมภาระผิดพลาด หรือน้ำหนักเกินขีดจำกัดความปลอดภัย',
        },
        passMessage: {
          en: 'Cargo secured! 115 kg loaded safely within 120 kg capacity.',
          th: 'จัดสัมภาระเรียบร้อย! บรรทุก 115 กิโลกรัม อยู่ในเกณฑ์ปลอดภัย 120 กก.',
        },
      },
      xpReward: 75,
    },
    {
      id: 'q6-solar-sail-grid',
      questionNumber: 6,
      title: {
        en: 'Solar Sail Array Calibration',
        th: 'ปรับเทียบแผงใบเรือโซลาร์เซลล์',
      },
      category: 'nested-loops',
      task: {
        title: {
          en: 'Task 6: Calibrate the 2D Solar Array',
          th: 'ภารกิจที่ 6: ปรับเทียบโครงข่ายเซลล์แสงอาทิตย์ 2 มิติ',
        },
        do: {
          en: 'Iterate through a 3x4 grid of solar cells using nested loops. Compute active cells and total wattage, skipping 1 damaged panel at row 1, col 2.',
          th: 'วนลูปซ้อนผ่านตารางเซลล์แสงอาทิตย์ขนาด 3x4 แถวและคอลัมน์ คำนวณจำนวนเซลล์ที่พร้อมทำงานและกำลังวัตต์รวม โดยข้ามแผงชำรุดที่แถว 1 คอลัมน์ 2',
        },
        have: {
          en: '3 rows, 4 columns, 5W per working cell, damaged cell located at (row=1, col=2).',
          th: '3 แถว 4 คอลัมน์ กำลังผลิต 5 วัตต์ต่อเซลล์ แผงชำรุดอยู่ที่พิกัด (แถว=1, คอลัมน์=2)',
        },
        doneWhen: {
          en: 'active_cells equals 11 and total_watts equals 55.',
          th: 'active_cells เท่ากับ 11 และ total_watts เท่ากับ 55',
        },
        check: {
          en: 'Assert active_cells == 11 and total_watts == 55.',
          th: 'ตรวจสอบว่า active_cells == 11 และ total_watts == 55',
        },
        learn: {
          en: 'Nested iteration over multidimensional coordinate spaces; handling spatial exceptions with conditional guards.',
          th: 'การวนซ้ำซ้อนเพื่อเข้าถึงโครงสร้างข้อมูลหลายมิติ และการจัดการข้อยกเว้นเชิงพื้นที่ด้วยคำสั่งเงื่อนไข',
        },
        hints: [
          {
            en: 'Outer loop iterates row in range(3); inner loop iterates col in range(4).',
            th: 'ลูปชั้นนอกวน row in range(3) ลูปชั้นในวน col in range(4)',
          },
          {
            en: 'Use continue or an if check to ignore the panel when row == 1 and col == 2.',
            th: 'ใช้คำสั่ง if หรือ continue เพื่อข้ามแผงเมื่อ row == 1 และ col == 2',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'active_cells = 0; total_watts = 0' },
        { lineNum: 2, code: 'for r in range(3):' },
        { lineNum: 3, code: '    for c in range(4):' },
        { lineNum: 4, code: '        if r == 1 and c == 2: continue' },
        { lineNum: 5, code: '        active_cells += 1' },
        { lineNum: 6, code: '        total_watts += 5' },
        { lineNum: 7, code: 'array_ready = (active_cells == 11 and total_watts == 55)' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { active_cells: 0, total_watts: 0, array_ready: false },
          seal: { x: 200, y: 45, heading: 75, fuel: 77 },
        },
        {
          lineNum: 5,
          variables: { active_cells: 4, total_watts: 20, r: 0, c: 3, array_ready: false },
          seal: { x: 202, y: 42, heading: 60, fuel: 82 },
        },
        {
          lineNum: 5,
          variables: { active_cells: 7, total_watts: 35, r: 1, c: 3, array_ready: false },
          seal: { x: 204, y: 38, heading: 60, fuel: 88 },
        },
        {
          lineNum: 5,
          variables: { active_cells: 11, total_watts: 55, r: 2, c: 3, array_ready: false },
          seal: { x: 205, y: 35, heading: 45, fuel: 95 },
        },
        {
          lineNum: 7,
          variables: { active_cells: 11, total_watts: 55, array_ready: true },
          seal: { x: 205, y: 35, heading: 45, fuel: 100 },
        },
      ],
      expectedOutcome: {
        finalVariables: { active_cells: 11, total_watts: 55, array_ready: true },
        passCondition: vars =>
          vars.active_cells === 11 && vars.total_watts === 55 && vars.array_ready === true,
        failMessage: {
          en: 'Solar grid power mismatch. Check nested loop counters and damaged cell exclusion.',
          th: 'กำลังไฟโซลาร์เซลล์ไม่ตรงกับเป้าหมาย ตรวจสอบลูปซ้อนและการข้ามแผงชำรุด',
        },
        passMessage: {
          en: 'Solar sails calibrated! 55 Watts generated across 11 active cells.',
          th: 'ปรับเทียบใบเรือโซลาร์สำเร็จ! กำลังผลิต 55 วัตต์จากเซลล์ทำงาน 11 แผง',
        },
      },
      xpReward: 80,
    },
    {
      id: 'q7-rune-cipher',
      questionNumber: 7,
      title: {
        en: 'Ancient Rune Cipher Decoder',
        th: 'ถอดรหัสศิลาจารึกอักษรรูนโบราณ',
      },
      category: 'strings',
      task: {
        title: {
          en: 'Task 7: Decrypt Desert Waypoint Cipher',
          th: 'ภารกิจที่ 7: ถอดรหัสลับพิกัดเส้นทางทะเลทราย',
        },
        do: {
          en: 'Decrypt the 4-character encrypted rune message "KFRR" by shifting each character back by key = 3 to reveal the landmark name.',
          th: 'ถอดรหัสข้อความอักษรรูน 4 ตัวอักษร "KFRR" โดยเลื่อนตัวอักษรถอยหลังทีละ 3 ตำแหน่ง เพื่อเปิดเผยชื่อจุดหมาย',
        },
        have: {
          en: 'Cipher text "KFRR" and backward Caesar shift key = 3.',
          th: 'รหัสลับ "KFRR" และคีย์เลื่อนย้อนกลับ = 3',
        },
        doneWhen: {
          en: 'decoded_rune equals "HCLO" (High Crest Lookout Outpost) and passage_open is True.',
          th: 'decoded_rune เท่ากับ "HCLO" และ passage_open เป็น True',
        },
        check: {
          en: 'Assert decoded_rune == "HCLO" and passage_open == True.',
          th: 'ตรวจสอบว่า decoded_rune == "HCLO" และ passage_open == True',
        },
        learn: {
          en: 'String character conversion via ord() and chr(); mathematical offset transformations in cryptography.',
          th: 'การแปลงรหัสตัวอักษรด้วยฟังก์ชัน ord() และ chr() รวมถึงการแปลงค่าออฟเซ็ตทางคณิตศาสตร์ในศาสตร์การเข้ารหัส',
        },
        hints: [
          {
            en: '\'K\' shifted back by 3 becomes \'H\' (ASCII 75 - 3 = 72).',
            th: '\'K\' เลื่อนถอยหลัง 3 ตัวอักษรจะเป็น \'H\' (ASCII 75 - 3 = 72)',
          },
          {
            en: '\'F\' -> \'C\', \'R\' -> \'O\', decoding "HCLO".',
            th: '\'F\' -> \'C\', \'R\' -> \'O\' จะถอดรหัสได้คำว่า "HCLO"',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'cipher = "KFRR"' },
        { lineNum: 2, code: 'decoded_rune = ""' },
        { lineNum: 3, code: 'for ch in cipher:' },
        { lineNum: 4, code: '    decoded_rune += chr(ord(ch) - 3)' },
        { lineNum: 5, code: 'passage_open = (decoded_rune == "HCLO")' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { decoded_rune: '', passage_open: false },
          seal: { x: 185, y: 28, heading: 315, fuel: 95 },
        },
        {
          lineNum: 4,
          variables: { decoded_rune: 'H', passage_open: false, ch: 'K' },
          seal: { x: 175, y: 24, heading: 300, fuel: 92 },
        },
        {
          lineNum: 4,
          variables: { decoded_rune: 'HC', passage_open: false, ch: 'F' },
          seal: { x: 168, y: 22, heading: 290, fuel: 90 },
        },
        {
          lineNum: 4,
          variables: { decoded_rune: 'HCL', passage_open: false, ch: 'R' },
          seal: { x: 164, y: 21, heading: 280, fuel: 88 },
        },
        {
          lineNum: 4,
          variables: { decoded_rune: 'HCLO', passage_open: false, ch: 'R' },
          seal: { x: 160, y: 20, heading: 270, fuel: 86 },
        },
        {
          lineNum: 5,
          variables: { decoded_rune: 'HCLO', passage_open: true },
          seal: { x: 160, y: 20, heading: 270, fuel: 86 },
        },
      ],
      expectedOutcome: {
        finalVariables: { decoded_rune: 'HCLO', passage_open: true },
        passCondition: vars =>
          vars.decoded_rune === 'HCLO' && vars.passage_open === true,
        failMessage: {
          en: 'Cipher decryption mismatch. Check character offset subtraction.',
          th: 'การถอดรหัสไม่ถูกต้อง ตรวจสอบการลบค่าออฟเซ็ตของตัวอักษร',
        },
        passMessage: {
          en: 'Ancient Rune Decrypted: "HCLO" Outpost Unlocked!',
          th: 'ถอดรหัสศิลาจารึกโบราณสำเร็จ: ปลดล็อกจุดตรวจ "HCLO" แล้ว!',
        },
      },
      xpReward: 85,
    },
    {
      id: 'q8-sandstorm-search',
      questionNumber: 8,
      title: {
        en: 'Sandstorm Pathfinding & Obstacle Search',
        th: 'ค้นหาเส้นทางหลบพายุฝุ่นทะเลทราย',
      },
      category: 'search',
      task: {
        title: {
          en: 'Task 8: Find the Clearest Canyon Channel',
          th: 'ภารกิจที่ 8: ค้นหาร่องหุบเขาที่มีฝุ่นน้อยที่สุด',
        },
        do: {
          en: 'Search through sensor dust density readings across 5 channels [68, 45, 18, 32, 54] to identify the channel index with minimum dust density.',
          th: 'ค้นหาผ่านค่าความหนาแน่นของฝุ่นจากเซ็นเซอร์ทั้ง 5 ช่อง [68, 45, 18, 32, 54] เพื่อระบุหมายเลขช่องที่มีฝุ่นน้อยที่สุด',
        },
        have: {
          en: 'Array of 5 sensor readings channels = [68, 45, 18, 32, 54].',
          th: 'อาร์เรย์ค่าเซ็นเซอร์ 5 ช่อง channels = [68, 45, 18, 32, 54]',
        },
        doneWhen: {
          en: 'safest_channel_index equals 2 and min_density equals 18.',
          th: 'safest_channel_index เท่ากับ 2 และ min_density เท่ากับ 18',
        },
        check: {
          en: 'Assert safest_channel_index == 2 and min_density == 18.',
          th: 'ตรวจสอบว่า safest_channel_index == 2 และ min_density == 18',
        },
        learn: {
          en: 'Extremum search algorithm; tracking minimum values alongside their source indices during linear array scans.',
          th: 'อัลกอริทึมการค้นหาค่าสุดขีด (ค่าต่ำสุด) พร้อมบันทึกตำแหน่งดัชนีระหว่างการท่องค้นในอาร์เรย์',
        },
        hints: [
          {
            en: 'Initialize min_density with channels[0] and safest_channel_index with 0.',
            th: 'กำหนดค่าเริ่มต้น min_density ด้วย channels[0] และ safest_channel_index ด้วย 0',
          },
          {
            en: 'When a channel has lower density, update both min_density and safest_channel_index.',
            th: 'เมื่อพบช่องที่มีฝุ่นน้อยกว่า ให้ปรับปรุงค่าทั้ง min_density และ safest_channel_index',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'channels = [68, 45, 18, 32, 54]' },
        { lineNum: 2, code: 'min_density = channels[0]; safest_channel_index = 0' },
        { lineNum: 3, code: 'for idx in range(len(channels)):' },
        { lineNum: 4, code: '    if channels[idx] < min_density:' },
        { lineNum: 5, code: '        min_density = channels[idx]' },
        { lineNum: 6, code: '        safest_channel_index = idx' },
        { lineNum: 7, code: 'channel_locked = (safest_channel_index == 2 and min_density == 18)' },
      ],
      executionTrace: [
        {
          lineNum: 2,
          variables: { min_density: 68, safest_channel_index: 0, channel_locked: false },
          seal: { x: 140, y: 35, heading: 235, fuel: 80 },
        },
        {
          lineNum: 5,
          variables: { min_density: 45, safest_channel_index: 1, idx: 1, channel_locked: false },
          seal: { x: 115, y: 50, heading: 230, fuel: 75 },
        },
        {
          lineNum: 5,
          variables: { min_density: 18, safest_channel_index: 2, idx: 2, channel_locked: false },
          seal: { x: 95, y: 62, heading: 220, fuel: 70 },
        },
        {
          lineNum: 3,
          variables: { min_density: 18, safest_channel_index: 2, idx: 4, channel_locked: false },
          seal: { x: 75, y: 72, heading: 210, fuel: 65 },
        },
        {
          lineNum: 7,
          variables: { min_density: 18, safest_channel_index: 2, channel_locked: true },
          seal: { x: 70, y: 75, heading: 200, fuel: 65 },
        },
      ],
      expectedOutcome: {
        finalVariables: { min_density: 18, safest_channel_index: 2, channel_locked: true },
        passCondition: vars =>
          vars.safest_channel_index === 2 && vars.min_density === 18 && vars.channel_locked === true,
        failMessage: {
          en: 'Incorrect channel selected. The minimum dust reading is at index 2.',
          th: 'เลือกช่องทางไม่ถูกต้อง ค่าความหนาแน่นฝุ่นต่ำสุดอยู่ที่ดัชนี 2',
        },
        passMessage: {
          en: 'Channel 2 Locked! Clear passage found through the dust storm.',
          th: 'ล็อกช่องทางที่ 2 สำเร็จ! พบเส้นทางปลอดภัยทะลุผ่านพายุฝุ่นแล้ว',
        },
      },
      xpReward: 90,
    },
    {
      id: 'q9-canyon-braking',
      questionNumber: 9,
      title: {
        en: 'Canyon Sluice Gate Braking',
        th: 'ระบบเบรกควบคุมความเร็วหน้าประตูกลหุบเขา',
      },
      category: 'math-functions',
      task: {
        title: {
          en: 'Task 9: Decelerate for Sluice Gate Entry',
          th: 'ภารกิจที่ 9: ชะลอความเร็วเพื่อผ่านประตูกล',
        },
        do: {
          en: 'Apply 3 successive braking pulses to decelerate the sand-boat from initial speed 80 km/h down to safe harbor entry speed <= 25 km/h.',
          th: 'สั่งการระบบเบรก 3 จังหวะเพื่อลดความเร็วเรือทรายจาก 80 กม./ชม. ให้เหลือไม่เกินความเร็วปลอดภัย 25 กม./ชม. ก่อนเข้าประตูกล',
        },
        have: {
          en: 'Initial speed = 80, each brake stage multiplies speed by 0.6 (deceleration factor).',
          th: 'ความเร็วเริ่มต้น = 80 แต่ละขั้นตอนการเบรกจะคูณลดความเร็วด้วยตัวคูณ 0.6',
        },
        doneWhen: {
          en: 'final_speed is under 25 (exact: 17.28, rounded to 17) and gate_cleared is True.',
          th: 'final_speed ต่ำกว่า 25 (ค่าคำนวณ: 17.28 ปัดเศษ 17) และ gate_cleared เป็น True',
        },
        check: {
          en: 'Assert final_speed <= 25 and gate_cleared == True.',
          th: 'ตรวจสอบว่า final_speed <= 25 และ gate_cleared == True',
        },
        learn: {
          en: 'Geometric progression and exponential decay sequences; state validation prior to transition triggers.',
          th: 'ลำดับเรขาคณิตและการสลายตัวแบบเอกซ์โพเนนเชียล รวมถึงการตรวจสอบความปลอดภัยของสถานะก่อนสั่งงาน',
        },
        hints: [
          {
            en: 'Step 1: 80 * 0.6 = 48 km/h.',
            th: 'จังหวะที่ 1: 80 * 0.6 = 48 กม./ชม.',
          },
          {
            en: 'Step 2: 48 * 0.6 = 28.8 km/h, Step 3: 28.8 * 0.6 = 17.28 km/h.',
            th: 'จังหวะที่ 2: 48 * 0.6 = 28.8 กม./ชม., จังหวะที่ 3: 28.8 * 0.6 = 17.28 กม./ชม.',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'speed = 80.0' },
        { lineNum: 2, code: 'for brake_stage in range(3):' },
        { lineNum: 3, code: '    speed = round(speed * 0.6, 2)' },
        { lineNum: 4, code: 'final_speed = int(speed)' },
        { lineNum: 5, code: 'gate_cleared = (final_speed <= 25)' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { speed: 80, final_speed: 80, gate_cleared: false },
          seal: { x: 70, y: 75, heading: 200, fuel: 65 },
        },
        {
          lineNum: 3,
          variables: { speed: 48, brake_stage: 0, gate_cleared: false },
          seal: { x: 60, y: 79, heading: 200, fuel: 60 },
        },
        {
          lineNum: 3,
          variables: { speed: 28.8, brake_stage: 1, gate_cleared: false },
          seal: { x: 50, y: 82, heading: 195, fuel: 55 },
        },
        {
          lineNum: 3,
          variables: { speed: 17.28, brake_stage: 2, gate_cleared: false },
          seal: { x: 42, y: 84, heading: 190, fuel: 50 },
        },
        {
          lineNum: 5,
          variables: { speed: 17.28, final_speed: 17, gate_cleared: true },
          seal: { x: 40, y: 85, heading: 180, fuel: 50 },
        },
      ],
      expectedOutcome: {
        finalVariables: { speed: 17.28, final_speed: 17, gate_cleared: true },
        passCondition: vars =>
          Number(vars.final_speed) <= 25 && vars.gate_cleared === true,
        failMessage: {
          en: 'Braking sequence incomplete. Entry speed too high for Sluice Gate.',
          th: 'ลำดับการเบรกไม่สมบูรณ์ ความเร็วสูงเกินขีดจำกัดปลอดภัยของประตูกล',
        },
        passMessage: {
          en: 'Sluice Gate Cleared! Entry speed controlled at 17 km/h.',
          th: 'ผ่านประตูกลหุบเขาสำเร็จ! ควบคุมความเร็วเข้าสู่ท่าเทียบที่ 17 กม./ชม.',
        },
      },
      xpReward: 95,
    },
    {
      id: 'q10-citadel-docking',
      questionNumber: 10,
      title: {
        en: 'The Grand Citadel Docking Algorithm',
        th: 'อัลกอริทึมเชื่อมต่อท่าเทียบเรือซิทาเดลแห่งดวงตะวัน',
      },
      category: 'orchestration',
      task: {
        title: {
          en: 'Task 10: Precision Docking Sequence',
          th: 'ภารกิจที่ 10: ลำดับขั้นตอนการเทียบท่าขั้นสุดท้าย',
        },
        do: {
          en: 'Execute the 3-step docking sequence: align thrusters (step 1), engage magnetic mooring clamps (step 2), and depressurize airlock seal (step 3).',
          th: 'สั่งการลำดับขั้นตอนการเทียบท่า 3 ขั้นตอน: จัดแนวไอพ่น (ขั้นที่ 1), ล็อกตัวจับแม่เหล็ก (ขั้นที่ 2), และปรับความดันประตูแอร์ล็อก (ขั้นที่ 3)',
        },
        have: {
          en: 'Initial systems state: alignment=False, mooring=False, airlock=False; arriving at Citadel terminal (20, 90).',
          th: 'สถานะเริ่มต้นระบบ: alignment=False, mooring=False, airlock=False ณ ท่าเทียบเรือซิทาเดล (20, 90)',
        },
        doneWhen: {
          en: 'All 3 systems report True, docking_complete is True, and Sand Seal final position is (20, 90).',
          th: 'ทั้ง 3 ระบบรายงานสถานะ True, docking_complete เป็น True และตำแหน่งสุดท้ายของแมวน้ำทรายคือ (20, 90)',
        },
        check: {
          en: 'Assert thrusters_aligned and clamps_locked and airlock_sealed and docking_complete.',
          th: 'ตรวจสอบว่า thrusters_aligned and clamps_locked and airlock_sealed and docking_complete',
        },
        learn: {
          en: 'Sequential pipeline orchestration, multi-system invariant assertions, and mission-critical state validation in robotics.',
          th: 'การประสานกระบวนการทำงานตามลำดับ การตรวจสอบความสอดคล้องของหลายระบบพร้อมกัน และการควบคุมสถานะความปลอดภัยในระบบหุ่นยนต์ระดับสูง',
        },
        hints: [
          {
            en: 'Step 1 enables thrusters_aligned.',
            th: 'ขั้นตอนที่ 1 เปิดใช้งาน thrusters_aligned',
          },
          {
            en: 'Step 2 engages clamps_locked only if thrusters are aligned.',
            th: 'ขั้นตอนที่ 2 ล็อก clamps_locked เมื่อไอพ่นจัดแนวเรียบร้อยแล้วเท่านั้น',
          },
          {
            en: 'Step 3 seals airlock and sets docking_complete to True.',
            th: 'ขั้นตอนที่ 3 ปิดล็อกแอร์ล็อกและตั้งค่า docking_complete เป็น True',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'thrusters_aligned = False; clamps_locked = False; airlock_sealed = False' },
        { lineNum: 2, code: 'stages = ["thrusters", "clamps", "airlock"]' },
        { lineNum: 3, code: 'for stage in stages:' },
        { lineNum: 4, code: '    if stage == "thrusters": thrusters_aligned = True' },
        { lineNum: 5, code: '    elif stage == "clamps" and thrusters_aligned: clamps_locked = True' },
        { lineNum: 6, code: '    elif stage == "airlock" and clamps_locked: airlock_sealed = True' },
        { lineNum: 7, code: 'docking_complete = (thrusters_aligned and clamps_locked and airlock_sealed)' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { thrusters_aligned: false, clamps_locked: false, airlock_sealed: false, docking_complete: false },
          seal: { x: 40, y: 85, heading: 180, fuel: 50 },
        },
        {
          lineNum: 4,
          variables: { thrusters_aligned: true, clamps_locked: false, airlock_sealed: false, stage: 'thrusters' },
          seal: { x: 32, y: 88, heading: 210, fuel: 45 },
        },
        {
          lineNum: 5,
          variables: { thrusters_aligned: true, clamps_locked: true, airlock_sealed: false, stage: 'clamps' },
          seal: { x: 25, y: 89, heading: 240, fuel: 40 },
        },
        {
          lineNum: 6,
          variables: { thrusters_aligned: true, clamps_locked: true, airlock_sealed: true, stage: 'airlock' },
          seal: { x: 20, y: 90, heading: 270, fuel: 35 },
        },
        {
          lineNum: 7,
          variables: { thrusters_aligned: true, clamps_locked: true, airlock_sealed: true, docking_complete: true },
          seal: { x: 20, y: 90, heading: 0, fuel: 35 },
        },
      ],
      expectedOutcome: {
        finalVariables: {
          thrusters_aligned: true,
          clamps_locked: true,
          airlock_sealed: true,
          docking_complete: true,
        },
        passCondition: vars =>
          vars.thrusters_aligned === true &&
          vars.clamps_locked === true &&
          vars.airlock_sealed === true &&
          vars.docking_complete === true,
        failMessage: {
          en: 'Docking sequence interrupted. Check system activation sequence.',
          th: 'ลำดับการเชื่อมต่อเทียบท่าขัดข้อง ตรวจสอบลำดับการสั่งงานของแต่ละระบบ',
        },
        passMessage: {
          en: 'Grand Citadel Docking Complete! Sully has conquered the Sand Seal Expedition!',
          th: 'เทียบท่าซิทาเดลแห่งดวงตะวันสำเร็จสมบูรณ์! ซัลลี่พิชิตมหากาพย์การเดินทางแมวน้ำทรายแล้ว!',
        },
      },
      xpReward: 100,
    },
  ],
};

/**
 * Progression & Scoring Utilities for HKICO Sand Seal Expedition
 */

export interface ExpeditionProgress {
  paperId: string;
  completedStages: string[];
  stageStars: Record<string, number>;
  hintsUsed: Record<string, number>;
  totalXp: number;
  lastActiveStageIndex: number;
}

export function evaluateStageStars(
  isCompleted: boolean,
  hintsUsed: number,
  revealed: boolean
): number {
  if (!isCompleted) return 0;
  if (revealed) return 1;
  if (hintsUsed === 0) return 3;
  if (hintsUsed <= 2) return 2;
  return 1;
}

export function getUnlockedMilestones(
  completedStageIds: readonly string[],
  paper: HkicoExamPaper = hkico2024FinalPaper
): readonly MilestoneBadge[] {
  return EXPEDITION_MILESTONES.filter(m =>
    paper.questions.length >= m.stageThreshold &&
    paper.questions.slice(0, m.stageThreshold).every(q => completedStageIds.includes(q.id))
  );
}

export function isStageUnlocked(
  stageIndex: number,
  completedStageIds: readonly string[],
  paper: HkicoExamPaper = hkico2024FinalPaper
): boolean {
  if (!Number.isInteger(stageIndex) || stageIndex < 0 || stageIndex >= paper.questions.length) return false;
  return paper.questions.slice(0, stageIndex).every(q => completedStageIds.includes(q.id));
}

export function calculateExpeditionSummary(
  paper: HkicoExamPaper,
  completedStageIds: readonly string[],
  stageStars: Record<string, number>
) {
  const totalStages = paper.questions.length;
  const completedCount = paper.questions.filter(q => completedStageIds.includes(q.id)).length;
  const percent = totalStages > 0 ? Math.round((completedCount / totalStages) * 100) : 0;

  let totalStars = 0;
  let earnedXp = 0;
  let possibleXp = 0;

  for (const q of paper.questions) {
    possibleXp += q.xpReward;
    if (completedStageIds.includes(q.id)) {
      // Practice traces never award platform XP.
      earnedXp += 0;
      totalStars += stageStars[q.id] ?? 1;
    }
  }

  const milestones = getUnlockedMilestones(completedStageIds, paper);

  return {
    totalStages,
    completedCount,
    percent,
    totalStars,
    maxPossibleStars: totalStages * 3,
    earnedXp,
    possibleXp,
    milestones,
  };
}

// New namespace deliberately ignores legacy shared, unscoped "completion" data.
const STORAGE_PREFIX = 'algorithmics.practice.v2.';
const memoryStorage = new Map<string, string>();

function getStorageItem(key: string): string | null {
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem) {
      return localStorage.getItem(key);
    }
  } catch {
    // Storage access blocked or restricted
  }
  return memoryStorage.get(key) ?? null;
}

function setStorageItem(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined' && localStorage.setItem) {
      localStorage.setItem(key, value);
    }
  } catch {
    // Storage access blocked or restricted
  }
  memoryStorage.set(key, value);
}

export function emptyExpeditionProgress(paperId: string): ExpeditionProgress {
  return { paperId, completedStages: [], stageStars: {}, hintsUsed: {}, totalXp: 0, lastActiveStageIndex: 0 };
}

export function practiceStorageKey(studentId: string, paperId: string): string {
  return STORAGE_PREFIX + JSON.stringify([studentId, paperId]);
}

/** Device-only rehearsal state, never lesson_progress, rewards or access authority. */
export function loadExpeditionProgress(
  paperId: string = hkico2024FinalPaper.id,
  studentId?: string,
  paper: HkicoExamPaper = hkico2024FinalPaper
): ExpeditionProgress {
  const empty = emptyExpeditionProgress(paperId);
  if (!studentId) return empty; // No shared anonymous persistence.
  try {
    const raw = getStorageItem(practiceStorageKey(studentId, paperId));
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.paperId !== paperId || !Array.isArray(parsed.completedStages)) return empty;
    const completedStages = paper.questions.filter(q => parsed.completedStages.includes(q.id)).map(q => q.id);
    const stageStars: Record<string, number> = {};
    const hintsUsed: Record<string, number> = {};
    for (const id of completedStages) {
      const stars = parsed.stageStars?.[id];
      const hints = parsed.hintsUsed?.[id];
      stageStars[id] = Number.isInteger(stars) && stars >= 0 && stars <= 3 ? stars : 0;
      hintsUsed[id] = Number.isInteger(hints) && hints >= 0 && hints <= 3 ? hints : 0;
    }
    const index = parsed.lastActiveStageIndex;
    return { ...empty, completedStages, stageStars, hintsUsed,
      lastActiveStageIndex: Number.isInteger(index) && isStageUnlocked(index, completedStages, paper) ? index : 0 };
  } catch { return empty; }
}

export function saveExpeditionProgress(progress: ExpeditionProgress, studentId?: string): void {
  if (!studentId) return;
  try {
    setStorageItem(practiceStorageKey(studentId, progress.paperId), JSON.stringify({ ...progress, totalXp: 0 }));
  } catch { /* Optional device copy; no platform completion is implied. */ }
}
