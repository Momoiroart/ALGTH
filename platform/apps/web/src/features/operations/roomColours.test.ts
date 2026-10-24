import { describe, expect, it } from 'vitest';
import { roomPalette, roomColour, colourInk } from './roomColours';
import { schoolRooms } from './roomCatalog';
import { buildSafeDay } from './dayLanesModel';
describe('room colours', () => {
  it('gives every school room a distinct stable default and rejects unsafe styles', () => {
    expect(new Set(schoolRooms.map(roomColour)).size).toBe(18);
    expect(Object.keys(roomPalette).sort()).toEqual(schoolRooms.map(r=>r.name).sort());
    expect(roomColour({name:'SY1',colour:'url(unsafe)'})).toBe(roomPalette.SY1);
    expect(roomColour({name:'SY1',colour:'#aabbcc'})).toBe('#aabbcc');
  });
  it('keeps label contrast at least 4.5:1 across edited colours', () => {
    for(let n=0;n<=0xffffff;n+=7919) {
      const hex='#'+n.toString(16).padStart(6,'0');
      const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
      const l=.2126*c[0]+.7152*c[1]+.0722*c[2];
      expect(colourInk(hex)==='#000000'?(l+.05)/.05:1.05/(l+.05)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('carries edited colour through the safe day projection without private room fields', () => {
    const [entry]=buildSafeDay({sessions:[{id:'s',room_id:'r',starts_at:'2026-10-19T09:00:00+07:00',ends_at:'2026-10-19T10:00:00+07:00',status:'scheduled'}], rooms:[{id:'r',name:'SY1',branch:'Samyan',colour:'#123456',notes:'private'}],classes:[],profiles:[],selectedDate:'2026-10-19'});
    expect(entry.roomColour).toBe('#123456');
    expect(entry.roomName).toBe('SY1');
    expect(JSON.stringify(entry)).not.toContain('private');
  });
});
