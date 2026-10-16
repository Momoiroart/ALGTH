import {describe,it,expect} from 'vitest';
import {invalidScheduleFields,scheduleSwapArgs,parseScheduleSwapPreview,validScheduleSwapReceipt,type ScheduleSwapDraft} from './scheduleSwapModel';
const draft:ScheduleSwapDraft={from:'2030-01-01',weekdays:[1,3],time:'10:00',minutes:'90',teacher:'teacher',room:'room',countMode:'keep',count:'',share:false,mixed:'',reason:'Weekly timetable changed'};
const args=scheduleSwapArgs('class',draft);
const preview=(count=1)=>({class_id:'class',from:draft.from,class_snapshot:{name:'Synthetic'},count,cancelled:[{id:'old',starts_at:'2030-01-01T03:00:00Z',ends_at:'2030-01-01T04:30:00Z',teacher_id:'teacher',room_id:'room'}],meetings:Array.from({length:count},()=>({starts_at:'2030-01-03T03:00:00Z',minutes:90,teacher_id:'teacher',room_id:'room',share_room:false,mixed_pay:null})),skipped:[],issues:[],warnings:[]});
describe('schedule replacement contract',()=>{
 it('defaults count to eligible meetings and sends explicit count only when chosen',()=>{expect(args.p_count).toBeNull();expect(scheduleSwapArgs('class',{...draft,countMode:'explicit',count:'75'}).p_count).toBe(75);});
 it('rejects invalid weekdays, past date, empty reason and count above500',()=>{expect(invalidScheduleFields({...draft,weekdays:[],from:'2029-01-01',reason:'',countMode:'explicit',count:'501'},'2030-01-01')).toEqual(['from','weekdays','count','reason']);expect(invalidScheduleFields({...draft,weekdays:[1,1]},'2030-01-01')).toContain('weekdays');});
 it('requires a room for sharing and mixing',()=>{expect(invalidScheduleFields({...draft,room:'',share:true},'2030-01-01')).toContain('room');});
 it('keeps raw snapshot and supports more than60 meetings',()=>{const p=preview(75);expect(parseScheduleSwapPreview(p,args)).toBe(p);});
 it('keeps blocked zero-count previews visible',()=>{const p=preview(0);p.issues=[{reason:'no-eligible-meetings'}] as never;expect(parseScheduleSwapPreview(p,args)).toBe(p);});
 it('keeps cap and insufficient-date issues even when proposed count is shorter than requested',()=>{for(const reason of ['too-many-meetings','insufficient-dates']){const p=preview(0);p.count=501;p.issues=[{reason}] as never;expect(parseScheduleSwapPreview(p,args)).toBe(p);}});
 it('rejects mismatched previews and duplicate receipt identifiers',()=>{expect(()=>parseScheduleSwapPreview(preview(),{...args,p_teacher:'other'})).toThrow();const p=preview(2);expect(validScheduleSwapReceipt({class_id:'class',count:2,cancelled_ids:['old'],session_ids:['a','a']},p)).toBe(false);expect(validScheduleSwapReceipt({class_id:'class',count:2,cancelled_ids:['old'],session_ids:['a','b']},p)).toBe(true);});
});
