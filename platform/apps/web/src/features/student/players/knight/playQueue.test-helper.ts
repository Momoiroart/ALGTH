import { act } from 'react';
import { isCalm } from '@algorithmics/course-sdk';
import { vi } from 'vitest';

// Existing contact, award and fallback tests use fake timers. Let React commit each
// command before advancing to the next, stopping at the last command's wind-up.
export async function playQueue(host: HTMLElement, limit = Infinity) {
  const blocks = host.querySelectorAll<HTMLButtonElement>('.ck-track button');
  const length = Math.min(limit, blocks.length);
  await act(async () => host.querySelector<HTMLButtonElement>('.ck-go')!.click());
  for (let i = 0; i < length; ++i) {
    const previous = blocks[i - 1]?.dataset.key;
    const delay = !i ? 100 : isCalm() ? 270 : previous === 'light' ? 970 : previous === 'torch' ? 1783 : previous === 'plant' ? 1117 : 430;
    await act(async () => { vi.advanceTimersByTime(delay); });
    if (host.querySelector('[data-miss]')) break;
  }
}
