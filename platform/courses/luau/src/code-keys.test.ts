import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { bringKeyIntoView } from './components/CodeEditor.tsx';

const key = (matches: (selector: string) => boolean) => ({ matches: vi.fn(matches), scrollIntoView: vi.fn() });

// Relief's 3 Oct 17:37 P3: on a phone the symbol strip (10 keys, about 492 px) is wider than its 372 px box, and Tab left
// the eighth key 16 px past the strip's edge, its ring cut, until the ninth jumped the strip to its end.
describe('a symbol key with the keyboard focus comes into the strip whole, with its ring', () => {
  it('scrolls the key in by the least it can, the page kept where it is', () => {
    const tabbed = key(selector => selector === ':focus-visible');
    bringKeyIntoView(tabbed);
    expect(tabbed.matches.mock.calls).toEqual([[':focus-visible']]);
    expect(tabbed.scrollIntoView.mock.calls).toEqual([[{ block: 'nearest', inline: 'nearest' }]]);
  });
  // Relief's 20:45 check: a tap focuses the key on the press, and a strip moved then took the key from under the finger.
  it('a tap or a click leaves the strip still, so the press and the release land on the same key', () => {
    const tapped = key(() => false);
    bringKeyIntoView(tapped);
    expect(tapped.matches.mock.calls).toEqual([[':focus-visible']]);
    expect(tapped.scrollIntoView).not.toHaveBeenCalled();
  });
  it('a browser without :focus-visible leaves the strip still too, with no error', () => {
    const older = key(selector => { throw new SyntaxError(`'${selector}' is not a valid selector`); });
    expect(() => bringKeyIntoView(older)).not.toThrow();
    expect(older.scrollIntoView).not.toHaveBeenCalled();
  });
  it('every key does it when it takes the focus, and keeps room for its ring: 4 px out and 3 px wide', () => {
    const source = readFileSync(new URL('./components/CodeEditor.tsx', import.meta.url), 'utf8');
    expect(source).toContain("<button type=\"button\" key={symbol} onFocus={event=>bringKeyIntoView(event.currentTarget)}");
    const css = readFileSync(new URL('./playground.css', import.meta.url), 'utf8');
    expect(css).toContain('.luau-code-pane .code-keys button{min-width:44px;scroll-margin-inline:8px}');
  });
});
