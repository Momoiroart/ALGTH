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

export type IslandPlaceKey = 'camp' | 'tent' | 'oasis' | 'workshop' | 'yard' | 'citadel';

export interface IslandPlaceInfo {
  key: IslandPlaceKey;
  name: { en: string; th: string };
  description: { en: string; th: string };
  badgeColor: string;
}

export const ISLAND_PLACES: Record<IslandPlaceKey, IslandPlaceInfo> = {
  camp: {
    key: 'camp',
    name: { en: 'Base Camp', th: 'แคมป์หลัก' },
    description: {
      en: 'Starting staging ground for desert expeditions and fundamental calculation drills.',
      th: 'จุดปล่อยตัวและเตรียมการสำรวจทะเลทราย พร้อมฝึกคำนวณเบื้องต้น',
    },
    badgeColor: '#0284c7',
  },
  tent: {
    key: 'tent',
    name: { en: 'Supply Tent', th: 'เต็นท์สัมภาระ' },
    description: {
      en: 'Field logistics hub for rations, gear inventories, and payload management.',
      th: 'ศูนย์คลังเสบียง จัดสรรอุปกรณ์ และจัดการสัมภาระเดินทาง',
    },
    badgeColor: '#059669',
  },
  oasis: {
    key: 'oasis',
    name: { en: 'Desert Oasis', th: 'โอเอซิสกลางทราย' },
    description: {
      en: 'Fresh spring surrounded by palms; navigation waypoints and looping scan routes.',
      th: 'บ่อน้ำพุและดงปาล์มกลางทะเลทราย จุดสังเกตทิศทางและสแกนพิกัดวนซ้ำ',
    },
    badgeColor: '#10b981',
  },
  workshop: {
    key: 'workshop',
    name: { en: "Nana's Workshop", th: 'เวิร์กช็อปช่างนานะ' },
    description: {
      en: 'Artisan forge where navigational ciphers and gear ratios are tuned.',
      th: 'โรงช่างประดิษฐ์ ถอดรหัสอักขระโบราณและปรับจูนเกียร์กลไก',
    },
    badgeColor: '#d97706',
  },
  yard: {
    key: 'yard',
    name: { en: 'Sand-Boat Yard', th: 'อู่ต่อเรือทราย' },
    description: {
      en: 'Staging dock for desert skiffs, sail calibration, and trajectory search.',
      th: 'ลานต่อเรือทราย ปรับระนาบใบเรือ และคำนวณทิศทางการแล่น',
    },
    badgeColor: '#8b5cf6',
  },
  citadel: {
    key: 'citadel',
    name: { en: 'Grand Citadel', th: 'มหาซิทาเดล' },
    description: {
      en: 'Sun Citadel pinnacle gates; multi-stage pipeline orchestration and docking beacon.',
      th: 'ประตูป้อมปราการแห่งดวงตะวัน การประสานระบบเทียบท่าขั้นสุดท้าย',
    },
    badgeColor: '#ec4899',
  },
};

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
      islandPlace: 'camp',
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
      islandPlace: 'camp',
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
      islandPlace: 'tent',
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
      islandPlace: 'tent',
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
      islandPlace: 'oasis',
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
      islandPlace: 'oasis',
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
      islandPlace: 'workshop',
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
      islandPlace: 'workshop',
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
      islandPlace: 'yard',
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
      islandPlace: 'citadel',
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

