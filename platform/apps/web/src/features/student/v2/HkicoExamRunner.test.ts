import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  HkicoExamRunner,
  type HkicoExamPaper,
} from './HkicoExamRunner';
import { ExpeditionMapModal } from './ExpeditionMapModal';
import { PracticeEntry } from './PracticeEntry';
import {
  hkico2024FinalPaper,
  hkico2024HeatPaper,
  HKICO_AVAILABLE_PAPERS,
  ISLAND_PLACES,
  evaluateStageStars,
  getUnlockedMilestones,
  isStageUnlocked,
  calculateExpeditionSummary,
  loadExpeditionProgress,
  saveExpeditionProgress,
  EXPEDITION_MILESTONES,
} from './hkicoExamData';

const mockExamPaper: HkicoExamPaper = {
  id: 'hkico-2024-final',
  year: 2024,
  season: { en: 'Final Round', th: 'รอบชิงชนะเลิศ' },
  title: {
    en: 'HKICO 2024: Sand Seal Expedition',
    th: 'HKICO 2024: การสำรวจของแมวน้ำทราย',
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
      title: { en: 'Dune Drift Tracking', th: 'ตามรอยการเลื่อนของเนินทราย' },
      category: 'coordinates',
      task: {
        title: { en: 'Task 1: Track the Drift', th: 'ภารกิจที่ 1: ตามรอยการเคลื่อนที่' },
        do: {
          en: 'Calculate the Sand Seal final position after 3 drift steps.',
          th: 'คำนวณตำแหน่งสุดท้ายของแมวน้ำทรายหลังเลื่อนไปข้างหน้า 3 ก้าว',
        },
        have: {
          en: 'Initial coordinates (10, 50) and step vector dx=10, dy=-5.',
          th: 'พิกัดเริ่มต้น (10, 50) และเวกเตอร์ก้าวเดิน dx=10, dy=-5',
        },
        doneWhen: {
          en: 'Final coordinate variable matches (40, 35).',
          th: 'ตัวแปรพิกัดสุดท้ายตรงกับ (40, 35)',
        },
        check: {
          en: 'Assert seal_x == 40 and seal_y == 35.',
          th: 'ตรวจสอบว่า seal_x == 40 และ seal_y == 35',
        },
        learn: {
          en: 'Linear displacement accumulates as sum of step vectors.',
          th: 'การกระจัดเชิงเส้นสะสมเป็นผลบวกของเวกเตอร์การเคลื่อนที่ในแต่ละก้าว',
        },
      },
      traceCode: [
        { lineNum: 1, code: 'seal_x, seal_y = 10, 50' },
        { lineNum: 2, code: 'for step in range(3):' },
        { lineNum: 3, code: '    seal_x += 10; seal_y -= 5' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { seal_x: 10, seal_y: 50, step: 0 },
          seal: { x: 10, y: 50, heading: 90, fuel: 100 },
        },
        {
          lineNum: 3,
          variables: { seal_x: 20, seal_y: 45, step: 1 },
          seal: { x: 20, y: 45, heading: 90, fuel: 90 },
        },
        {
          lineNum: 3,
          variables: { seal_x: 30, seal_y: 40, step: 2 },
          seal: { x: 30, y: 40, heading: 90, fuel: 80 },
        },
        {
          lineNum: 3,
          variables: { seal_x: 40, seal_y: 35, step: 3 },
          seal: { x: 40, y: 35, heading: 90, fuel: 70 },
        },
      ],
      expectedOutcome: {
        finalVariables: { seal_x: 40, seal_y: 35 },
        passCondition: vars => vars.seal_x === 40 && vars.seal_y === 35,
        failMessage: {
          en: 'Coordinates did not reach (40, 35).',
          th: 'พิกัดยังไปไม่ถึง (40, 35)',
        },
        passMessage: {
          en: 'Sand Seal reached the first dune ridge accurately!',
          th: 'แมวน้ำทรายถึงสันเนินแรกได้อย่างแม่นยำ!',
        },
      },
      xpReward: 50,
    },
    {
      id: 'q2-oasis-arrival',
      questionNumber: 2,
      title: { en: 'Oasis Arrival & Fuel', th: 'ถึงโอเอซิสและการประหยัดพลังงาน' },
      category: 'loops',
      task: {
        title: { en: 'Task 2: Reach Oasis', th: 'ภารกิจที่ 2: มุ่งสู่โอเอซิส' },
        do: {
          en: 'Navigate from ridge to Oasis without depleting fuel.',
          th: 'เดินทางจากสันเนินทรายไปยังโอเอซิสโดยไม่ให้พลังงานหมด',
        },
        have: {
          en: 'Oasis at (100, 40) and fuel threshold >= 40.',
          th: 'โอเอซิสอยู่ที่พิกัด (100, 40) และพลังงานขั้นต่ำ >= 40',
        },
        doneWhen: {
          en: 'Coordinates reach Oasis with sufficient fuel.',
          th: 'พิกัดถึงโอเอซิสโดยยังมีพลังงานเพียงพอ',
        },
        check: {
          en: 'Assert seal_x == 100 and fuel >= 40.',
          th: 'ตรวจสอบว่า seal_x == 100 และ fuel >= 40',
        },
        learn: {
          en: 'Cost per step must be bounded to preserve resource reserves.',
          th: 'ค่าใช้จ่ายต่อก้าวต้องถูกควบคุมเพื่อรักษาพลังงานสำรอง',
        },
      },
      traceCode: [
        { lineNum: 1, code: 'while seal_x < 100:' },
        { lineNum: 2, code: '    seal_x += 20; fuel -= 10' },
      ],
      executionTrace: [
        {
          lineNum: 1,
          variables: { seal_x: 40, fuel: 70 },
          seal: { x: 40, y: 35, heading: 90, fuel: 70 },
        },
        {
          lineNum: 2,
          variables: { seal_x: 100, fuel: 40 },
          seal: { x: 100, y: 40, heading: 90, fuel: 40 },
        },
      ],
      expectedOutcome: {
        finalVariables: { seal_x: 100, fuel: 40 },
        passCondition: vars => vars.seal_x === 100 && (Number(vars.fuel) || 0) >= 40,
        failMessage: {
          en: 'Fuel depleted or failed to reach Oasis.',
          th: 'พลังงานหมดหรือไปไม่ถึงโอเอซิส',
        },
        passMessage: {
          en: 'Sully refueled at the Oasis safely!',
          th: 'ซัลลี่เติมพลังงานที่โอเอซิสอย่างปลอดภัย!',
        },
      },
      xpReward: 60,
    },
  ],
};

