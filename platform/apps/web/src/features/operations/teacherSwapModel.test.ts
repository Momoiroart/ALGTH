import {describe,it,expect} from 'vitest';
import {parseTeacherSwapPreview,validTeacherSwapDate,validTeacherSwapReceipt} from './teacherSwapModel';
const args={p_class:'class',p_from:'2030-01-01',p_teacher:'new'};
const fixture=(count=1)=>({class_id:'class',from:args.p_from,old_teacher:'old',new_teacher:'new',class_snapshot:{name:'Synthetic'},count,plans:Array.from({length:count},(_,i)=>({id:String(i),before:{starts_at:'2030-01-01T03:00:00Z',ends_at:'2030-01-01T04:00:00Z',teacher:'old',room:null},preview:{rows:[{}],settings:{},issues:[],warnings:[],round:null}})),skipped:[],issues:[],warnings:[]});
describe('teacher swap contract',()=>{
 it('keeps more than sixty meetings and the expected snapshot',()=>{const p=fixture(75);expect(parseTeacherSwapPreview(p,args)).toBe(p);expect(validTeacherSwapReceipt({class_id:'class',count:75,session_ids:p.plans.map(p=>p.id)},p)).toBe(true);});
 it('accepts class-only changes',()=>{const p=fixture(0);expect(parseTeacherSwapPreview(p,args)).toBe(p);expect(validTeacherSwapReceipt({class_id:'class',count:0,session_ids:[]},p)).toBe(true);});
 it('retains issue-only blocked meetings',()=>{const p=fixture();p.plans[0].preview={issues:[{reason:'edit-invalid'}],warnings:[]} as never;p.issues=[{id:'0',reason:'edit-invalid'}] as never;expect(parseTeacherSwapPreview(p,args)).toBe(p);p.issues=[];expect(()=>parseTeacherSwapPreview(p,args)).toThrow();});
 it('rejects mismatched context and duplicate meetings',()=>{expect(()=>parseTeacherSwapPreview(fixture(),{...args,p_teacher:'other'})).toThrow();const p=fixture(2);p.plans[1].id='0';expect(()=>parseTeacherSwapPreview(p,args)).toThrow();});
 it('requires exact receipts',()=>{const p=fixture(2);expect(validTeacherSwapReceipt({class_id:'class',count:2,session_ids:['0','0']},p)).toBe(false);expect(validTeacherSwapReceipt({class_id:'class',count:2,session_ids:['0','other']},p)).toBe(false);});
 it('requires a real future or today date',()=>{expect(validTeacherSwapDate('2030-02-30','2030-01-01')).toBe(false);expect(validTeacherSwapDate('2029-12-31','2030-01-01')).toBe(false);expect(validTeacherSwapDate('2030-01-01','2030-01-01')).toBe(true);});
});
