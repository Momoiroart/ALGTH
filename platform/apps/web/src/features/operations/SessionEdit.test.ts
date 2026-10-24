import { dom, find, reactProps, removeDom, resetDom, settle } from './payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionEdit } from './SessionEdit';
import { sessionEditEn as copy } from '../../i18n/session-edit.en';
import type { OpsData } from './useOps';
const mock=vi.hoisted(()=>({rpc:vi.fn()}));
vi.mock('../../lib/backend-client',()=>({getSupabaseClient:async()=>({rpc:mock.rpc})}));
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>({locale:'en',session:{user:{id:'admin'}},profile:{org_id:'org'}})}));
const session={id:'meeting',class_id:'class',teacher_id:'teacher',room_id:'room',starts_at:'2030-01-01T03:00:00Z',ends_at:'2030-01-01T04:30:00Z'};
const data={classes:[{id:'peer-class',name:'Synthetic peer'}],profiles:[{id:'teacher',display_name:'Synthetic Teacher',status:'active'}],user_roles:[{user_id:'teacher',role:'teacher'}],rooms:[{id:'room',name:'Synthetic Room',branch:'Samyan',active:true}]} as unknown as OpsData;
const preview=(issues:unknown[]=[],warnings:unknown[]=[])=>({data:{scheduling_version:3,rows:[{shared:true,mixed:{group_id:'group',pay_mode:'highest',members:[{id:'peer',class_id:'peer-class',starts_at:'2030-01-01T03:00:00Z',ends_at:'2030-01-01T04:30:00Z'}]}}],issues,warnings,settings:{token:'checked'},round:null}});
let root:Root|undefined,client:QueryClient;const onSaved=vi.fn(),onLocked=vi.fn();
async function mount(edited:Record<string,unknown>=session){const node=dom.document.createElement('div');dom.document.body.appendChild(node);root=createRoot(node as unknown as HTMLElement);client=new QueryClient({defaultOptions:{queries:{retry:false}}});await act(async()=>{root!.render(createElement(QueryClientProvider,{client},createElement(MemoryRouter,null,createElement(SessionEdit,{session:edited,data,disabled:false,onSaved,onLocked}))));await settle();});}
const button=(text:string)=>find(e=>e.tagName==='BUTTON'&&e.textContent===text);
const click=(text:string)=>act(async()=>{await reactProps(button(text)).onClick();await settle();});
const change=(name:string,value:string|boolean)=>act(async()=>{reactProps(find(e=>['INPUT','SELECT','TEXTAREA'].includes(e.tagName)&&reactProps(e).name===name)).onChange({target:{value,checked:value}});await settle();});
beforeEach(()=>{mock.rpc.mockReset();onSaved.mockReset();onLocked.mockReset();resetDom();});
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;client?.clear();resetDom();});afterAll(removeDom);
describe('checked existing-session editing',()=>{
 it('associates reason help, character limit and no-names warning with the field',async()=>{
   await mount();
   const field=find(e=>e.tagName==='TEXTAREA'&&reactProps(e).name==='changeReason');
   const help=find(e=>e.tagName==='P'&&reactProps(e).id===reactProps(field)['aria-describedby'])!;
   expect(help.textContent).toContain('500');
   expect(help.textContent).toContain('Do not enter a child’s name or any person’s name');
 });
 it('keeps the reviewed reason on a lost-reply retry and leaves preview inputs unchanged',async()=>{
   mock.rpc.mockResolvedValueOnce(preview()).mockResolvedValueOnce({error:{message:'Lost reply'}}).mockResolvedValueOnce({data:{id:'meeting'}});
   await mount(); await change('changeReason','  School request  '); await click(copy.check);
   expect(mock.rpc.mock.calls[0][1]).not.toHaveProperty('p_reason');
   await click(copy.save); const sent=mock.rpc.mock.calls[1][1]; expect(sent.p_reason).toBe('School request');
   await click(copy.retry); expect(mock.rpc.mock.calls[2][1]).toBe(sent);
 });

 it('rejects an accidental multi-week range before asking to mix meetings',async()=>{mock.rpc.mockResolvedValue(preview());await mount();await change('minutes','20250');await change('mixedPay','highest');await click(copy.check);expect(mock.rpc).not.toHaveBeenCalled();});
 it('moves the end with the start across dates while retaining duration, then resets without saving',async()=>{
   await mount(); await change('start','2030-01-03T23:30');
   const end=()=>find(e=>e.tagName==='OUTPUT')?.textContent;
   expect(end()).toContain('01:00');
   await change('minutes','120'); expect(end()).toContain('01:30');
   await change('mixedPay','highest'); await click(copy.reset);
   expect(end()).toContain('11:30');
   expect(reactProps(find(e=>e.tagName==='SELECT'&&reactProps(e).name==='mixedPay')).value).toBe('');
   expect(mock.rpc).not.toHaveBeenCalled(); expect(onSaved).not.toHaveBeenCalled();
 });
 it('exposes the single-meeting scope and a before/after review before saving',async()=>{
   mock.rpc.mockResolvedValue(preview()); await mount();
   expect(find(e=>e.tagName==='H3'&&e.textContent===copy.title)).not.toBeNull();
   expect(dom.document.body.textContent).toContain(copy.scope);
   expect(find(e=>e.tagName==='TABLE')).toBeNull(); await change('start','2030-01-02T10:00'); await click(copy.check);
   expect(find(e=>e.tagName==='TABLE')).not.toBeNull();
   expect(dom.document.body.textContent).toContain(copy.before); expect(dom.document.body.textContent).toContain(copy.after);
   expect(dom.document.body.textContent).toContain(copy.changedLabel); expect(onSaved).not.toHaveBeenCalled();
   expect(mock.rpc.mock.calls[0][1]).toMatchObject({p_starts_at:'2030-01-02T03:00:00.000Z',p_ends_at:'2030-01-02T04:30:00.000Z'});
 });
 it('previews a partial mix and selected sharing, then saves the existing meeting identity',async()=>{mock.rpc.mockResolvedValueOnce(preview()).mockResolvedValueOnce({data:{id:'meeting'}});await mount();await change('start','2030-01-01T10:15');await change('shareRoom',true);await change('mixedPay','highest');await click(copy.check);expect(mock.rpc.mock.calls[0]).toEqual(['preview_session_edit',expect.objectContaining({p_id:'meeting',p_starts_at:'2030-01-01T03:15:00.000Z',p_ends_at:'2030-01-01T04:45:00.000Z',p_share:true,p_mode:'highest'})]);expect(dom.document.body.textContent).toContain('Synthetic peer');expect(dom.document.body.textContent).toContain(copy.shared);await click(copy.save);expect(mock.rpc.mock.calls[1]).toEqual(['save_session_edit',expect.objectContaining({p_id:'meeting',p_expected_settings:{token:'checked'},p_request:expect.any(String)})]);expect(onSaved).toHaveBeenCalledTimes(1);});
 it('links the edited meeting and each mixed class to its selected class record',async()=>{mock.rpc.mockResolvedValue(preview());await mount();const direct=find(e=>e.tagName==='A'&&e.textContent===copy.openClass);expect(direct?.getAttribute('href')).toBe('/admin/classes?class=class');await change('mixedPay','highest');await click(copy.check);expect(find(e=>e.tagName==='A'&&e.textContent==='Synthetic peer')?.getAttribute('href')).toBe('/admin/classes?class=peer-class');});
 it('sharing alone does not approve a teacher conflict',async()=>{mock.rpc.mockResolvedValue(preview([{row:1,reason:'teacher-conflict'}]));await mount();await change('shareRoom',true);await click(copy.check);expect(button(copy.save)).toBeNull();expect(onSaved).not.toHaveBeenCalled();});
 it('requires travel acknowledgment and resets it on recheck',async()=>{mock.rpc.mockResolvedValue(preview([],[{row:1,reason:'travel',branch:'samyan',other_branch:'pinklao',starts_at:'2030-01-01T01:00:00Z',ends_at:'2030-01-01T02:00:00Z',gap_minutes:120}]));await mount();await click(copy.check);expect(reactProps(button(copy.save)).disabled).toBe(true);const ack=()=>find(e=>e.tagName==='INPUT'&&e.parentElement?.textContent===copy.acknowledge);await act(async()=>{reactProps(ack()).onChange({target:{checked:true}});await settle();});expect(reactProps(button(copy.save)).disabled).toBe(false);await click(copy.edit);await click(copy.check);expect(reactProps(ack()).checked).toBe(false);});
 it('locks choices after a lost reply and retries exactly the same save',async()=>{mock.rpc.mockResolvedValueOnce(preview()).mockResolvedValueOnce({error:{message:'Lost reply'}}).mockResolvedValueOnce({data:{id:'meeting'}});await mount();await click(copy.check);await click(copy.save);expect(dom.document.body.textContent).toContain(copy.uncertain);expect(onLocked).toHaveBeenLastCalledWith(true);expect(button(copy.edit)).toBeNull();const first=mock.rpc.mock.calls[1][1];await click(copy.retry);expect(mock.rpc.mock.calls[2][1]).toBe(first);expect(onSaved).toHaveBeenCalledTimes(1);});
 it('keeps draft choices when a stale calendar requires a new preview',async()=>{mock.rpc.mockResolvedValueOnce(preview()).mockResolvedValueOnce({error:{code:'40001'}});await mount();await change('mixedPay','separate');await click(copy.check);await click(copy.save);expect(dom.document.body.textContent).toContain(copy.changed);expect(reactProps(find(e=>e.tagName==='SELECT'&&reactProps(e).name==='mixedPay')).value).toBe('separate');expect(button(copy.check)).not.toBeNull();expect(onSaved).not.toHaveBeenCalled();});
 it('identifies an invalid time range accessibly before any RPC and clears it after correction',async()=>{await mount();await change('minutes','0');await click(copy.check);expect(mock.rpc).not.toHaveBeenCalled();expect(dom.document.body.textContent).toContain(copy.invalid);expect(dom.document.body.textContent).toContain(copy.invalidTime);const end=()=>find(e=>e.tagName==='INPUT'&&reactProps(e).name==='minutes');expect(reactProps(end())['aria-invalid']).toBe(true);expect(reactProps(end())['aria-describedby']).toBeTruthy();await change('minutes','90');expect(reactProps(end())['aria-invalid']).toBe(false);});
 // Relief 8 Oct 22:46 N and M: a grouped meeting's real pay choice is the start, the Before value and what Reset restores;
 // a new room never keeps the old room's sharing.
 it('starts a grouped meeting from its pay choice, shows it as Before, and Reset restores it (Relief N)',async()=>{
   mock.rpc.mockResolvedValue(preview()); await mount({...session,mixed_group_id:'group',mixed_pay_mode:'highest'});
   const mode=()=>reactProps(find(e=>e.tagName==='SELECT'&&reactProps(e).name==='mixedPay')).value;
   expect(mode()).toBe('highest');
   await change('mixedPay','separate'); await click(copy.reset); expect(mode()).toBe('highest');
   await change('start','2030-01-02T10:00'); await click(copy.check);
   const row=find(e=>e.tagName==='TR'&&String(e.textContent).includes('If this teacher has overlapping classes'));
   expect(row).not.toBeNull(); expect(String(row!.textContent)).not.toContain('Keep separate');
   expect(mock.rpc.mock.calls[0][1].p_mode).toBe('highest');
 });
 it('clears the sharing request when the room changes and keeps it when the room comes back (Relief M)',async()=>{
   await mount({...session,room_share_requested:true});
   const share=()=>reactProps(find(e=>e.tagName==='INPUT'&&reactProps(e).name==='shareRoom')).checked;
   expect(share()).toBe(true);
   await change('room',''); expect(share()).toBe(false);
   await change('room','room'); expect(share()).toBe(true);
 });
 it('offers no empty pay choice for a mixed meeting, and any move clears the sharing request (Relief S, P3 4)',async()=>{
   await mount({...session,mixed_group_id:'group',mixed_pay_mode:'separate',room_share_requested:true});
   const select=find(e=>e.tagName==='SELECT'&&reactProps(e).name==='mixedPay')!;
   expect([...String(select.textContent)].length).toBeGreaterThan(0);
   expect(String(select.textContent)).not.toContain('Keep separate');
   const share=()=>reactProps(find(e=>e.tagName==='INPUT'&&reactProps(e).name==='shareRoom')).checked;
   expect(share()).toBe(true); await change('start','2030-01-02T10:00'); expect(share()).toBe(false);
 });
});
