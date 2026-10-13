import { describe, expect, it } from 'vitest';
import { overlapsCaption } from './overlayBounds';

describe('floating action clearance', () => {
  const caption = { left: 300, right: 640, top: 600, bottom: 760 };
  it('hides a translated or wrapped pill whose bottom reaches the caption', () => {
    expect(overlapsCaption({ left: 340, right: 580, top: 552, bottom: 614 }, caption)).toBe(true);
  });
  it('keeps a full twelve pixel gap and allows a pill beside the card', () => {
    expect(overlapsCaption({ left: 340, right: 580, top: 540, bottom: 588 }, caption)).toBe(false);
    expect(overlapsCaption({ left: 660, right: 840, top: 600, bottom: 650 }, caption)).toBe(false);
    expect(overlapsCaption({ left: 340, right: 580, top: 552, bottom: 614 })).toBe(false);
  });
});
