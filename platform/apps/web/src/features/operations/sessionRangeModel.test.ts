import {describe,it,expect} from 'vitest';
import {rangeBounds,validRangeReceipt} from './sessionRangeModel';
describe('existing-meeting date range',()=>{
 it('uses inclusive Bangkok dates without stretching meeting time',()=>{expect(rangeBounds('2026-10-14','2026-10-28')).toEqual({start:'2026-10-13T17:00:00.000Z',end:'2026-10-28T17:00:00.000Z'});});
 it('rejects invalid dates and reversed selections',()=>{expect(rangeBounds('2026-02-30','2026-03-01')).toBeNull();expect(rangeBounds('2026-10-28','2026-10-14')).toBeNull();});
 it('requires a complete exact-ID receipt before declaring success',()=>{expect(validRangeReceipt({count:2,session_ids:['b','a']},['a','b'])).toBe(true);for(const receipt of [{count:2,session_ids:['a','a']},{count:2,session_ids:['a','c']},{count:1,session_ids:['a']}])expect(validRangeReceipt(receipt,['a','b'])).toBe(false);});
});
