import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { studentTh } from '../../../i18n/student.th';
import {
  Split3ZoneWorkspace,
  type MissionTask,
  type TraceLine,
} from './Split3ZoneWorkspace';

const mockTraceCode: readonly TraceLine[] = [
  { lineNum: 1, code: 'x = 0', comment: 'Initialize coordinate' },
  { lineNum: 2, code: 'for step in range(4):', indent: 0 },
  { lineNum: 3, code: 'x += 10', indent: 1, comment: 'Move forward' },
  { lineNum: 4, code: 'check_fuel(x)', indent: 1 },
];

const mockTask: MissionTask = {
  title: { en: 'Sand Seal Journey', th: 'การเดินทางของแมวน้ำทราย' },
  do: {
    en: 'Guide the Sand Seal across the dunes to reach Oasis 4.',
    th: 'นำทางแมวน้ำทรายข้ามเนินทรายเพื่อไปยังโอเอซิสที่ 4',
  },
  have: {
    en: 'Loop variable step and movement step size of 10.',
    th: 'ตัวแปรการวนซ้ำ step และขนาดการก้าวเดินครั้งละ 10',
  },
  doneWhen: {
    en: 'The Sand Seal coordinates reach (40, 0) without hitting quicksand.',
    th: 'พิกัดของแมวน้ำทรายถึง (40, 0) โดยไม่ตกหลุมทรายดูด',
  },
  check: {
    en: 'Assert x == 40 and remaining_fuel >= 20.',
    th: 'ตรวจสอบว่า x == 40 และพลังงานคงเหลือ >= 20',
  },
  learn: {
    en: 'Definite iteration using range(n) executes exactly n times.',
    th: 'การวนซ้ำแบบกำหนดรอบด้วย range(n) จะทำงานตรงตามจำนวนรอบ n ครั้ง',
  },
  hints: [
    {
      en: 'Check the range argument: range(4) will run 4 iterations.',
      th: 'ตรวจดูอาร์กิวเมนต์ของ range: range(4) จะวนลูป 4 รอบ',
    },
    {
      en: 'Each loop adds 10 to x, so 4 * 10 = 40.',
      th: 'แต่ละรอบจะเพิ่มค่า x ขึ้น 10 ดังนั้น 4 * 10 = 40',
    },
  ],
};