describe('HkicoExamRunner component integration', () => {
  it('renders exam paper top bar, curriculum badge, and question steps', () => {
    const htmlTh = renderToStaticMarkup(
      createElement(HkicoExamRunner, {
        paper: mockExamPaper,
        locale: 'th',
      })
    );

    // Curriculum badge & Paper title
    expect(htmlTh).toContain('HKICO 2024');
    expect(htmlTh).toContain('HKICO 2024: การสำรวจของแมวน้ำทราย');

    // Stepper node labels
    expect(htmlTh).toContain('ข้อ 1: ตามรอยการเลื่อนของเนินทราย');
    expect(htmlTh).toContain('ข้อ 2: ถึงโอเอซิสและการประหยัดพลังงาน');

    // Primary action button
    expect(htmlTh).toContain('ทบทวนตัวอย่างการทำงาน');

    const htmlEn = renderToStaticMarkup(
      createElement(HkicoExamRunner, {
        paper: mockExamPaper,
        locale: 'en',
      })
    );

    expect(htmlEn).toContain('HKICO 2024: Sand Seal Expedition');
    expect(htmlEn).toContain('Q1: Dune Drift Tracking');
    expect(htmlEn).toContain('Review reference trace');
  });

  it('labels default content as authored trace practice, never an authentic past paper', () => {
    const html = renderToStaticMarkup(
      createElement(HkicoExamRunner, { locale: 'th' })
    );

    // Should include all 4 questions from hkico2024FinalPaper
    expect(html).toContain('แมวน้ำทราย: แบบฝึกอ่านโค้ดที่แต่งขึ้น');
    expect(html).not.toContain('HKICO 2024');
    expect(html).toContain('ไม่ให้ XP');
    expect(html).toContain('ข้อ 1: ตามรอยการเลื่อนของเนินทราย');
    expect(html).toContain('ข้อ 2: มุ่งสู่โอเอซิสและการวางแผนทรัพยากร');
    expect(html).toContain('ข้อ 3: นำทางหลบหลุมทรายดูดอันตราย');
    expect(html).toContain('ข้อ 4: สปรินต์สุดท้ายสู่ลานต่อเรือทราย');
  });

  it('renders 5-part mission card for the active question', () => {
    const html = renderToStaticMarkup(
      createElement(HkicoExamRunner, {
        paper: mockExamPaper,
        locale: 'th',
      })
    );

    expect(html).toContain('สิ่งที่ต้องทำ (Do)');
    expect(html).toContain('คำนวณตำแหน่งสุดท้ายของแมวน้ำทรายหลังเลื่อนไปข้างหน้า 3 ก้าว');
    expect(html).toContain('สิ่งที่ต้องมี (Have)');
    expect(html).toContain('เสร็จเมื่อ (Done When)');
    expect(html).toContain('การตรวจสอบ (Check)');
    expect(html).toContain('สิ่งที่ได้เรียนรู้ (Learn)');
    expect(html).toContain('การกระจัดเชิงเส้นสะสมเป็นผลบวกของเวกเตอร์');
  });

  it('renders 2.5D Sand Seal stage with SVG terrain, waypoints, trail, and sprite', () => {
    const html = renderToStaticMarkup(
      createElement(HkicoExamRunner, {
        paper: mockExamPaper,
        locale: 'th',
      })
    );

    // SVG stage container & map
    expect(html).toContain('sand-seal-stage-canvas');
    expect(html).toContain('desert-svg-map');

    // 2.5D Waypoints with pulse and elevation across all 10 stages
    expect(html).toContain('Camp');
    expect(html).toContain('Oasis');
    expect(html).toContain('Yard');
    expect(html).toContain('Sand Trap');
    expect(html).toContain('Cargo');
    expect(html).toContain('Solar Grid');
    expect(html).toContain('Runes');
    expect(html).toContain('Storm Pass');
    expect(html).toContain('Sluice Gate');
    expect(html).toContain('Citadel');
    expect(html).toContain('waypoint-pulse-ring');
    expect(html).toContain('oasis-ripple');

    // Sand Seal sprite and motion wake
    expect(html).toContain('sand-seal-sprite');
    expect(html).toContain('sand-wake-arc');

    // Compass Rose HUD Widget
    expect(html).toContain('compass-widget');
    expect(html).toContain('compass-needle');
  });

  it('renders topbar map button for toggling expedition progress map', () => {
    const htmlTh = renderToStaticMarkup(
      createElement(HkicoExamRunner, {
        paper: mockExamPaper,
        locale: 'th',
      })
    );
    expect(htmlTh).toContain('topbar-btn-map');
    expect(htmlTh).toContain('แผนที่การเดินทางและเหรียญรางวัล');
    expect(htmlTh).toContain('แผนที่');

    const htmlEn = renderToStaticMarkup(
      createElement(HkicoExamRunner, {
        paper: mockExamPaper,
        locale: 'en',
      })
    );
    expect(htmlEn).toContain('Expedition Map &amp; Milestones');
    expect(htmlEn).toContain('Map');
  });

  it('renders ExpeditionMapModal with KPI stats, milestone badges, and 10 stage cards', () => {
    const modalHtmlTh = renderToStaticMarkup(
      createElement(ExpeditionMapModal, {
        isOpen: true,
        onClose: () => {},
        locale: 'th',
        paper: hkico2024FinalPaper,
        currentStageIndex: 1,
        completedStages: ['q1-coord-drift'],
        stageStars: { 'q1-coord-drift': 3 },
        onSelectStage: () => {},
      })
    );

    // Modal title & subtitle
    expect(modalHtmlTh).toContain('แผนที่การสำรวจทะเลทรายและบันทึกเหรียญรางวัล');
    expect(modalHtmlTh).toContain('แบบฝึกแต่งขึ้น');
    expect(modalHtmlTh).not.toContain('HKICO 2024');

    // KPI stats bar (1 / 10 stages, 3 / 30 stars, 0 / 5 milestones, 50 XP)
    expect(modalHtmlTh).toContain('ตัวอย่างที่ทบทวน');
    expect(modalHtmlTh).toContain('ดาวที่ได้รับ');
    expect(modalHtmlTh).toContain('เหรียญตรา');
    expect(modalHtmlTh).toContain('XP ที่ได้รับ: ไม่มี');

    // 5 Milestones rendered
    expect(modalHtmlTh).toContain('ผู้ข้ามสันเนินทราย');
    expect(modalHtmlTh).toContain('ผู้นำทางทะเลทราย');
    expect(modalHtmlTh).toContain('วิศวกรเรือทราย');
    expect(modalHtmlTh).toContain('นักถอดรหัสศิลาโบราณ');
    expect(modalHtmlTh).toContain('กัปตันแห่งซิทาเดล');

    // 10 Stage cards
    expect(modalHtmlTh).toContain('ด่านที่ 1');
    expect(modalHtmlTh).toContain('ด่านที่ 10');
    expect(modalHtmlTh).toContain('ตามรอยการเลื่อนของเนินทราย');
    expect(modalHtmlTh).toContain('อัลกอริทึมเชื่อมต่อท่าเทียบเรือซิทาเดลแห่งดวงตะวัน');

    // Stage 1 is completed -> Replay button
    expect(modalHtmlTh).toContain('ทบทวนภารกิจ');
    // Stage 2 is unlocked (active) -> Active stage button
    expect(modalHtmlTh).toContain('กำลังทำภารกิจ');
    // Stage 3 is locked -> Locked notice
    expect(modalHtmlTh).toContain('ล็อกอยู่');

    // English modal
    const modalHtmlEn = renderToStaticMarkup(
      createElement(ExpeditionMapModal, {
        isOpen: true,
        onClose: () => {},
        locale: 'en',
        paper: hkico2024FinalPaper,
        currentStageIndex: 0,
        completedStages: ['q1-coord-drift', 'q2-oasis-arrival'],
        stageStars: { 'q1-coord-drift': 3, 'q2-oasis-arrival': 2 },
        onSelectStage: () => {},
      })
    );

    expect(modalHtmlEn).toContain('Desert Expedition Map &amp; Milestone Log');
    expect(modalHtmlEn).toContain('Dune Crosser');
    expect(modalHtmlEn).toContain('Desert Navigator');
    expect(modalHtmlEn).toContain('References Reviewed');
    expect(modalHtmlEn).toContain('Stars Earned');
    expect(modalHtmlEn).toContain('Stage 1');
    expect(modalHtmlEn).toContain('Stage 10');
  });

  it('renders telemetry HUD matching current trace frame including fuel metric', () => {
    const html = renderToStaticMarkup(
      createElement(HkicoExamRunner, {
        paper: mockExamPaper,
        locale: 'th',
      })
    );

    // Initial frame has seal at (10, 50), heading 90, and fuel 100%
    expect(html).toContain('(10, 50)');
    expect(html).toContain('90°');
    expect(html).toContain('Step:');
    expect(html).toContain('1 / 4');
    expect(html).toContain('พลังงาน:');
    expect(html).toContain('100%');
  });

  it('renders trace code lines and live variable inspection drawer', () => {
    const html = renderToStaticMarkup(
      createElement(HkicoExamRunner, {
        paper: mockExamPaper,
        locale: 'th',
      })
    );

    // Code lines
    expect(html).toContain('seal_x, seal_y = 10, 50');
    expect(html).toContain('for step in range(3):');

    // Variables drawer
    expect(html).toContain('seal_x:');
    expect(html).toContain('10');
    expect(html).toContain('seal_y:');
    expect(html).toContain('50');
  });

  it('applies hkico-exam-runner-embedded modifier class when embedded prop is true', () => {
    const htmlEmbedded = renderToStaticMarkup(
      createElement(HkicoExamRunner, {
        paper: mockExamPaper,
        locale: 'th',
        embedded: true,
      })
    );
    expect(htmlEmbedded).toContain('hkico-exam-runner hkico-exam-runner-embedded');

    const htmlStandalone = renderToStaticMarkup(
      createElement(HkicoExamRunner, {
        paper: mockExamPaper,
        locale: 'th',
      })
    );
    expect(htmlStandalone).toContain('class="hkico-exam-runner"');
    expect(htmlStandalone).not.toContain('hkico-exam-runner-embedded');
  });
});

