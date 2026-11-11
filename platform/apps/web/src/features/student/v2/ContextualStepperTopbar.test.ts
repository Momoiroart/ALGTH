import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ContextualStepperTopbar, type StepNode } from './ContextualStepperTopbar';

const mockSteps: readonly StepNode[] = [
  { id: 'step-1', label: { en: 'Predict', th: 'ทำนายผล' }, status: 'completed' },
  { id: 'step-2', label: { en: 'Learn', th: 'เรียนรู้' }, status: 'completed' },
  { id: 'step-3', label: { en: 'Practise', th: 'ฝึกฝน' }, status: 'active' },
  { id: 'step-4', label: { en: 'Code', th: 'เขียนโค้ด' }, status: 'upcoming' },
  { id: 'step-5', label: { en: 'Challenge', th: 'ท้าทาย' }, status: 'upcoming' },
];

describe('ContextualStepperTopbar component contract', () => {
  it('renders curriculum badge, lesson title, and bilingual step labels', () => {
    const htmlTh = renderToStaticMarkup(
      createElement(ContextualStepperTopbar, {
        curriculum: 'HKICO Scratch',
        lessonTitle: { en: 'Island Loops', th: 'การวนซ้ำบนเกาะ' },
        steps: mockSteps,
        currentStepIndex: 2,
        locale: 'th',
      })
    );

    expect(htmlTh).toContain('HKICO Scratch');
    expect(htmlTh).toContain('การวนซ้ำบนเกาะ');
    expect(htmlTh).toContain('ฝึกฝน');
    expect(htmlTh).toContain('aria-current="step"');

    const htmlEn = renderToStaticMarkup(
      createElement(ContextualStepperTopbar, {
        curriculum: 'HKICO Scratch',
        lessonTitle: { en: 'Island Loops', th: 'การวนซ้ำบนเกาะ' },
        steps: mockSteps,
        currentStepIndex: 2,
        locale: 'en',
      })
    );

    expect(htmlEn).toContain('Island Loops');
    expect(htmlEn).toContain('Practise');
  });

  it('renders progress bar with accurate percentage and aria attributes', () => {
    const html = renderToStaticMarkup(
      createElement(ContextualStepperTopbar, {
        lessonTitle: { en: 'Lesson 1', th: 'บทเรียนที่ 1' },
        steps: mockSteps,
        currentStepIndex: 2,
        locale: 'th',
      })
    );

    // 3 out of 5 = 60%
    expect(html).toContain('style="width:60%"');
    expect(html).toContain('aria-valuenow="3"');
    expect(html).toContain('aria-valuemax="5"');
  });

  it('renders dual stepper navigation controls with boundary disabled states', () => {
    const htmlFirst = renderToStaticMarkup(
      createElement(ContextualStepperTopbar, {
        lessonTitle: { en: 'Lesson 1', th: 'บทเรียนที่ 1' },
        steps: mockSteps,
        currentStepIndex: 0,
        locale: 'en',
      })
    );

    // First step: prev is disabled
    expect(htmlFirst).toMatch(/<button[^>]*aria-label="Previous step"[^>]*disabled|<button[^>]*disabled[^>]*aria-label="Previous step"/);
    expect(htmlFirst).not.toMatch(/<button[^>]*aria-label="Next step"[^>]*disabled|<button[^>]*disabled[^>]*aria-label="Next step"/);

    const htmlLast = renderToStaticMarkup(
      createElement(ContextualStepperTopbar, {
        lessonTitle: { en: 'Lesson 1', th: 'บทเรียนที่ 1' },
        steps: mockSteps,
        currentStepIndex: 4,
        locale: 'en',
      })
    );

    // Last step: next is disabled
    expect(htmlLast).toMatch(/<button[^>]*aria-label="Next step"[^>]*disabled|<button[^>]*disabled[^>]*aria-label="Next step"/);
    expect(htmlLast).not.toMatch(/<button[^>]*aria-label="Previous step"[^>]*disabled|<button[^>]*disabled[^>]*aria-label="Previous step"/);
  });

  it('renders auto-play and speed controls when configured', () => {
    const html = renderToStaticMarkup(
      createElement(ContextualStepperTopbar, {
        lessonTitle: { en: 'Lesson 1', th: 'บทเรียนที่ 1' },
        steps: mockSteps,
        currentStepIndex: 2,
        locale: 'th',
        autoPlay: true,
        autoPlaySpeed: 2,
        onToggleAutoPlay: () => {},
        onChangeSpeed: () => {},
      })
    );

    expect(html).toContain('หยุดชั่วคราว');
    expect(html).toContain('2x');
    expect(html).toContain('topbar-autoplay-group');
  });

  it('renders primary action button or next lesson link when completed', () => {
    const htmlAction = renderToStaticMarkup(
      createElement(ContextualStepperTopbar, {
        lessonTitle: { en: 'Lesson 1', th: 'บทเรียนที่ 1' },
        steps: mockSteps,
        currentStepIndex: 2,
        locale: 'th',
        primaryAction: {
          label: { en: 'Check Code', th: 'ตรวจคำตอบ' },
          onClick: () => {},
          variant: 'check',
          icon: 'check',
        },
      })
    );

    expect(htmlAction).toContain('ตรวจคำตอบ');
    expect(htmlAction).toContain('btn-check');

    const htmlComplete = renderToStaticMarkup(
      createElement(ContextualStepperTopbar, {
        lessonTitle: { en: 'Lesson 1', th: 'บทเรียนที่ 1' },
        steps: mockSteps,
        currentStepIndex: 4,
        locale: 'th',
        isCompleted: true,
        nextLesson: {
          label: { en: 'Next Island', th: 'ไปยังเกาะถัดไป' },
          href: '/student/next-lesson',
        },
      })
    );

    expect(htmlComplete).toContain('ไปยังเกาะถัดไป');
    expect(htmlComplete).toContain('btn-next-lesson');
  });
});

describe('ContextualStepperTopbar stylesheet contracts', () => {
  const css = readFileSync(new URL('./contextualStepperTopbar.css', import.meta.url), 'utf8');

  it('maintains sticky positioning and 56px height', () => {
    expect(css).toContain('position: sticky;');
    expect(css).toContain('top: 0;');
    expect(css).toContain('--topbar-height: 56px;');
  });

  it('enforces minimum 44px touch targets on buttons', () => {
    expect(css).toContain('min-width: 44px;');
    expect(css).toContain('min-height: 44px;');
  });

  it('supports light and dark theme variables', () => {
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain(':root[data-theme="dark"]');
    expect(css).toContain('--topbar-accent');
  });

  it('includes responsive breakpoints for tablet and mobile', () => {
    expect(css).toContain('@media (max-width: 1023px)');
    expect(css).toContain('@media (max-width: 767px)');
  });
});
