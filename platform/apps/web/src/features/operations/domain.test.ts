import {describe,it,expect} from 'vitest';
import {estimatePay,payPeriod,exportICS} from './domain';
describe('observed provisional pay rules',()=>{
 const base={kind:'regular' as const,level:'python-start',minutes:90,attendance:1,english:false,ta:false};
 it('preserves base, scaled bonuses, TA, CUD and IL',()=>{expect(estimatePay(base)).toBe(600);expect(estimatePay({...base,minutes:180,attendance:3,english:true})).toBe(1600);expect(estimatePay({...base,minutes:180,attendance:3,english:true,ta:true})).toBe(800);expect(estimatePay({...base,kind:'CUD',english:true,attendance:4,ta:true})).toBe(450);expect(estimatePay({...base,kind:'IL',minutes:60})).toBe(300);expect(estimatePay({...base,minutes:100,ta:true})).toBe(333.33);});
 it('handles month/year/leap boundaries',()=>{expect(payPeriod('2026-12-16')).toEqual({start:'2026-12-16',end:'2026-12-31',payday:'2027-01-01'});expect(payPeriod('2024-02-20').end).toBe('2024-02-29');expect(payPeriod('2026-09-15').payday).toBe('2026-09-16');});
 it('exports escaped events with previous-date 08:00 Bangkok reminder',()=>{const text=exportICS([{id:'test',starts_at:'2026-09-26T03:00:00Z',ends_at:'2026-09-26T04:30:00Z',name:'A, B\nX',room:'R;1'}]);expect(text).toContain('TRIGGER;VALUE=DATE-TIME:20260925T010000Z');expect(text).toContain('SUMMARY:A\\, B\\nX');expect(text).toContain('DTEND:20260926T043000Z');});
});