describe('HkicoExamRunner stylesheet contracts', () => {
  const css = readFileSync(new URL('./hkicoExamRunner.css', import.meta.url), 'utf8');
  const modalCss = readFileSync(new URL('./expeditionMapModal.css', import.meta.url), 'utf8');
  const topbarCss = readFileSync(new URL('./contextualStepperTopbar.css', import.meta.url), 'utf8');
  const workspaceCss = readFileSync(new URL('./split3ZoneWorkspace.css', import.meta.url), 'utf8');

  it('enforces full viewport height containment with overflow hidden', () => {
    expect(css).toContain('height: 100dvh;');
    expect(css).toContain('max-height: 100dvh;');
    expect(css).toContain('overflow: hidden;');
  });

  it('enforces desktop >=1080p wide viewport containment to prevent controls drifting to bezels', () => {
    expect(topbarCss).toContain('padding: 0 max(24px, calc((100vw - 1680px) / 2));');
    expect(workspaceCss).toContain('padding: 16px max(24px, calc((100vw - 1680px) / 2));');
  });

  it('enforces calm mode and reduced motion suppression across all simulation animations', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain(':root[data-motion="calm"]');
    expect(css).toContain('animation: none !important;');
    expect(css).toContain('transition: none !important;');
  });

  it('aligns compass-needle transform-origin to local origin for accurate directional rotation', () => {
    expect(css).toContain('transform-origin: 0 0;');
  });

  it('provides dark theme background tokens', () => {
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain(':root[data-theme="dark"]');
    expect(css).toContain('background: #151b2b;');
  });

  it('provides responsive rules for stage canvas on mobile', () => {
    expect(css).toContain('@media (max-width: 767px)');
    expect(css).toContain('min-height: 200px;');
  });

  it('provides 2.5D animation keyframes for pulse rings and motion wake', () => {
    expect(css).toContain('@keyframes pulse-ring');
    expect(css).toContain('@keyframes oasis-ripple-expand');
    expect(css).toContain('@keyframes wake-fade');
  });

  it('provides embedded containment and responsive container-query contracts', () => {
    expect(css).toContain('.hkico-exam-runner-embedded');
    expect(css).toContain('container: practice / inline-size;');
    expect(css).toContain('@container practice (max-width: 1023px)');
    expect(css).toContain('@container practice (max-width: 767px)');
    expect(css).toContain('overflow-x: auto;');
    expect(css).toContain('overflow-wrap: anywhere;');
  });

  it('provides ExpeditionMapModal design contracts for glassmorphism and mobile adaptation', () => {
    expect(modalCss).toContain('.expedition-modal-backdrop');
    expect(modalCss).toContain('backdrop-filter: blur(8px);');
    expect(modalCss).toContain('.expedition-modal-card');
    expect(modalCss).toContain('--exp-modal-gold: #d97706;');
    expect(modalCss).toContain('@media (prefers-color-scheme: dark)');
    expect(modalCss).toContain(':root[data-theme="dark"]');
    expect(modalCss).toContain('@media (max-width: 767px)');
  });
});

