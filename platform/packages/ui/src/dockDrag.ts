// Drag from a dock key to a drop target (MoveDock -> a lesson's program strip). Pure helpers so the gesture's two
// decisions, "is this press a drag yet?" and "is the pointer over the target?", are pinned by unit tests. Pointer
// Events give one path for mouse, pen and touch; the buttons stay the keyboard and screen-reader path (WCAG 2.5.7).

export interface DragPoint { x: number; y: number }
export interface DragBox { left: number; top: number; right: number; bottom: number }

/** A press must travel this far (CSS px) before it becomes a drag; less is a tap or a hold. */
export const DRAG_THRESHOLD_PX = 8;

/** True once the pointer has moved at least `threshold` px from where the press started. */
export function isDrag(start: DragPoint, now: DragPoint, threshold = DRAG_THRESHOLD_PX): boolean {
  return Math.hypot(now.x - start.x, now.y - start.y) >= threshold;
}

/** Point-in-box with optional slop; an empty (0 x 0) or missing box is never a hit (a hidden target measures 0). */
export function insideBox(point: DragPoint, box: DragBox | null | undefined, slop = 0): boolean {
  if (!box || box.right <= box.left || box.bottom <= box.top) return false;
  return point.x >= box.left - slop && point.x <= box.right + slop && point.y >= box.top - slop && point.y <= box.bottom + slop;
}

/** Whether the pointer is over the target element's measured box. */
export function overTarget(point: DragPoint, target: Element | null | undefined, slop = 0): boolean {
  return !!target && insideBox(point, target.getBoundingClientRect(), slop);
}

/** What the dock reports while a drag is live: which key, and whether it is over the target. */
export interface DockDragState<K extends string = string> { key: K; over: boolean }
