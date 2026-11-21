import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CodeView } from './CodeView.tsx';

describe('CodeView (T1 C2/G2 tap-to-zoom on code blocks)', () => {
  const lines = ['int a = 5;', 'int b = 7;', 'printf("%d\\n", a + b);'];

  it('renders standard code view without zoom wrapper by default', () => {
    const html = renderToStaticMarkup(createElement(CodeView, {
      lines,
      active: 1,
      label: 'The program',
      currentLabel: 'current line',
      labelLang: 'en',
    }));
    expect(html).toContain('class="trace-code-lines"');
    expect(html).not.toContain('class="kit-zoom-trigger"');
  });

  // G2 item 5 + C2 follow-up (Relief APPROVED 5d012003, 09:41): the code list is focusable and scrolls, so it must never sit
  // inside the Zoom button; the kit's button mode puts a separate labelled 48 px Zoom button under it. The words come only
  // from the caller (no English fallback).
  it('puts a separate Zoom button under the code, never the code inside a button (TH words from the caller)', () => {
    const html = renderToStaticMarkup(createElement(CodeView, {
      lines,
      active: 1,
      label: 'โปรแกรม',
      currentLabel: 'บรรทัดนี้',
      labelLang: 'th',
      zoom: true,
      zoomLabels: { zoom: 'ขยายดู', close: 'ปิด' },
    }));
    expect(html).toContain('class="trace-code-lines"');
    expect(html).toContain('data-trigger="button"');
    expect(html).toMatch(/<button type="button" class="kit-zoom-open">[\s\S]*?ขยายดู[\s\S]*?<\/button>/);
    expect(html).not.toContain('class="kit-zoom-trigger"');
    // No <ol> (the code) between a <button> and its </button>.
    expect(html).not.toMatch(/<button[^>]*>(?:(?!<\/button>)[\s\S])*<ol/);
    expect(html).not.toContain('>Zoom<');
  });
});