describe('Authored trace practice data contract', () => {
  it('validates hkico2024FinalPaper adheres strictly to 5-point contract across all 10 questions', () => {
    expect(hkico2024FinalPaper.questions.length).toBe(10);

    for (const q of hkico2024FinalPaper.questions) {
      // 5-point contract check
      expect(q.task.do.en.length).toBeGreaterThan(10);
      expect(q.task.do.th.length).toBeGreaterThan(10);
      expect(q.task.have.en.length).toBeGreaterThan(10);
      expect(q.task.have.th.length).toBeGreaterThan(10);
      expect(q.task.doneWhen.en.length).toBeGreaterThan(10);
      expect(q.task.doneWhen.th.length).toBeGreaterThan(10);
      expect(q.task.check.en.length).toBeGreaterThan(10);
      expect(q.task.check.th.length).toBeGreaterThan(10);
      expect(q.task.learn.en.length).toBeGreaterThan(10);
      expect(q.task.learn.th.length).toBeGreaterThan(10);

      // Trace execution and outcome check
      expect(q.traceCode.length).toBeGreaterThan(0);
      expect(q.executionTrace.length).toBeGreaterThan(0);
      expect(q.xpReward).toBeGreaterThanOrEqual(50);

      // Verify pass condition works on final trace frame
      const finalFrame = q.executionTrace[q.executionTrace.length - 1];
      expect(q.expectedOutcome.passCondition(finalFrame.variables)).toBe(true);

      // Verify canonical island place
      expect(q.islandPlace).toBeDefined();
      expect(ISLAND_PLACES[q.islandPlace!]).toBeDefined();
    }
  });

  it('validates hkico2024HeatPaper adheres strictly to 5-point contract across all 10 questions', () => {
    expect(hkico2024HeatPaper.questions.length).toBe(10);
    expect(hkico2024HeatPaper.id).toBe('hkico-2024-heat-round-v1');
    expect(hkico2024HeatPaper.year).toBe(2024);
    expect(hkico2024HeatPaper.storyCompanion.name.en).toBe('Pong');
    expect(hkico2024HeatPaper.storyCompanion.name.th).toBe('ป๋อง');

    for (const q of hkico2024HeatPaper.questions) {
      // 5-point contract check
      expect(q.task.do.en.length).toBeGreaterThan(10);
      expect(q.task.do.th.length).toBeGreaterThan(10);
      expect(q.task.have.en.length).toBeGreaterThan(10);
      expect(q.task.have.th.length).toBeGreaterThan(10);
      expect(q.task.doneWhen.en.length).toBeGreaterThan(10);
      expect(q.task.doneWhen.th.length).toBeGreaterThan(10);
      expect(q.task.check.en.length).toBeGreaterThan(10);
      expect(q.task.check.th.length).toBeGreaterThan(10);
      expect(q.task.learn.en.length).toBeGreaterThan(10);
      expect(q.task.learn.th.length).toBeGreaterThan(10);

      // Trace execution and outcome check
      expect(q.traceCode.length).toBeGreaterThan(0);
      expect(q.executionTrace.length).toBeGreaterThan(0);
      expect(q.xpReward).toBeGreaterThanOrEqual(40);

      // Verify pass condition works on final trace frame
      const finalFrame = q.executionTrace[q.executionTrace.length - 1];
      expect(q.expectedOutcome.passCondition(finalFrame.variables)).toBe(true);

      // Verify canonical island place
      expect(q.islandPlace).toBeDefined();
      expect(ISLAND_PLACES[q.islandPlace!]).toBeDefined();
    }
  });

  it('exports both HKICO 2024 exam papers with isolated student storage keys', () => {
    expect(HKICO_AVAILABLE_PAPERS).toHaveLength(2);
    expect(HKICO_AVAILABLE_PAPERS[0].id).toBe(hkico2024FinalPaper.id);
    expect(HKICO_AVAILABLE_PAPERS[1].id).toBe(hkico2024HeatPaper.id);

    // Saving progress for heat paper does not bleed into final paper
    saveExpeditionProgress(
      {
        paperId: hkico2024HeatPaper.id,
        completedStages: ['heat-q1-ration-split'],
        stageStars: { 'heat-q1-ration-split': 3 },
        hintsUsed: {},
        totalXp: 0,
        lastActiveStageIndex: 1,
      },
      'student-isolation-test'
    );

    const heatProgress = loadExpeditionProgress(
      hkico2024HeatPaper.id,
      'student-isolation-test',
      hkico2024HeatPaper
    );
    expect(heatProgress.completedStages).toContain('heat-q1-ration-split');

    const finalProgress = loadExpeditionProgress(
      hkico2024FinalPaper.id,
      'student-isolation-test',
      hkico2024FinalPaper
    );
    expect(finalProgress.completedStages).toEqual([]);
  });

  it('evaluates stage star rating correctly', () => {
    expect(evaluateStageStars(false, 0, false)).toBe(0);
    expect(evaluateStageStars(true, 0, false)).toBe(3);
    expect(evaluateStageStars(true, 1, false)).toBe(2);
    expect(evaluateStageStars(true, 2, false)).toBe(2);
    expect(evaluateStageStars(true, 3, false)).toBe(1);
    expect(evaluateStageStars(true, 0, true)).toBe(1);
  });

  it('evaluates milestone unlocks across expedition progression', () => {
    expect(EXPEDITION_MILESTONES).toHaveLength(5);

    // 0 stages completed -> 0 milestones
    expect(getUnlockedMilestones([])).toHaveLength(0);

    // Q1 completed -> 0 milestones (threshold for first milestone is 2)
    expect(getUnlockedMilestones(['q1-coord-drift'])).toHaveLength(0);

    // Q1 & Q2 completed -> 'dune-crosser' milestone unlocked
    const m1 = getUnlockedMilestones(['q1-coord-drift', 'q2-oasis-arrival']);
    expect(m1).toHaveLength(1);
    expect(m1[0].id).toBe('dune-crosser');

    // All 10 completed -> all 5 milestones unlocked
    const allIds = hkico2024FinalPaper.questions.map(q => q.id);
    const mAll = getUnlockedMilestones(allIds);
    expect(mAll).toHaveLength(5);
    expect(mAll.map(m => m.id)).toEqual([
      'dune-crosser',
      'desert-navigator',
      'mechanic-apprentice',
      'rune-scholar',
      'citadel-captain',
    ]);
  });

  it('manages stage sequential unlocking', () => {
    // Stage 0 (Q1) is always unlocked
    expect(isStageUnlocked(0, [])).toBe(true);
    // Stage 1 (Q2) is locked if Q1 not completed
    expect(isStageUnlocked(1, [])).toBe(false);
    // Stage 1 (Q2) unlocks when Q1 is completed
    expect(isStageUnlocked(1, ['q1-coord-drift'])).toBe(true);
    // Stage 2 (Q3) remains locked until Q2 is completed
    expect(isStageUnlocked(2, ['q1-coord-drift'])).toBe(false);
    expect(isStageUnlocked(2, ['q1-coord-drift', 'q2-oasis-arrival'])).toBe(true);
  });

  it('calculates expedition totals correctly', () => {
    const summary = calculateExpeditionSummary(
      hkico2024FinalPaper,
      ['q1-coord-drift', 'q2-oasis-arrival'],
      { 'q1-coord-drift': 3, 'q2-oasis-arrival': 2 }
    );

    expect(summary.totalStages).toBe(10);
    expect(summary.completedCount).toBe(2);
    expect(summary.percent).toBe(20);
    expect(summary.totalStars).toBe(5);
    expect(summary.maxPossibleStars).toBe(30);
    expect(summary.earnedXp).toBe(0); // Practice traces never award platform XP.
    expect(summary.milestones).toHaveLength(1);
  });

  it('handles local storage persistence with student isolation and graceful fallbacks', () => {
    // Without studentId, progress is empty and unpersisted
    const progressAnon = loadExpeditionProgress('test-paper');
    expect(progressAnon.paperId).toBe('test-paper');
    expect(progressAnon.completedStages).toEqual([]);

    saveExpeditionProgress(
      {
        paperId: 'test-paper',
        completedStages: ['q1-coord-drift'],
        stageStars: { 'q1-coord-drift': 3 },
        hintsUsed: {},
        totalXp: 0,
        lastActiveStageIndex: 1,
      },
      undefined
    );
    expect(loadExpeditionProgress('test-paper').completedStages).toEqual([]);

    // With studentId, progress persists specifically for that student
    saveExpeditionProgress(
      {
        paperId: mockExamPaper.id,
        completedStages: ['q1-coord-drift'],
        stageStars: { 'q1-coord-drift': 3 },
        hintsUsed: {},
        totalXp: 0,
        lastActiveStageIndex: 1,
      },
      'student-alpha'
    );

    const reloadedAlpha = loadExpeditionProgress(mockExamPaper.id, 'student-alpha', mockExamPaper);
    expect(reloadedAlpha.completedStages).toContain('q1-coord-drift');

    // A different student on the same machine sees only empty progress (no cross-student leakage)
    const reloadedBeta = loadExpeditionProgress(mockExamPaper.id, 'student-beta', mockExamPaper);
    expect(reloadedBeta.completedStages).toEqual([]);
  });
});

