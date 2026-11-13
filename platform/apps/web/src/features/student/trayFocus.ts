// Where keyboard focus goes when the side-quest tray changes (Relief 13 Nov 09:44): into the tray when it opens, so a
// keyboard or screen-reader user lands in it, and back to the Side quests button when it closes, whichever way it closed.
export type TrayFocusTarget = 'close' | 'toggle' | null;

export function trayFocusTarget(open: boolean, wasOpen: boolean): TrayFocusTarget {
  if (open && !wasOpen) return 'close';
  if (!open && wasOpen) return 'toggle';
  return null;
}