export const hkico2024HeatPaper: HkicoExamPaper = {
  id: 'hkico-2024-heat-round-v1',
  year: 2024,
  season: { en: 'Preliminary / Heat Round', th: 'รอบคัดเลือก Heat Round' },
  title: {
    en: 'HKICO 2024: Desert Scouting Expedition',
    th: 'HKICO 2024: การลาดตระเวนทะเลทราย',
  },
  storyCompanion: {
    name: { en: 'Pong', th: 'ป๋อง' },
    species: { en: 'Desert Explorer', th: 'นักสำรวจทะเลทราย' },
    role: { en: 'Chief Scout', th: 'หัวหน้าหน่วยลาดตระเวน' },
  },
  questions: [
    {
      id: 'heat-q1-ration-split',
      questionNumber: 1,
      title: {
        en: 'Ration Parcel Partitioning',
        th: 'การแบ่งส่วนสัมภาระเสบียง',
      },
      category: 'variables',
      islandPlace: 'camp',
      task: {
        title: {
          en: 'Task 1: Divide Base Camp Supplies',
          th: 'ภารกิจที่ 1: จัดสรรเสบียงแคมป์หลัก',
        },
        do: {
          en: 'Calculate equal parcel distribution for 5 scouts using floor division (//) and exact modulo remainder (%).',
          th: 'คำนวณการแบ่งสัมภาระเสบียงให้แก่นักสำรวจ 5 คนเท่าๆ กัน โดยใช้การหารปัดเศษลง (//) และหาเศษมอดุโล (%)',
        },
        have: {
          en: 'total_rations = 47 parcels to distribute among scout_count = 5 scouts.',
          th: 'total_rations = 47 ห่อ จัดสรรให้แก่นักสำรวจ scout_count = 5 คน',
        },
        doneWhen: {
          en: 'per_scout is 9, reserve_rations is 2, and fair_split is True.',
          th: 'per_scout เป็น 9, reserve_rations เป็น 2 และ fair_split เป็น True',
        },
        check: {
          en: 'Assert per_scout == 9 and reserve_rations == 2 and fair_split == True.',
          th: 'ตรวจสอบว่า per_scout == 9 and reserve_rations == 2 and fair_split == True',
        },
        learn: {
          en: 'Floor division (//) computes integer quotas while modulo (%) preserves surplus units without float rounding errors.',
          th: 'การหารปัดเศษลง (//) ให้จำนวนเต็มของโควตาต่อคน และมอดุโล (%) เก็บเศษคงเหลือที่แท้จริงโดยไม่มีความคลาดเคลื่อนจากทศนิยม',
        },
        hints: [
          {
            en: '47 // 5 gives 9 parcels per scout.',
            th: '47 // 5 ได้ผลลัพธ์ 9 ห่อต่อนักสำรวจหนึ่งคน',
          },
          {
            en: '47 % 5 gives 2 parcels left in reserve: (9 * 5) + 2 = 47.',
            th: '47 % 5 เหลือเศษ 2 ห่อเก็บไว้ในคลังสำรอง: (9 * 5) + 2 = 47',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'total_rations = 47; scout_count = 5' },
        { lineNum: 2, code: 'per_scout = total_rations // scout_count' },
        { lineNum: 3, code: 'reserve_rations = total_rations % scout_count' },
        { lineNum: 4, code: 'fair_split = (per_scout * scout_count + reserve_rations == total_rations)' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { total_rations: 47, scout_count: 5, fair_split: false },
          seal: { x: 10, y: 50, heading: 90, fuel: 100 },
        },
        {
          lineNum: 2,
          variables: { total_rations: 47, scout_count: 5, per_scout: 9, fair_split: false },
          seal: { x: 18, y: 50, heading: 90, fuel: 100 },
        },
        {
          lineNum: 3,
          variables: { total_rations: 47, scout_count: 5, per_scout: 9, reserve_rations: 2, fair_split: false },
          seal: { x: 26, y: 50, heading: 90, fuel: 100 },
        },
        {
          lineNum: 4,
          variables: { total_rations: 47, scout_count: 5, per_scout: 9, reserve_rations: 2, fair_split: true },
          seal: { x: 35, y: 50, heading: 90, fuel: 100 },
        },
      ],
      expectedOutcome: {
        finalVariables: { total_rations: 47, scout_count: 5, per_scout: 9, reserve_rations: 2, fair_split: true },
        passCondition: vars =>
          vars.per_scout === 9 && vars.reserve_rations === 2 && vars.fair_split === true,
        failMessage: {
          en: 'Incorrect parcel allocation. Check integer division and modulo calculations.',
          th: 'การแบ่งส่วนสัมภาระไม่ถูกต้อง ตรวจสอบการหารปัดเศษลงและการคำนวณมอดุโล',
        },
        passMessage: {
          en: 'Rations allocated! 9 parcels per scout with 2 in reserve.',
          th: 'จัดสรรเสบียงสำเร็จ! คนละ 9 ห่อ เหลือสำรอง 2 ห่ออย่างลงตัว',
        },
      },
      xpReward: 50,
    },
    {
      id: 'heat-q2-perimeter-patrol',
      questionNumber: 2,
      title: {
        en: 'Perimeter Beacon Boundary Loop',
        th: 'ลาดตระเวนแนวเสาสัญญาณรอบแคมป์',
      },
      category: 'coordinates',
      islandPlace: 'camp',
      task: {
        title: {
          en: 'Task 2: Patrol Camp Perimeter',
          th: 'ภารกิจที่ 2: ลาดตระเวนรอบรั้วแคมป์',
        },
        do: {
          en: 'Trace closed-circuit vector displacements visiting 4 boundary beacons and return to base.',
          th: 'ตามรอยการเปลี่ยนพิกัดเวกเตอร์เดินครบรอบเสาสัญญาณ 4 จุดแล้วกลับสู่จุดเริ่มต้น',
        },
        have: {
          en: 'Start at (10, 20); displacement legs [(20, 0), (0, 25), (-20, 0), (0, -25)].',
          th: 'เริ่มต้นที่พิกัด (10, 20) เดินทีละช่วง [(20, 0), (0, 25), (-20, 0), (0, -25)]',
        },
        doneWhen: {
          en: 'Pong returns to (10, 20) with perimeter_distance equal to 90 and circuit_closed is True.',
          th: 'ป๋องกลับมาที่ (10, 20) โดยได้ระยะทางรอบ perimeter_distance เท่ากับ 90 และ circuit_closed เป็น True',
        },
        check: {
          en: 'Assert pos_x == 10 and pos_y == 20 and perimeter_distance == 90 and circuit_closed == True.',
          th: 'ตรวจสอบว่า pos_x == 10 and pos_y == 20 and perimeter_distance == 90 and circuit_closed == True',
        },
        learn: {
          en: 'Closed vector paths have zero net displacement while accumulating positive scalar path distances.',
          th: 'เส้นทางเวกเตอร์แบบรูปปิดจะมีการกระจัดสุทธิเป็นศูนย์ แต่จะสะสมระยะทางสเกลาร์ตลอดเส้นทางเสมอ',
        },
        hints: [
          {
            en: 'East (+20, 0) -> North (0, +25) -> West (-20, 0) -> South (0, -25).',
            th: 'ทิศตะวันออก (+20, 0) -> ทิศเหนือ (0, +25) -> ทิศตะวันตก (-20, 0) -> ทิศใต้ (0, -25)',
          },
          {
            en: 'Perimeter sum = 20 + 25 + 20 + 25 = 90 units.',
            th: 'ผลบวกระยะทางรอบรูป = 20 + 25 + 20 + 25 = 90 หน่วย',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'pos_x, pos_y = 10, 20; perimeter_distance = 0' },
        { lineNum: 2, code: 'legs = [(20, 0), (0, 25), (-20, 0), (0, -25)]' },
        { lineNum: 3, code: 'for dx, dy in legs:' },
        { lineNum: 4, code: '    pos_x += dx; pos_y += dy' },
        { lineNum: 5, code: '    perimeter_distance += abs(dx) + abs(dy)' },
        { lineNum: 6, code: 'circuit_closed = (pos_x == 10 and pos_y == 20)' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { pos_x: 10, pos_y: 20, perimeter_distance: 0, circuit_closed: false },
          seal: { x: 10, y: 20, heading: 90, fuel: 100 },
        },
        {
          lineNum: 4,
          variables: { pos_x: 30, pos_y: 20, perimeter_distance: 20, circuit_closed: false },
          seal: { x: 30, y: 20, heading: 90, fuel: 95 },
        },
        {
          lineNum: 4,
          variables: { pos_x: 30, pos_y: 45, perimeter_distance: 45, circuit_closed: false },
          seal: { x: 30, y: 45, heading: 0, fuel: 90 },
        },
        {
          lineNum: 4,
          variables: { pos_x: 10, pos_y: 45, perimeter_distance: 65, circuit_closed: false },
          seal: { x: 10, y: 45, heading: 270, fuel: 85 },
        },
        {
          lineNum: 6,
          variables: { pos_x: 10, pos_y: 20, perimeter_distance: 90, circuit_closed: true },
          seal: { x: 10, y: 20, heading: 180, fuel: 80 },
        },
      ],
      expectedOutcome: {
        finalVariables: { pos_x: 10, pos_y: 20, perimeter_distance: 90, circuit_closed: true },
        passCondition: vars =>
          vars.pos_x === 10 && vars.pos_y === 20 && vars.perimeter_distance === 90 && vars.circuit_closed === true,
        failMessage: {
          en: 'Perimeter patrol did not close at origin (10, 20) with 90 distance.',
          th: 'การลาดตระเวนยังไม่กลับสู่จุดเริ่ม (10, 20) หรือระยะทางยังไม่ครบ 90 หน่วย',
        },
        passMessage: {
          en: 'Patrol complete! All 4 beacons verified over 90 perimeter units.',
          th: 'ลาดตระเวนครบถ้วน! ตรวจสอบเสาสัญญาณ 4 จุดครอบคลุมระยะทาง 90 หน่วย',
        },
      },
      xpReward: 55,
    },
    {
      id: 'heat-q3-canteen-tally',
      questionNumber: 3,
      title: {
        en: 'Supply Tent Water Flask Audit',
        th: 'ตรวจนับกระติกน้ำในเต็นท์สัมภาระ',
      },
      category: 'arrays',
      islandPlace: 'tent',
      task: {
        title: {
          en: 'Task 3: Filter Expedition Water Flasks',
          th: 'ภารกิจที่ 3: คัดเลือกกระติกน้ำประจำหน่วย',
        },
        do: {
          en: 'Audit 5 canteen capacities [750, 450, 1000, 300, 850] and sum the water volume of all flasks meeting the >= 500 mL threshold.',
          th: 'ตรวจความจุกระติกน้ำ 5 ใบ [750, 450, 1000, 300, 850] และรวมปริมาตรเฉพาะใบที่ผ่านเกณฑ์ >= 500 มล.',
        },
        have: {
          en: 'canteens = [750, 450, 1000, 300, 850] with minimum requirement 500 mL.',
          th: 'canteens = [750, 450, 1000, 300, 850] โดยมีเกณฑ์ขั้นต่ำ 500 มล.',
        },
        doneWhen: {
          en: 'qualified_water equals 2600 and approved_canteens equals 3.',
          th: 'qualified_water เท่ากับ 2600 และ approved_canteens เท่ากับ 3',
        },
        check: {
          en: 'Assert qualified_water == 2600 and approved_canteens == 3.',
          th: 'ตรวจสอบว่า qualified_water == 2600 and approved_canteens == 3',
        },
        learn: {
          en: 'Array filters combine conditional logic with accumulator variables during linear item scans.',
          th: 'การกรองอาร์เรย์ใช้การตรวจสอบเงื่อนไขร่วมกับตัวแปรสะสมค่าระหว่างการท่องตรวจข้อมูลทีละรายการ',
        },
        hints: [
          {
            en: 'Qualifying canteens: 750, 1000, and 850 mL (450 and 300 are skipped).',
            th: 'กระติกที่ผ่านเกณฑ์: 750, 1000 และ 850 มล. (ข้าม 450 และ 300)',
          },
          {
            en: 'Sum: 750 + 1000 + 850 = 2600 mL.',
            th: 'ผลรวม: 750 + 1000 + 850 = 2600 มล.',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'canteens = [750, 450, 1000, 300, 850]' },
        { lineNum: 2, code: 'qualified_water = 0; approved_canteens = 0' },
        { lineNum: 3, code: 'for cap in canteens:' },
        { lineNum: 4, code: '    if cap >= 500:' },
        { lineNum: 5, code: '        qualified_water += cap' },
        { lineNum: 6, code: '        approved_canteens += 1' },
      ],
      executionTrace: [
        {
          lineNum: 2,
          variables: { qualified_water: 0, approved_canteens: 0 },
          seal: { x: 50, y: 35, heading: 90, fuel: 80 },
        },
        {
          lineNum: 5,
          variables: { qualified_water: 750, approved_canteens: 1, cap: 750 },
          seal: { x: 55, y: 35, heading: 90, fuel: 80 },
        },
        {
          lineNum: 4,
          variables: { qualified_water: 750, approved_canteens: 1, cap: 450 },
          seal: { x: 60, y: 35, heading: 90, fuel: 80 },
        },
        {
          lineNum: 5,
          variables: { qualified_water: 1750, approved_canteens: 2, cap: 1000 },
          seal: { x: 65, y: 35, heading: 90, fuel: 80 },
        },
        {
          lineNum: 4,
          variables: { qualified_water: 1750, approved_canteens: 2, cap: 300 },
          seal: { x: 70, y: 35, heading: 90, fuel: 80 },
        },
        {
          lineNum: 6,
          variables: { qualified_water: 2600, approved_canteens: 3, cap: 850 },
          seal: { x: 75, y: 35, heading: 90, fuel: 80 },
        },
      ],
      expectedOutcome: {
        finalVariables: { qualified_water: 2600, approved_canteens: 3 },
        passCondition: vars =>
          vars.qualified_water === 2600 && vars.approved_canteens === 3,
        failMessage: {
          en: 'Canteen tally mismatch. Expected 2600 mL across 3 approved flasks.',
          th: 'ยอดรวมกระติกน้ำไม่ตรง ต้องได้ 2600 มล. จากกระติกที่ผ่านเกณฑ์ 3 ใบ',
        },
        passMessage: {
          en: 'Audit passed! 2600 mL potable water secured across 3 qualifying flasks.',
          th: 'ผ่านการตรวจนับ! ได้น้ำดื่มสะอาด 2600 มล. จากกระติก 3 ใบ',
        },
      },
      xpReward: 60,
    },
    {
      id: 'heat-q4-solar-bank-logic',
      questionNumber: 4,
      title: {
        en: 'Solar Battery Bank Failover',
        th: 'สวิตช์สำรองพลังงานโซลาร์เซลล์',
      },
      category: 'logic',
      islandPlace: 'tent',
      task: {
        title: {
          en: 'Task 4: Select Active Power Cell',
          th: 'ภารกิจที่ 4: สลับเซลล์พลังงานฉุกเฉิน',
        },
        do: {
          en: 'Check if primary battery power is below 40% and automatically switch power delivery to the auxiliary bank.',
          th: 'ตรวจสอบว่าแบตเตอรี่หลักต่ำกว่า 40% หรือไม่ และสั่งสลับไปดึงพลังงานจากแบตเตอรี่สำรองโดยอัตโนมัติ',
        },
        have: {
          en: 'primary_bank = 32% and auxiliary_bank = 85%.',
          th: 'primary_bank = 32% และ auxiliary_bank = 85%',
        },
        doneWhen: {
          en: 'active_source is "auxiliary", safe_power_level is 85, and system_ready is True.',
          th: 'active_source เป็น "auxiliary", safe_power_level เป็น 85 และ system_ready เป็น True',
        },
        check: {
          en: 'Assert active_source == "auxiliary" and safe_power_level == 85 and system_ready == True.',
          th: 'ตรวจสอบว่า active_source == "auxiliary" and safe_power_level == 85 and system_ready == True',
        },
        learn: {
          en: 'Conditional branching with guard thresholds provides fail-safe reliability in autonomous electronics.',
          th: 'การแยกสาขาเงื่อนไขพร้อมเกณฑ์ป้องกันช่วยสร้างความเชื่อถือได้และการทำงานอย่างปลอดภัยในอุปกรณ์อิเล็กทรอนิกส์',
        },
        hints: [
          {
            en: 'Since primary_bank (32) < 40, execution enters the else branch.',
            th: 'เนื่องจาก primary_bank (32) < 40 โปรแกรมจะเข้าสู่สาขา else',
          },
          {
            en: 'active_source receives "auxiliary" and safe_power_level is set to 85.',
            th: 'active_source จะได้รับค่า "auxiliary" และ safe_power_level จะถูกตั้งเป็น 85',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'primary_bank = 32; auxiliary_bank = 85' },
        { lineNum: 2, code: 'if primary_bank >= 40:' },
        { lineNum: 3, code: '    active_source = "primary"; safe_power_level = primary_bank' },
        { lineNum: 4, code: 'else:' },
        { lineNum: 5, code: '    active_source = "auxiliary"; safe_power_level = auxiliary_bank' },
        { lineNum: 6, code: 'system_ready = (safe_power_level >= 50)' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { primary_bank: 32, auxiliary_bank: 85, system_ready: false },
          seal: { x: 80, y: 35, heading: 90, fuel: 85 },
        },
        {
          lineNum: 2,
          variables: { primary_bank: 32, auxiliary_bank: 85, system_ready: false },
          seal: { x: 85, y: 35, heading: 90, fuel: 85 },
        },
        {
          lineNum: 5,
          variables: { primary_bank: 32, auxiliary_bank: 85, active_source: 'auxiliary', safe_power_level: 85 },
          seal: { x: 90, y: 36, heading: 90, fuel: 85 },
        },
        {
          lineNum: 6,
          variables: { primary_bank: 32, auxiliary_bank: 85, active_source: 'auxiliary', safe_power_level: 85, system_ready: true },
          seal: { x: 95, y: 38, heading: 90, fuel: 85 },
        },
      ],
      expectedOutcome: {
        finalVariables: { primary_bank: 32, auxiliary_bank: 85, active_source: 'auxiliary', safe_power_level: 85, system_ready: true },
        passCondition: vars =>
          vars.active_source === 'auxiliary' && vars.safe_power_level === 85 && vars.system_ready === true,
        failMessage: {
          en: 'Power failover failed. Expected auxiliary bank routing at 85% capacity.',
          th: 'การสลับแหล่งจ่ายไฟล้มเหลว ต้องเปลี่ยนไปใช้แบตเตอรี่สำรองที่ความจุ 85%',
        },
        passMessage: {
          en: 'Failover successful! Auxiliary solar bank engaged at 85% capacity.',
          th: 'สลับระบบสำเร็จ! แบตเตอรี่สำรองพร้อมทำงานที่ความจุ 85%',
        },
      },
      xpReward: 65,
    },
    {
      id: 'heat-q5-oasis-pump-while',
      questionNumber: 5,
      title: {
        en: 'Oasis Well Pumping While-Loop',
        th: 'สูบน้ำบ่อโอเอซิสด้วยลูปเงื่อนไข While',
      },
      category: 'loops',
      islandPlace: 'oasis',
      task: {
        title: {
          en: 'Task 5: Refill Expedition Cistern',
          th: 'ภารกิจที่ 5: เติมน้ำถังเก็บน้ำโอเอซิส',
        },
        do: {
          en: 'Run pumping cycles until cistern volume reaches or exceeds the target threshold of 120 liters.',
          th: 'เดินเครื่องสูบน้ำจนกว่าปริมาตรในถังเก็บน้ำจะถึงหรือเกินเป้าหมาย 120 ลิตร',
        },
        have: {
          en: 'Initial level cistern_level = 30 L, each pump cycle delivers 25 L.',
          th: 'ระดับน้ำเริ่มต้น cistern_level = 30 ลิตร การสูบแต่ละรอบเติมน้ำ 25 ลิตร',
        },
        doneWhen: {
          en: 'cycles_run equals 4, cistern_level equals 130, and cistern_full is True.',
          th: 'cycles_run เท่ากับ 4, cistern_level เท่ากับ 130 และ cistern_full เป็น True',
        },
        check: {
          en: 'Assert cycles_run == 4 and cistern_level >= 120 and cistern_full == True.',
          th: 'ตรวจสอบว่า cycles_run == 4 and cistern_level >= 120 and cistern_full == True',
        },
        learn: {
          en: 'While loops run as long as the invariant condition holds and safely terminate once the threshold goal is achieved.',
          th: 'ลูป while ทำงานตราบใดที่เงื่อนไขยังเป็นจริง และจะหยุดลงอย่างปลอดภัยเมื่อบรรลุเป้าหมายที่กำหนด',
        },
        hints: [
          {
            en: 'Step 1: 30 + 25 = 55, Step 2: 55 + 25 = 80, Step 3: 80 + 25 = 105, Step 4: 105 + 25 = 130.',
            th: 'รอบ 1: 30 + 25 = 55, รอบ 2: 55 + 25 = 80, รอบ 3: 80 + 25 = 105, รอบ 4: 105 + 25 = 130',
          },
          {
            en: 'At 130 L, condition 130 < 120 is False; loop stops after 4 cycles.',
            th: 'ที่ระดับ 130 ลิตร เงื่อนไข 130 < 120 เป็นเท็จ ลูปจึงหยุดทำงานหลังผ่านไป 4 รอบ',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'cistern_level = 30; cycles_run = 0' },
        { lineNum: 2, code: 'while cistern_level < 120:' },
        { lineNum: 3, code: '    cistern_level += 25' },
        { lineNum: 4, code: '    cycles_run += 1' },
        { lineNum: 5, code: 'cistern_full = (cistern_level >= 120)' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { cistern_level: 30, cycles_run: 0, cistern_full: false },
          seal: { x: 100, y: 38, heading: 90, fuel: 90 },
        },
        {
          lineNum: 4,
          variables: { cistern_level: 55, cycles_run: 1, cistern_full: false },
          seal: { x: 100, y: 38, heading: 90, fuel: 90 },
        },
        {
          lineNum: 4,
          variables: { cistern_level: 80, cycles_run: 2, cistern_full: false },
          seal: { x: 102, y: 38, heading: 90, fuel: 90 },
        },
        {
          lineNum: 4,
          variables: { cistern_level: 105, cycles_run: 3, cistern_full: false },
          seal: { x: 104, y: 38, heading: 90, fuel: 90 },
        },
        {
          lineNum: 4,
          variables: { cistern_level: 130, cycles_run: 4, cistern_full: false },
          seal: { x: 106, y: 38, heading: 90, fuel: 90 },
        },
        {
          lineNum: 5,
          variables: { cistern_level: 130, cycles_run: 4, cistern_full: true },
          seal: { x: 110, y: 38, heading: 90, fuel: 90 },
        },
      ],
      expectedOutcome: {
        finalVariables: { cistern_level: 130, cycles_run: 4, cistern_full: true },
        passCondition: vars =>
          vars.cycles_run === 4 && Number(vars.cistern_level) === 130 && vars.cistern_full === true,
        failMessage: {
          en: 'Pumping incomplete. Expected 4 cycles delivering 130 L to cistern.',
          th: 'การสูบน้ำยังไม่สมบูรณ์ ต้องทำงาน 4 รอบเพื่อเติมน้ำ 130 ลิตรเข้าถัง',
        },
        passMessage: {
          en: 'Cistern refilled! 130 L pumped over 4 cycles at the Oasis well.',
          th: 'เติมน้ำเต็มถังสำเร็จ! สูบน้ำ 130 ลิตรใน 4 รอบ ณ บ่อน้ำโอเอซิส',
        },
      },
      xpReward: 70,
    },
    {
      id: 'heat-q6-mirage-grid-scan',
      questionNumber: 6,
      title: {
        en: 'Mirage Sector 2D Grid Scan',
        th: 'สแกนพิกัดภาพลวงตาด้วยลูปซ้อนลูป',
      },
      category: 'nested-loops',
      islandPlace: 'oasis',
      task: {
        title: {
          en: 'Task 6: Detect Oasis Mirage Signatures',
          th: 'ภารกิจที่ 6: ตรวจจับสัญญาณภาพลวงตา',
        },
        do: {
          en: 'Scan a 3x3 sector matrix and count all cells where the coordinate sum (row + col) % 2 == 0.',
          th: 'สแกนตาราง 3x3 รอบโอเอซิสและนับจำนวนช่องที่มีผลบวกแถวและคอลัมน์เป็นเลขคู่',
        },
        have: {
          en: '3 rows (0..2) and 3 columns (0..2); total 9 coordinate cells.',
          th: '3 แถว (0..2) และ 3 คอลัมน์ (0..2) รวมทั้งสิ้น 9 ช่องพิกัด',
        },
        doneWhen: {
          en: 'signals_detected is 5 and total_scanned is 9.',
          th: 'signals_detected เป็น 5 และ total_scanned เป็น 9',
        },
        check: {
          en: 'Assert signals_detected == 5 and total_scanned == 9.',
          th: 'ตรวจสอบว่า signals_detected == 5 and total_scanned == 9',
        },
        learn: {
          en: 'Nested loops iterate over rows and columns to systematically analyze 2D spatial matrices.',
          th: 'ลูปซ้อนลูปช่วยท่องค้นตามแนวนอนและแนวตั้งเพื่อวิเคราะห์โครงสร้างพิกัด 2 มิติอย่างเป็นระบบ',
        },
        hints: [
          {
            en: 'Parity matches at (0,0), (0,2), (1,1), (2,0), and (2,2).',
            th: 'พิกัดที่ผลบวกเป็นเลขคู่: (0,0), (0,2), (1,1), (2,0) และ (2,2)',
          },
          {
            en: 'Total matching coordinates count is 5 out of 9 cells.',
            th: 'จำนวนพิกัดที่ตรงเงื่อนไขคือ 5 จากทั้งหมด 9 ช่อง',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'signals_detected = 0; total_scanned = 0' },
        { lineNum: 2, code: 'for r in range(3):' },
        { lineNum: 3, code: '    for c in range(3):' },
        { lineNum: 4, code: '        total_scanned += 1' },
        { lineNum: 5, code: '        if (r + c) % 2 == 0:' },
        { lineNum: 6, code: '            signals_detected += 1' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { signals_detected: 0, total_scanned: 0 },
          seal: { x: 110, y: 38, heading: 90, fuel: 85 },
        },
        {
          lineNum: 6,
          variables: { signals_detected: 1, total_scanned: 1, r: 0, c: 0 },
          seal: { x: 115, y: 38, heading: 90, fuel: 85 },
        },
        {
          lineNum: 6,
          variables: { signals_detected: 2, total_scanned: 3, r: 0, c: 2 },
          seal: { x: 120, y: 40, heading: 95, fuel: 85 },
        },
        {
          lineNum: 6,
          variables: { signals_detected: 3, total_scanned: 5, r: 1, c: 1 },
          seal: { x: 125, y: 42, heading: 100, fuel: 85 },
        },
        {
          lineNum: 6,
          variables: { signals_detected: 4, total_scanned: 7, r: 2, c: 0 },
          seal: { x: 130, y: 44, heading: 105, fuel: 85 },
        },
        {
          lineNum: 6,
          variables: { signals_detected: 5, total_scanned: 9, r: 2, c: 2 },
          seal: { x: 135, y: 45, heading: 110, fuel: 85 },
        },
      ],
      expectedOutcome: {
        finalVariables: { signals_detected: 5, total_scanned: 9 },
        passCondition: vars =>
          vars.signals_detected === 5 && vars.total_scanned === 9,
        failMessage: {
          en: 'Mirage scan error. Expected 5 detected signals across 9 cells.',
          th: 'ผลการสแกนภาพลวงตาไม่ถูกต้อง ต้องตรวจพบ 5 สัญญาณจาก 9 ช่อง',
        },
        passMessage: {
          en: 'Scan complete! 5 genuine oasis mirage waypoints identified.',
          th: 'สแกนครบถ้วน! ระบุพิกัดจุดนำทางโอเอซิสที่แท้จริงได้ 5 จุด',
        },
      },
      xpReward: 75,
    },
    {
      id: 'heat-q7-compass-cipher',
      questionNumber: 7,
      title: {
        en: 'Nana’s Compass Token Decryption',
        th: 'ถอดรหัสทิศทางเข็มทิศช่างนานะ',
      },
      category: 'strings',
      islandPlace: 'workshop',
      task: {
        title: {
          en: 'Task 7: Reverse Compass Waypoint',
          th: 'ภารกิจที่ 7: ถอดรหัสคำสั่งทิศทางกลับด้าน',
        },
        do: {
          en: 'Reverse the encoded telemetry string "KCOL-TSAE-HTRON" and extract the core waypoint direction.',
          th: 'กลับทิศทางสตริง "KCOL-TSAE-HTRON" และดึงรหัสทิศทางนำทางออกมา',
        },
        have: {
          en: 'raw_cipher = "KCOL-TSAE-HTRON".',
          th: 'raw_cipher = "KCOL-TSAE-HTRON"',
        },
        doneWhen: {
          en: 'unwrapped is "NORTH-EAST-LOCK", heading_code is "EAST", and nav_unlocked is True.',
          th: 'unwrapped เป็น "NORTH-EAST-LOCK", heading_code เป็น "EAST" และ nav_unlocked เป็น True',
        },
        check: {
          en: 'Assert unwrapped == "NORTH-EAST-LOCK" and heading_code == "EAST" and nav_unlocked == True.',
          th: 'ตรวจสอบว่า unwrapped == "NORTH-EAST-LOCK" and heading_code == "EAST" and nav_unlocked == True',
        },
        learn: {
          en: 'String slicing [::-1] and substring splitting isolate structured telemetry tokens.',
          th: 'การกลับสตริงด้วย slicing [::-1] และการแยกส่วนสตริงช่วยถอดข้อมูลนำทางออกมาอย่างถูกต้อง',
        },
        hints: [
          {
            en: 'Reversing "KCOL-TSAE-HTRON" produces "NORTH-EAST-LOCK".',
            th: 'การกลับสตริง "KCOL-TSAE-HTRON" จะได้ "NORTH-EAST-LOCK"',
          },
          {
            en: 'Splitting by "-" yields ["NORTH", "EAST", "LOCK"]; index 1 is "EAST".',
            th: 'แยกด้วย "-" จะได้ ["NORTH", "EAST", "LOCK"] โดยดัชนีที่ 1 คือ "EAST"',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'raw_cipher = "KCOL-TSAE-HTRON"' },
        { lineNum: 2, code: 'unwrapped = raw_cipher[::-1]' },
        { lineNum: 3, code: 'tokens = unwrapped.split("-")' },
        { lineNum: 4, code: 'heading_code = tokens[1]' },
        { lineNum: 5, code: 'nav_unlocked = (heading_code == "EAST")' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { raw_cipher: 'KCOL-TSAE-HTRON', nav_unlocked: false },
          seal: { x: 140, y: 50, heading: 90, fuel: 80 },
        },
        {
          lineNum: 2,
          variables: { raw_cipher: 'KCOL-TSAE-HTRON', unwrapped: 'NORTH-EAST-LOCK', nav_unlocked: false },
          seal: { x: 145, y: 50, heading: 90, fuel: 80 },
        },
        {
          lineNum: 3,
          variables: { unwrapped: 'NORTH-EAST-LOCK', tokens: 'NORTH,EAST,LOCK', nav_unlocked: false },
          seal: { x: 150, y: 50, heading: 90, fuel: 80 },
        },
        {
          lineNum: 4,
          variables: { unwrapped: 'NORTH-EAST-LOCK', heading_code: 'EAST', nav_unlocked: false },
          seal: { x: 155, y: 50, heading: 90, fuel: 80 },
        },
        {
          lineNum: 5,
          variables: { unwrapped: 'NORTH-EAST-LOCK', heading_code: 'EAST', nav_unlocked: true },
          seal: { x: 160, y: 50, heading: 90, fuel: 80 },
        },
      ],
      expectedOutcome: {
        finalVariables: { unwrapped: 'NORTH-EAST-LOCK', heading_code: 'EAST', nav_unlocked: true },
        passCondition: vars =>
          vars.unwrapped === 'NORTH-EAST-LOCK' && vars.heading_code === 'EAST' && vars.nav_unlocked === true,
        failMessage: {
          en: 'Cipher decryption mismatch. Expected heading code EAST.',
          th: 'การถอดรหัสไม่ถูกต้อง ต้องได้รหัสทิศทาง EAST',
        },
        passMessage: {
          en: 'Decryption verified! Heading code EAST confirmed at Nana’s workshop.',
          th: 'ถอดรหัสสำเร็จ! ยืนยันรหัสทิศทาง EAST ณ เวิร์กช็อปช่างนานะ',
        },
      },
      xpReward: 80,
    },
    {
      id: 'heat-q8-gear-ratio-match',
      questionNumber: 8,
      title: {
        en: 'Sand Runner Gear Ratio Selection',
        th: 'จับคู่ทดเกียร์เรือทราย',
      },
      category: 'math-functions',
      islandPlace: 'workshop',
      task: {
        title: {
          en: 'Task 8: Select Optimum Drive Gear',
          th: 'ภารกิจที่ 8: เลือกเกียร์ขับแรงบิดสูงสุด',
        },
        do: {
          en: 'Evaluate cog teeth [24, 36, 48] against pinion teeth 12 to find the maximum torque gear ratio.',
          th: 'คำนวณอัตราทดฟันเฟือง [24, 36, 48] เทียบกับเฟืองตาม 12 เพื่อหาอัตราทดแรงบิดสูงสุด',
        },
        have: {
          en: 'cogs = [24, 36, 48] and pinion = 12.',
          th: 'cogs = [24, 36, 48] และ pinion = 12',
        },
        doneWhen: {
          en: 'max_ratio is 4.0 and best_cog is 48.',
          th: 'max_ratio เป็น 4.0 และ best_cog เป็น 48',
        },
        check: {
          en: 'Assert max_ratio == 4.0 and best_cog == 48.',
          th: 'ตรวจสอบว่า max_ratio == 4.0 and best_cog == 48',
        },
        learn: {
          en: 'Linear maximization tracks both extreme values and their corresponding configuration parameters.',
          th: 'การค้นหาค่าสูงสุดแบบเส้นตรงจะบันทึกทั้งค่าคำนวณสูงสุดและค่าพารามิเตอร์ที่ให้ค่านั้น',
        },
        hints: [
          {
            en: '24 / 12 = 2.0; 36 / 12 = 3.0; 48 / 12 = 4.0.',
            th: '24 / 12 = 2.0; 36 / 12 = 3.0; 48 / 12 = 4.0',
          },
          {
            en: 'The maximum ratio is 4.0, provided by cog 48.',
            th: 'อัตราทดสูงสุดคือ 4.0 ซึ่งได้จากเฟือง 48 ฟัน',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'cogs = [24, 36, 48]; pinion = 12' },
        { lineNum: 2, code: 'max_ratio = 0.0; best_cog = 0' },
        { lineNum: 3, code: 'for cog in cogs:' },
        { lineNum: 4, code: '    ratio = cog / pinion' },
        { lineNum: 5, code: '    if ratio > max_ratio:' },
        { lineNum: 6, code: '        max_ratio = ratio; best_cog = cog' },
      ],
      executionTrace: [
        {
          lineNum: 2,
          variables: { max_ratio: 0, best_cog: 0 },
          seal: { x: 160, y: 50, heading: 90, fuel: 75 },
        },
        {
          lineNum: 6,
          variables: { max_ratio: 2, best_cog: 24, ratio: 2 },
          seal: { x: 165, y: 52, heading: 90, fuel: 75 },
        },
        {
          lineNum: 6,
          variables: { max_ratio: 3, best_cog: 36, ratio: 3 },
          seal: { x: 170, y: 54, heading: 90, fuel: 75 },
        },
        {
          lineNum: 6,
          variables: { max_ratio: 4, best_cog: 48, ratio: 4 },
          seal: { x: 175, y: 56, heading: 90, fuel: 75 },
        },
      ],
      expectedOutcome: {
        finalVariables: { max_ratio: 4, best_cog: 48 },
        passCondition: vars =>
          Number(vars.max_ratio) === 4 && vars.best_cog === 48,
        failMessage: {
          en: 'Gear optimization mismatch. Expected ratio 4.0 with cog 48.',
          th: 'การเลือกเกียร์ไม่ถูกต้อง ต้องได้อัตราทด 4.0 จากเฟือง 48',
        },
        passMessage: {
          en: 'Gear calibrated! Max torque ratio 4.0 selected for dunes.',
          th: 'ปรับแต่งเกียร์สำเร็จ! เลือกอัตราทดแรงบิดสูงสุด 4.0 พร้อมลุยเนินทราย',
        },
      },
      xpReward: 85,
    },
    {
      id: 'heat-q9-rudder-clamp',
      questionNumber: 9,
      title: {
        en: 'Sand-Boat Rudder Deviation Clamp',
        th: 'ควบคุมหางเสือเรือทรายให้อยู่ในกรอบปลอดภัย',
      },
      category: 'search',
      islandPlace: 'yard',
      task: {
        title: {
          en: 'Task 9: Clamp Rudder Deflection Angles',
          th: 'ภารกิจที่ 9: ปรับมุมเลี้ยวหางเสือให้อยู่ในกรอบ',
        },
        do: {
          en: 'Clamp 5 steering deflection angles [-45, 15, 38, -10, 52] to safe limits [-30, 30] and count excessive deviations.',
          th: 'ปรับมุมเลี้ยวหางเสือ 5 ค่า [-45, 15, 38, -10, 52] ให้อยู่ในกรอบปลอดภัย [-30, 30] พร้อมนับจำนวนครั้งที่ค่าเกินขอบเขต',
        },
        have: {
          en: 'angles = [-45, 15, 38, -10, 52] with safe operating bounds [-30, 30].',
          th: 'angles = [-45, 15, 38, -10, 52] โดยมีกรอบปลอดภัย [-30, 30]',
        },
        doneWhen: {
          en: 'clamped_count is 5 and violations is 3.',
          th: 'clamped_count เป็น 5 และ violations เป็น 3',
        },
        check: {
          en: 'Assert clamped_count == 5 and violations == 3.',
          th: 'ตรวจสอบว่า clamped_count == 5 and violations == 3',
        },
        learn: {
          en: 'Range clamping protects mechanical actuators from destructive excessive excursions.',
          th: 'การจำกัดช่วงมุมเลี้ยวช่วยป้องกันความเสียหายเชิงกลของหางเสือจากแรงกระชากที่เกินขีดจำกัด',
        },
        hints: [
          {
            en: '-45 clamped to -30 (violation 1), 38 clamped to 30 (violation 2), 52 clamped to 30 (violation 3).',
            th: '-45 ปรับเป็น -30 (เกินเกณฑ์ 1), 38 ปรับเป็น 30 (เกินเกณฑ์ 2), 52 ปรับเป็น 30 (เกินเกณฑ์ 3)',
          },
          {
            en: '15 and -10 remain unchanged within safe boundaries.',
            th: '15 และ -10 ไม่เปลี่ยนแปลงเนื่องจากอยู่ในกรอบปลอดภัยอยู่แล้ว',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'angles = [-45, 15, 38, -10, 52]' },
        { lineNum: 2, code: 'clamped = []; violations = 0' },
        { lineNum: 3, code: 'for a in angles:' },
        { lineNum: 4, code: '    val = max(-30, min(30, a))' },
        { lineNum: 5, code: '    if val != a: violations += 1' },
        { lineNum: 6, code: '    clamped.append(val)' },
        { lineNum: 7, code: 'clamped_count = len(clamped)' },
      ],
      executionTrace: [
        {
          lineNum: 2,
          variables: { clamped_count: 0, violations: 0 },
          seal: { x: 180, y: 55, heading: 90, fuel: 70 },
        },
        {
          lineNum: 6,
          variables: { clamped_count: 1, violations: 1, val: -30 },
          seal: { x: 182, y: 54, heading: 60, fuel: 70 },
        },
        {
          lineNum: 6,
          variables: { clamped_count: 2, violations: 1, val: 15 },
          seal: { x: 184, y: 55, heading: 105, fuel: 70 },
        },
        {
          lineNum: 6,
          variables: { clamped_count: 3, violations: 2, val: 30 },
          seal: { x: 186, y: 56, heading: 120, fuel: 70 },
        },
        {
          lineNum: 6,
          variables: { clamped_count: 4, violations: 2, val: -10 },
          seal: { x: 188, y: 55, heading: 80, fuel: 70 },
        },
        {
          lineNum: 7,
          variables: { clamped_count: 5, violations: 3, val: 30 },
          seal: { x: 190, y: 55, heading: 90, fuel: 70 },
        },
      ],
      expectedOutcome: {
        finalVariables: { clamped_count: 5, violations: 3 },
        passCondition: vars =>
          vars.clamped_count === 5 && vars.violations === 3,
        failMessage: {
          en: 'Rudder clamping mismatch. Expected 3 safety violations clamped.',
          th: 'การปรับมุมหางเสือไม่ถูกต้อง ต้องตรวจพบและปรับมุมเกินเกณฑ์ 3 ครั้ง',
        },
        passMessage: {
          en: 'Steering stabilized! 3 excursions clamped into safe limits.',
          th: 'ระบบเลี้ยวเสถียรแล้ว! ปรับมุมที่เกินขอบเขต 3 จุดให้อยู่ในกรอบปลอดภัย',
        },
      },
      xpReward: 90,
    },
    {
      id: 'heat-q10-beacon-ignition',
      questionNumber: 10,
      title: {
        en: 'Citadel Solstice Beacon Ignition',
        th: 'จุดสัญญาณคบเพลิงซิทาเดลรับแสงอาทิตย์',
      },
      category: 'orchestration',
      islandPlace: 'citadel',
      task: {
        title: {
          en: 'Task 10: Citadel Solstice Handshake',
          th: 'ภารกิจที่ 10: ประสานขั้นตอนจุดคบเพลิงซิทาเดล',
        },
        do: {
          en: 'Execute 3-stage ignition handshake: calibrate crystal lens (step 1), focus solar mirror (step 2), and spark beacon fire (step 3).',
          th: 'สั่งการขั้นตอนจุดสัญญาณ 3 ขั้น: ปรับเลนส์คริสตัล (ขั้นที่ 1), เล็งแนวกระจกสะท้อน (ขั้นที่ 2), และจุดประกายไฟคบเพลิง (ขั้นที่ 3)',
        },
        have: {
          en: 'lens_ready = False, mirror_focused = False, beacon_sparked = False.',
          th: 'lens_ready = False, mirror_focused = False, beacon_sparked = False',
        },
        doneWhen: {
          en: 'All 3 systems report True and solstice_ignited evaluates to True.',
          th: 'ทั้ง 3 ระบบรายงานสถานะ True และ solstice_ignited เป็น True',
        },
        check: {
          en: 'Assert lens_ready and mirror_focused and beacon_sparked and solstice_ignited.',
          th: 'ตรวจสอบว่า lens_ready and mirror_focused and beacon_sparked and solstice_ignited',
        },
        learn: {
          en: 'Sequential prerequisite validation guarantees that critical activation sequences only proceed after safety invariants hold.',
          th: 'การตรวจสอบเงื่อนไขตามลำดับช่วยรับประกันว่าระบบสำคัญจะทำงานเมื่อระบบทุกส่วนมีความปลอดภัยจริงเท่านั้น',
        },
        hints: [
          {
            en: 'Stage "lens" activates lens_ready.',
            th: 'ขั้นตอน "lens" เปิดใช้งาน lens_ready',
          },
          {
            en: 'Stage "mirror" activates mirror_focused only if lens_ready is True.',
            th: 'ขั้นตอน "mirror" เปิดใช้งาน mirror_focused เมื่อ lens_ready เป็น True แล้วเท่านั้น',
          },
          {
            en: 'Stage "spark" activates beacon_sparked and sets solstice_ignited.',
            th: 'ขั้นตอน "spark" สั่งจุดคบเพลิงและตั้งค่า solstice_ignited ให้เสร็จสมบูรณ์',
          },
        ],
      },
      traceCode: [
        { lineNum: 1, code: 'lens_ready = False; mirror_focused = False; beacon_sparked = False' },
        { lineNum: 2, code: 'stages = ["lens", "mirror", "spark"]' },
        { lineNum: 3, code: 'for s in stages:' },
        { lineNum: 4, code: '    if s == "lens": lens_ready = True' },
        { lineNum: 5, code: '    elif s == "mirror" and lens_ready: mirror_focused = True' },
        { lineNum: 6, code: '    elif s == "spark" and mirror_focused: beacon_sparked = True' },
        { lineNum: 7, code: 'solstice_ignited = (lens_ready and mirror_focused and beacon_sparked)' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { lens_ready: false, mirror_focused: false, beacon_sparked: false, solstice_ignited: false },
          seal: { x: 190, y: 55, heading: 90, fuel: 65 },
        },
        {
          lineNum: 4,
          variables: { lens_ready: true, mirror_focused: false, beacon_sparked: false, s: 'lens' },
          seal: { x: 195, y: 65, heading: 120, fuel: 60 },
        },
        {
          lineNum: 5,
          variables: { lens_ready: true, mirror_focused: true, beacon_sparked: false, s: 'mirror' },
          seal: { x: 200, y: 75, heading: 150, fuel: 55 },
        },
        {
          lineNum: 6,
          variables: { lens_ready: true, mirror_focused: true, beacon_sparked: true, s: 'spark' },
          seal: { x: 205, y: 85, heading: 180, fuel: 50 },
        },
        {
          lineNum: 7,
          variables: { lens_ready: true, mirror_focused: true, beacon_sparked: true, solstice_ignited: true },
          seal: { x: 210, y: 85, heading: 0, fuel: 50 },
        },
      ],
      expectedOutcome: {
        finalVariables: {
          lens_ready: true,
          mirror_focused: true,
          beacon_sparked: true,
          solstice_ignited: true,
        },
        passCondition: vars =>
          vars.lens_ready === true &&
          vars.mirror_focused === true &&
          vars.beacon_sparked === true &&
          vars.solstice_ignited === true,
        failMessage: {
          en: 'Ignition handshake interrupted. Check sequential activation logic.',
          th: 'การประสานจุดสัญญาณคบเพลิงขัดข้อง ตรวจสอบลำดับการสั่งงาน',
        },
        passMessage: {
          en: 'Solstice Beacon Ignited! Pong has completed the Desert Scouting Expedition!',
          th: 'จุดคบเพลิงซิทาเดลสำเร็จ! ป๋องพิชิตภารกิจการลาดตระเวนทะเลทรายอย่างสมบูรณ์แบบ!',
        },
      },
      xpReward: 100,
    },
  ],
};

export const HKICO_AVAILABLE_PAPERS: readonly HkicoExamPaper[] = [
  hkico2024FinalPaper,
  hkico2024HeatPaper,
];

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
