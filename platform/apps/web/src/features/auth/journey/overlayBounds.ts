type Bounds = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;

/** Actual transformed button bounds include wrapped Thai labels and the CSS offset. */
export function overlapsCaption(button: Bounds, caption?: Bounds | null): boolean {
  return !!caption && button.right + 12 > caption.left && button.left - 12 < caption.right
    && button.bottom + 12 > caption.top && button.top - 12 < caption.bottom;
}
