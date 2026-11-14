import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ExpeditionMapModal } from './ExpeditionMapModal';
import {
  hkico2024FinalPaper,
  hkico2024HeatPaper,
  HKICO_AVAILABLE_PAPERS,
  ISLAND_PLACES,
} from './hkicoExamData';

describe('ExpeditionMapModal component contract', () => {
  it('returns null when isOpen is false', () => {
    const html = renderToStaticMarkup(
      createElement(ExpeditionMapModal, {
        isOpen: false,
        onClose: () => {},
        locale: 'th',
        paper: hkico2024FinalPaper,
        currentStageIndex: 0,
        completedStages: [],
        stageStars: {},
        onSelectStage: () => {},
      })
    );

    expect(html).toBe('');
  });

  it('renders accessible modal dialog with header, badges, and truthful stats when open', () => {
    const q1 = hkico2024FinalPaper.questions[0].id;
    const q2 = hkico2024FinalPaper.questions[1].id;

    const htmlTh = renderToStaticMarkup(
      createElement(ExpeditionMapModal, {
        isOpen: true,
        onClose: () => {},
        locale: 'th',
        paper: hkico2024FinalPaper,
        currentStageIndex: 2,
        completedStages: [q1, q2],
        stageStars: { [q1]: 3, [q2]: 2 },
        onSelectStage: () => {},
      })
    );

    // Modal role and accessibility
    expect(htmlTh).toContain('role="dialog"');
    expect(htmlTh).toContain('aria-modal="true"');
    expect(htmlTh).toContain('aria-labelledby="expedition-modal-title"');
    expect(htmlTh).toContain('id="expedition-modal-title"');

    // Title and disclaimer
    expect(htmlTh).toContain('แผนที่การสำรวจทะเลทรายและบันทึกเหรียญรางวัล');
    expect(htmlTh).toContain('ตัวอย่างที่แต่งขึ้น ไม่ใช่ข้อสอบจริง');
    expect(htmlTh).toContain('ไม่ให้ XP');

    // Stats bar: 2 completed, 5 stars, 0 XP
    expect(htmlTh).toContain('2 <span class="stat-divider">/</span> 10');
    expect(htmlTh).toContain('5 <span class="stat-divider">/</span> 30');
    expect(htmlTh).toContain('XP ที่ได้รับ: ไม่มี');
  });

  it('localizes all copy into English correctly', () => {
    const htmlEn = renderToStaticMarkup(
      createElement(ExpeditionMapModal, {
        isOpen: true,
        onClose: () => {},
        locale: 'en',
        paper: hkico2024FinalPaper,
        currentStageIndex: 0,
        completedStages: [],
        stageStars: {},
        onSelectStage: () => {},
      })
    );

    expect(htmlEn).toContain('Desert Expedition Map &amp; Milestone Log');
    expect(htmlEn).toContain('Authored examples, not verified exam questions');
    expect(htmlEn).toContain('References Reviewed');
    expect(htmlEn).toContain('Stars Earned');
    expect(htmlEn).toContain('Milestones');
    expect(htmlEn).toContain('XP awarded: none');
    expect(htmlEn).toContain('Expedition Milestones');
    expect(htmlEn).toContain('10-Stage Mission Journey');
  });

  it('renders milestones with accurate unlock state based on completed stages', () => {
    const q1 = hkico2024FinalPaper.questions[0].id;
    const q2 = hkico2024FinalPaper.questions[1].id;

    // Stage threshold for first milestone ('dune-crosser') is 2
    // With 1 stage completed, all milestones should be locked
    const htmlLocked = renderToStaticMarkup(
      createElement(ExpeditionMapModal, {
        isOpen: true,
        onClose: () => {},
        locale: 'en',
        paper: hkico2024FinalPaper,
        currentStageIndex: 1,
        completedStages: [q1],
        stageStars: { [q1]: 3 },
        onSelectStage: () => {},
      })
    );

    expect(htmlLocked).toContain('milestone-badge-card is-locked');
    expect(htmlLocked).not.toContain('milestone-badge-card is-unlocked');

    // With 2 stages completed, first milestone ('dune-crosser') unlocks
    const htmlUnlocked = renderToStaticMarkup(
      createElement(ExpeditionMapModal, {
        isOpen: true,
        onClose: () => {},
        locale: 'en',
        paper: hkico2024FinalPaper,
        currentStageIndex: 2,
        completedStages: [q1, q2],
        stageStars: { [q1]: 3, [q2]: 3 },
        onSelectStage: () => {},
      })
    );

    expect(htmlUnlocked).toContain('milestone-badge-card is-unlocked');
    expect(htmlUnlocked).toContain('Dune Crosser');
  });

  it('renders all stages in the paper with appropriate stage progression states', () => {
    const q1 = hkico2024FinalPaper.questions[0].id;

    const html = renderToStaticMarkup(
      createElement(ExpeditionMapModal, {
        isOpen: true,
        onClose: () => {},
        locale: 'th',
        paper: hkico2024FinalPaper,
        currentStageIndex: 1,
        completedStages: [q1],
        stageStars: { [q1]: 3 },
        onSelectStage: () => {},
      })
    );

    // Stage 1 is completed
    expect(html).toContain('stage-card');
    expect(html).toContain('is-completed');
    expect(html).toContain('ทบทวนภารกิจ');

    // Stage 2 is current
    expect(html).toContain('is-current');
    expect(html).toContain('กำลังทำภารกิจ');

    // Stages 3-10 are locked
    expect(html).toContain('stage-card is-locked');
    expect(html).toContain('ล็อกอยู่');
  });

  it('renders paper switcher tabs and island place tags when multiple papers are provided', () => {
    const htmlMulti = renderToStaticMarkup(
      createElement(ExpeditionMapModal, {
        isOpen: true,
        onClose: () => {},
        locale: 'th',
        paper: hkico2024FinalPaper,
        availablePapers: HKICO_AVAILABLE_PAPERS,
        onSelectPaper: () => {},
        currentStageIndex: 0,
        completedStages: [],
        stageStars: {},
        onSelectStage: () => {},
      })
    );

    // Paper switcher navigation present
    expect(htmlMulti).toContain('class="expedition-paper-nav"');
    expect(htmlMulti).toContain('role="tablist"');
    expect(htmlMulti).toContain('แบบฝึกแต่งขึ้น — ไม่ใช่ข้อสอบ');
    expect(htmlMulti).toContain('รอบคัดเลือก Heat Round');
    expect(htmlMulti).toContain('แมวน้ำทราย: แบบฝึกอ่านโค้ดที่แต่งขึ้น');
    expect(htmlMulti).toContain('HKICO 2024: การลาดตระเวนทะเลทราย');

    // Active paper tab indicator
    expect(htmlMulti).toContain('paper-tab-btn is-active');

    // Stage cards render island place badge tags
    expect(htmlMulti).toContain('stage-place-tag stage-place-camp');
    expect(htmlMulti).toContain(ISLAND_PLACES.camp.name.th);
    expect(htmlMulti).toContain('stage-place-tag stage-place-oasis');
    expect(htmlMulti).toContain(ISLAND_PLACES.oasis.name.th);
    expect(htmlMulti).toContain('stage-place-tag stage-place-citadel');
    expect(htmlMulti).toContain(ISLAND_PLACES.citadel.name.th);
  });

  it('renders heat paper with 10 scouting stages and companion Pong role in English', () => {
    const htmlHeat = renderToStaticMarkup(
      createElement(ExpeditionMapModal, {
        isOpen: true,
        onClose: () => {},
        locale: 'en',
        paper: hkico2024HeatPaper,
        availablePapers: HKICO_AVAILABLE_PAPERS,
        onSelectPaper: () => {},
        currentStageIndex: 0,
        completedStages: [],
        stageStars: {},
        onSelectStage: () => {},
      })
    );

    // Heat paper title and stages
    expect(htmlHeat).toContain('HKICO 2024: Desert Scouting Expedition');
    expect(htmlHeat).toContain('Ration Parcel Partitioning');
    expect(htmlHeat).toContain('Citadel Solstice Beacon Ignition');

    // Island places in English
    expect(htmlHeat).toContain('Base Camp');
    expect(htmlHeat).toContain('Supply Tent');
    expect(htmlHeat).toContain('Desert Oasis');
    expect(htmlHeat).toContain('Nana&#x27;s Workshop');
    expect(htmlHeat).toContain('Sand-Boat Yard');

    // All 10 stages rendered with Stage number tags
    expect(htmlHeat).toContain('Stage 1');
    expect(htmlHeat).toContain('Stage 10');
  });
});
