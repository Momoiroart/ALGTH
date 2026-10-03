import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { bringKeyIntoView } from './components/CodeEditor.tsx';

// Relief's 3 Oct 17:37 P3: on a phone the symbol strip (10 keys, about 492 px) is wider than its 372 px box, and Tab left
// the eighth key 16 px past the strip's edge, its ring cut, until the ninth jumped the strip to its end.
describe('a focused symbol key comes into the strip whole, with its ring', () => {
  it('scrolls the key in by the least it can, the page kept where it is', () => {
    const key = { scrollIntoView: vi.fn() };
    bringKeyIntoView(key);
    expect(key.scrollIntoView.mock.calls).toEqual([[{ block: 'nearest', inline: 'nearest' }]]);
  });
  it('every key does it when it takes the focus, and keeps room for its ring: 4 px out and 3 px wide', () => {
    const source = readFileSync(new URL('./components/CodeEditor.tsx', import.meta.url), 'utf8');
    expect(source).toContain("<button type=\"button\" key={symbol} onFocus={event=>bringKeyIntoView(event.currentTarget)}");
    const css = readFileSync(new URL('./playground.css', import.meta.url), 'utf8');
    expect(css).toContain('.luau-code-pane .code-keys button{min-width:44px;scroll-margin-inline:8px}');
  });
});
