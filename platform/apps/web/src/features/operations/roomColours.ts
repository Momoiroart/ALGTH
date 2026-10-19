/** Defaults remain stable across old clients and rooms created later. */
export const roomPalette: Record<string, string> = {'SY1': '#2563EB', 'SY2': '#0891B2', 'SY3': '#7C3AED', 'PK1': '#BE123C', 'PK2': '#C2410C', 'PK3': '#A16207', 'PK4': '#DB2777', 'EK1': '#15803D', 'EK2': '#0F766E', 'EK3': '#4D7C0F', 'Z1': '#4338CA', 'Z2': '#A21CAF', 'Z3': '#0369A1', 'Z4': '#B45309', 'Z5': '#7E22CE', 'Z6': '#047857', 'Z7': '#9F1239', 'Z8': '#475569'};
export const roomColour = (room?: { name?: string; colour?: string }) => /^#[0-9a-f]{6}$/i.test(room?.colour ?? '') ? room!.colour! : roomPalette[room?.name ?? ''] ?? '#475569';
export function colourInk(hex: string) {
  const rgb = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255).map(c => c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
  return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2] > .179 ? '#000000' : '#FFFFFF';
}