describe('PracticeEntry component integration', () => {
  it('renders optional authored practice disclaimer and disclosure button in Thai and English', () => {
    const htmlTh = renderToStaticMarkup(
      createElement(PracticeEntry, {
        studentId: 'student-demo',
        locale: 'th',
      })
    );

    expect(htmlTh).toContain('class="practice-entry"');
    expect(htmlTh).toContain('ตัวอย่างอ่านโค้ดที่แต่งขึ้น ไม่ใช่ข้อสอบ HKICO ที่ตรวจสอบแล้ว');
    expect(htmlTh).toContain('ไม่ให้ XP หรือปลดล็อกบทเรียน');
    expect(htmlTh).toContain('เปิดตัวอย่างอ่านโค้ด');
    expect(htmlTh).toContain('aria-expanded="false"');

    const htmlEn = renderToStaticMarkup(
      createElement(PracticeEntry, {
        studentId: 'student-demo',
        locale: 'en',
      })
    );

    expect(htmlEn).toContain('class="practice-entry"');
    expect(htmlEn).toContain('Authored trace examples, not verified HKICO questions');
    expect(htmlEn).toContain('no XP or lesson unlocks');
    expect(htmlEn).toContain('Open trace walkthrough');
  });

  it('renders embedded HkicoExamRunner when opened', () => {
    const htmlOpenTh = renderToStaticMarkup(
      createElement(PracticeEntry, {
        studentId: 'student-demo',
        locale: 'th',
        initialOpen: true,
      })
    );

    expect(htmlOpenTh).toContain('aria-expanded="true"');
    expect(htmlOpenTh).toContain('ปิดแบบฝึกเสริม');
    expect(htmlOpenTh).toContain('hkico-exam-runner hkico-exam-runner-embedded');

    const htmlOpenEn = renderToStaticMarkup(
      createElement(PracticeEntry, {
        studentId: 'student-demo',
        locale: 'en',
        initialOpen: true,
      })
    );

    expect(htmlOpenEn).toContain('aria-expanded="true"');
    expect(htmlOpenEn).toContain('Close optional practice');
    expect(htmlOpenEn).toContain('hkico-exam-runner hkico-exam-runner-embedded');
  });
});