describe('Split3ZoneWorkspace component contract', () => {
  it('renders all 3 zones with zero outer scroll structure', () => {
    const html = renderToStaticMarkup(
      createElement(Split3ZoneWorkspace, {
        locale: 'th',
        traceCode: mockTraceCode,
        activeLine: 3,
        task: mockTask,
        stageContent: createElement('div', { id: 'test-stage-canvas' }, 'Canvas Stage Mock'),
      })
    );

    // 3 Discrete zones
    expect(html).toContain('zone-trace');
    expect(html).toContain('zone-mission');
    expect(html).toContain('zone-stage');
    expect(html).toContain('test-stage-canvas');

    // Mobile nav tabs
    expect(html).toContain('mobile-zone-tabs');
    expect(html).toContain('ภารกิจ');
    expect(html).toContain('โค้ด');
    expect(html).toContain('เวที');
  });

  it('renders the strict 5-item mission card contract (Do, Have, Done When, Check, Learn)', () => {
    const htmlTh = renderToStaticMarkup(
      createElement(Split3ZoneWorkspace, {
        locale: 'th',
        traceCode: mockTraceCode,
        task: mockTask,
        stageContent: createElement('div', null, 'Canvas'),
      })
    );

    // Thai localized tags & content
    expect(htmlTh).toContain('สิ่งที่ต้องทำ (Do)');
    expect(htmlTh).toContain('นำทางแมวน้ำทรายข้ามเนินทรายเพื่อไปยังโอเอซิสที่ 4');

    expect(htmlTh).toContain('สิ่งที่ต้องมี (Have)');
    expect(htmlTh).toContain('ตัวแปรการวนซ้ำ step และขนาดการก้าวเดินครั้งละ 10');

    expect(htmlTh).toContain('เสร็จเมื่อ (Done When)');
    expect(htmlTh).toContain('พิกัดของแมวน้ำทรายถึง (40, 0) โดยไม่ตกหลุมทรายดูด');

    expect(htmlTh).toContain('การตรวจสอบ (Check)');
    expect(htmlTh).toContain('ตรวจสอบว่า x == 40');
    expect(htmlTh).toContain('&gt;= 20');

    expect(htmlTh).toContain('สิ่งที่ได้เรียนรู้ (Learn)');
    expect(htmlTh).toContain('การวนซ้ำแบบกำหนดรอบด้วย range(n)');

    const htmlEn = renderToStaticMarkup(
      createElement(Split3ZoneWorkspace, {
        locale: 'en',
        traceCode: mockTraceCode,
        task: mockTask,
        stageContent: createElement('div', null, 'Canvas'),
      })
    );

    expect(htmlEn).toContain('Do (Action)');
    expect(htmlEn).toContain('Guide the Sand Seal across the dunes');
    expect(htmlEn).toContain('Done When (Goal)');
    expect(htmlEn).toContain('Learn (Concept)');
  });

  it('renders trace rail with line numbers, active line indicator, and pointer', () => {
    const html = renderToStaticMarkup(
      createElement(Split3ZoneWorkspace, {
        locale: 'th',
        traceCode: mockTraceCode,
        activeLine: 3,
        task: mockTask,
        stageContent: createElement('div', null, 'Canvas'),
      })
    );

    // Active line pill in zone header
    expect(html).toContain(studentTh.v2.workspace.line(3));

    // Active line row highlight and arrow pointer
    expect(html).toContain('line-active');
    expect(html).toContain('data-line="3"');
    expect(html).toContain('→');

    // Gutter numbers
    expect(html).toContain('<span class="trace-gutter-num">1</span>');
    expect(html).toContain('<span class="trace-gutter-num">2</span>');
    expect(html).toContain('<span class="trace-gutter-num">3</span>');
    expect(html).toContain('<span class="trace-gutter-num">4</span>');

    // Code & comment
    expect(html).toContain('x += 10');
    expect(html).toContain('# Move forward');
  });

  it('renders live variables panel with delta indicator for changed variables', () => {
    const html = renderToStaticMarkup(
      createElement(Split3ZoneWorkspace, {
        locale: 'th',
        traceCode: mockTraceCode,
        variables: { x: 30, step: 2, fuel: 85 },
        previousVariables: { x: 20, step: 2, fuel: 85 },
        task: mockTask,
        stageContent: createElement('div', null, 'Canvas'),
      })
    );

    // Variables rendered
    expect(html).toContain('x:');
    expect(html).toContain('30');
    expect(html).toContain('step:');
    expect(html).toContain('2');

    // Changed variable badge 'x' has delta tag
    expect(html).toContain('var-changed');
    expect(html).toContain('var-delta-tag');
    expect(html).toContain('Δ');
  });

  it('renders telemetry HUD overlay when telemetry is provided', () => {
    const html = renderToStaticMarkup(
      createElement(Split3ZoneWorkspace, {
        locale: 'th',
        traceCode: mockTraceCode,
        task: mockTask,
        telemetry: {
          x: 20,
          y: 0,
          direction: 90,
          step: 2,
          totalSteps: 4,
        },
        stageContent: createElement('div', null, 'Canvas'),
      })
    );

    expect(html).toContain('stage-telemetry-hud');
    expect(html).toContain('(20, 0)');
    expect(html).toContain('90°');
    expect(html).toContain('2 / 4');
  });

  it('renders playback controls with accurate state and boundary disabled buttons', () => {
    const html = renderToStaticMarkup(
      createElement(Split3ZoneWorkspace, {
        locale: 'th',
        traceCode: mockTraceCode,
        task: mockTask,
        playbackControls: {
          canPrev: false,
          canNext: true,
          isPlaying: false,
          onPrev: () => {},
          onNext: () => {},
          onRewind: () => {},
          onTogglePlay: () => {},
        },
        stageContent: createElement('div', null, 'Canvas'),
      })
    );

    expect(html).toContain('stage-playback-bar');
    expect(html).toMatch(/<button[^>]*aria-label="ก้าวถอยหลัง"[^>]*disabled|<button[^>]*disabled[^>]*aria-label="ก้าวถอยหลัง"/);
    expect(html).not.toMatch(/<button[^>]*aria-label="ก้าวไปข้างหน้า"[^>]*disabled|<button[^>]*disabled[^>]*aria-label="ก้าวไปข้างหน้า"/);
    expect(html).toContain('aria-label="เล่นอัตโนมัติ"');
  });

  it('renders retractable verdict tray with tone, title, XP, and action button', () => {
    const htmlPass = renderToStaticMarkup(
      createElement(Split3ZoneWorkspace, {
        locale: 'th',
        traceCode: mockTraceCode,
        task: mockTask,
        verdict: {
          status: 'pass',
          title: { en: 'Dunes Conquered!', th: 'ข้ามเนินทรายสำเร็จ!' },
          message: {
            en: 'The Sand Seal successfully reached Oasis 4.',
            th: 'แมวน้ำทรายเดินทางถึงโอเอซิสที่ 4 อย่างปลอดภัย',
          },
          xpEarned: 50,
          onNextTask: () => {},
        },
        stageContent: createElement('div', null, 'Canvas'),
      })
    );

    expect(htmlPass).toContain('stage-verdict-tray tone-pass');
    expect(htmlPass).toContain('ข้ามเนินทรายสำเร็จ!');
    expect(htmlPass).toContain('+50 XP');
    expect(htmlPass).toContain('btn-next-task');
    expect(htmlPass).toContain('ภารกิจถัดไป');

    const htmlFail = renderToStaticMarkup(
      createElement(Split3ZoneWorkspace, {
        locale: 'th',
        traceCode: mockTraceCode,
        task: mockTask,
        verdict: {
          status: 'fail',
          title: { en: 'Sunk in Quicksand', th: 'ติดหลุมทรายดูด!' },
          message: {
            en: 'Iterations stopped early at x = 20.',
            th: 'การวนซ้ำหยุดก่อนกำหนดที่ x = 20',
          },
          onTryAgain: () => {},
        },
        stageContent: createElement('div', null, 'Canvas'),
      })
    );

    expect(htmlFail).toContain('stage-verdict-tray tone-fail');
    expect(htmlFail).toContain('ติดหลุมทรายดูด!');
    expect(htmlFail).toContain('btn-try-again');
    expect(htmlFail).toContain('ลองใหม่อีกครั้ง');
  });
});

describe('Split3ZoneWorkspace stylesheet contracts', () => {
  const css = readFileSync(new URL('./split3ZoneWorkspace.css', import.meta.url), 'utf8');

  it('enforces strict zero-page-scroll height and overflow rules', () => {
    expect(css).toContain('height: calc(100dvh - var(--topbar-height, 56px));');
    expect(css).toContain('overflow: hidden;');
  });

  it('enforces independent scroll containers with overscroll-behavior: contain', () => {
    expect(css).toContain('overscroll-behavior: contain;');
  });

  it('enforces minimum 44px touch targets on buttons and mobile tabs', () => {
    expect(css).toContain('min-height: 44px;');
  });

  it('provides dark mode token overrides and color tokens from DESIGN.md', () => {
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain(':root[data-theme="dark"]');
    expect(css).toContain('--zone-accent');
    expect(css).toContain('--zone-surface');
  });

  it('includes responsive breakpoints for laptop 2-column and phone single-view tabs', () => {
    expect(css).toContain('@media (max-width: 1199px)');
    expect(css).toContain('@media (max-width: 767px)');
  });
});
