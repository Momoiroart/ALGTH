// Where keyboard focus goes when the side-quest tray changes (Relief 13 Nov 09:44): into the tray when it opens, so a
// keyboard or screen-reader user lands in it, and back to the Side quests button when it closes, whichever way it closed.
export type TrayFocusTarget = 'close' | 'toggle' | null;

export function trayFocusTarget(open: boolean, wasOpen: boolean): TrayFocusTarget {
  if (open && !wasOpen) return 'close';
  if (!open && wasOpen) return 'toggle';
  return null;
}

// The parts of an element this needs, so a test can hand it a small fake page.
export type InertNode = {
  tagName: string;
  parentElement: InertNode | null;
  children: ArrayLike<InertNode>;
  hasAttribute(name: string): boolean;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
};

// While the tray is open it is a modal dialog (Relief 13 Nov 10:37, WCAG 2.4.11): everything on the page outside it,
// up to <body>, goes inert, so Tab and Shift+Tab stay in the tray and nothing hidden under the dimmed page takes focus.
// `keep` spares a part beside the tray (the dimmed backdrop, which still closes it on a tap). Parts that were already
// inert stay as they were; the returned function frees only what this call made inert.
export function inertOutside(inside: InertNode, keep: (node: InertNode) => boolean = () => false): () => void {
  const made: InertNode[] = [];
  for (let node = inside; node.parentElement && node.tagName !== 'BODY'; node = node.parentElement) {
    for (const sibling of Array.from(node.parentElement.children)) {
      if (sibling === node || keep(sibling) || sibling.hasAttribute('inert')) continue;
      sibling.setAttribute('inert', '');
      made.push(sibling);
    }
  }
  return () => { for (const node of made) node.removeAttribute('inert'); };
}
