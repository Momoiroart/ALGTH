import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PracticeEntry } from './PracticeEntry';

describe('PracticeEntry component contract', () => {
  it('renders closed by default with accessible container and Thai disclaimer', () => {
    const htmlTh = renderToStaticMarkup(
      createElement(PracticeEntry, {
        studentId: 'demo-student-1',
        locale: 'th',
      })
    );

    // Section container semantics
    expect(htmlTh).toContain('class="practice-entry"');
    expect(htmlTh).toContain('aria-label="แบบฝึกเสริม"');

    // Authoring and progression disclaimer
    expect(htmlTh).toContain('ตัวอย่างอ่านโค้ดที่แต่งขึ้น ไม่ใช่ข้อสอบ HKICO ที่ตรวจสอบแล้ว');
    expect(htmlTh).toContain('บันทึกเฉพาะอุปกรณ์นี้');
    expect(htmlTh).toContain('ไม่ให้ XP หรือปลดล็อกบทเรียน');
    expect(htmlTh).toContain('ทำแบบฝึกจริงด้านล่างเพื่อบันทึกผลกับระบบ');

    // Toggle button in closed state with >= 44px touch target
    expect(htmlTh).toContain('aria-expanded="false"');
    expect(htmlTh).toContain('เปิดตัวอย่างอ่านโค้ด');
    expect(htmlTh).toContain('style="min-height:44px"');

    // Embedded runner is not mounted when closed
    expect(htmlTh).not.toContain('hkico-exam-runner');
  });

  it('renders English copy accurately when locale is en', () => {
    const htmlEn = renderToStaticMarkup(
      createElement(PracticeEntry, {
        studentId: 'demo-student-1',
        locale: 'en',
      })
    );

    expect(htmlEn).toContain('aria-label="Optional practice"');
    expect(htmlEn).toContain('Authored trace examples, not verified HKICO questions');
    expect(htmlEn).toContain('Walkthrough history stays on this device');
    expect(htmlEn).toContain('no XP or lesson unlocks');
    expect(htmlEn).toContain('Use the lesson below for server-recorded work');
    expect(htmlEn).toContain('aria-expanded="false"');
    expect(htmlEn).toContain('Open trace walkthrough');
    expect(htmlEn).not.toContain('hkico-exam-runner');
  });

  it('renders embedded HkicoExamRunner with truthful progression when initialOpen is true', () => {
    const htmlOpenTh = renderToStaticMarkup(
      createElement(PracticeEntry, {
        studentId: 'student-demo',
        locale: 'th',
        initialOpen: true,
      })
    );

    // Button states toggled to close
    expect(htmlOpenTh).toContain('aria-expanded="true"');
    expect(htmlOpenTh).toContain('ปิดแบบฝึกเสริม');

    // Embedded runner mounted
    expect(htmlOpenTh).toContain('hkico-exam-runner hkico-exam-runner-embedded');
    expect(htmlOpenTh).toContain('แบบฝึกแต่งขึ้น · ไม่ให้ XP');

    // Desert terrain and 2.5D simulation canvas
    expect(htmlOpenTh).toContain('sand-seal-stage-canvas');
    expect(htmlOpenTh).toContain('desert-svg-map');
    expect(htmlOpenTh).toContain('compass-widget');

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
    expect(htmlOpenEn).toContain('Authored practice · No XP');
  });
});
