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

  it('wraps code view in ZoomViewer when zoom prop is true', () => {
    const html = renderToStaticMarkup(createElement(CodeView, {
      lines,
      active: 1,
      label: 'The program',
      currentLabel: 'current line',
      labelLang: 'en',
      zoom: true,
      zoomLabels: { zoom: 'Zoom code', close: 'Close' },
    }));
    expect(html).toContain('class="trace-code-lines"');
    expect(html).toContain('class="kit-zoom-trigger"');
    expect(html).toContain('Zoom code');
  });
});
