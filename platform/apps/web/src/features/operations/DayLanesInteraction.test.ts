import { dom,elementsIn,find,reactProps,removeDom,resetDom,settle } from './payDialogTestDom';
import { act,createElement,useState } from 'react';
import { createRoot,type Root } from 'react-dom/client';
import { afterAll,afterEach,describe,expect,it,vi } from 'vitest';
import { DenseDayAgenda, type DayAgendaFilters } from './DenseDayAgenda';
import { DayLanes } from './DayLanes';
import { buildSafeDay } from './dayLanesModel';
import { readFileSync } from 'node:fs';
const uuid=(n:number)=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const sessions=Array.from({ length:70 },(_,n)=>({ id:uuid(n),class_id:uuid(100+n),teacher_id:uuid(200+n),room_id:uuid(300+n%3),starts_at:'2026-10-05T10:00:00+07:00',ends_at:'2026-10-05T11:30:00+07:00',status:'scheduled' }));
const props={ sessions,allSessions:sessions,classes:Array.from({ length:110 },(_,n)=>({ id:uuid(100+n),code:`AA${100+n}`,name:'CHILD_CANARY' })),profiles:sessions.map(s=>({ id:s.teacher_id,display_name:'Demo Teacher' })),
  rooms:[{ id:uuid(300),name:'SY1',branch:'Samyan',allow_shared:true },{ id:uuid(301),name:'PK1',branch:'Pinklao' },{ id:uuid(302),name:'EK1',branch:'Eakamai' }],selectedDate:'2026-10-05',locale:'en' as const };
let root:Root|undefined;
async function mount() {
  const node=dom.document.createElement('div');dom.document.body.appendChild(node);root=createRoot(node as unknown as HTMLElement);
  const onSelectSession=vi.fn();
  await act(async()=>{ root!.render(createElement(DenseDayAgenda,{ ...props,onSelectSession }));await settle(); });
  return onSelectSession;
}
const click=(label:string)=>act(async()=>{reactProps(find(e=>e.tagName==='BUTTON'&&e.textContent===label)).onClick();await settle();});
const cards=()=>elementsIn(dom.document.body).filter(e=>e.tagName==='BUTTON' && ['day-lane-card','dense-day-session'].includes(reactProps(e).className));
afterEach(async()=>{if(root) await act(async()=>root!.unmount());root=undefined;resetDom();});afterAll(removeDom);
describe('shared day state and native detail actions',()=>{
  it.each([true,false])('recovers focus after refresh removes the inspected meeting (empty=%s)',async empty=>{
    await mount(); const entries=buildSafeDay({...props,sessions:sessions.slice(0,2).map(s=>({...s,ends_at:'2026-10-05T11:00:00+07:00'}))});
    const render=async(rows:typeof entries)=>{await act(async()=>{root!.render(createElement(DayLanes,{entries:rows,day:props.selectedDate,mode:'rooms',scale:2,locale:'en',conflicts:new Map(),onSelect:vi.fn(),report:()=>null}));await settle();});};
    await render(entries); const selected=cards()[0];
    await act(async()=>{reactProps(selected).onClick({currentTarget:selected});await settle();});
    expect(dom.document.activeElement?.textContent).toBe('Open meeting');
    const selectedId=reactProps(selected)['data-session-id'];
    await render(empty?[]:entries.filter(entry=>entry.session.id!==selectedId));
    expect(find(e=>e.getAttribute('class')==='day-lane-inspection')===null).toBe(true);
    expect(dom.document.activeElement?.getAttribute('aria-label')).toBe('Rooms');
    await render(entries);expect(find(e=>e.getAttribute('class')==='day-lane-inspection')).toBeNull();
  });
  it('does not steal an unrelated control focus when refresh removes the preview',async()=>{
    await mount();const entries=buildSafeDay({...props,sessions:[{...sessions[0],ends_at:'2026-10-05T11:00:00+07:00'}]});
    const render=async(rows:typeof entries)=>{await act(async()=>{root!.render(createElement(DayLanes,{entries:rows,day:props.selectedDate,mode:'rooms',scale:2,locale:'en',conflicts:new Map(),onSelect:vi.fn(),report:()=>null}));await settle();});};
    await render(entries);await act(async()=>{reactProps(cards()[0]).onClick({currentTarget:cards()[0]});await settle();});
    const filter=dom.document.createElement('input');dom.document.body.appendChild(filter);filter.focus();
    await render([]);expect(dom.document.activeElement).toBe(filter);
  });
  it('inspects a compact meeting in flow before opening it, without covering its neighbour',async()=>{
    await mount(); const onSelect=vi.fn();
    const entries=buildSafeDay({...props,sessions:sessions.slice(0,2).map(s=>({...s,ends_at:'2026-10-05T11:00:00+07:00'}))});
    await act(async()=>{root!.render(createElement(DayLanes,{entries,day:props.selectedDate,mode:'rooms',scale:2,locale:'en',conflicts:new Map(),onSelect,report:()=>null}));await settle();});
    const selected=cards().find(card=>reactProps(card)['data-session-id']===entries[0].session.id)!;
    selected.focus();
    await act(async()=>{reactProps(selected).onClick({currentTarget:selected});await settle();});
    expect(onSelect).not.toHaveBeenCalled();
    const inspection=find(e=>e.getAttribute('class')==='day-lane-inspection');expect(inspection).not.toBeNull();
    expect(inspection?.textContent).toContain('AA100'); expect(inspection?.textContent).toContain('Demo Teacher');
    expect(dom.document.activeElement?.textContent).toBe('Open meeting');
    await act(async()=>{reactProps(find(e=>e.tagName==='BUTTON'&&e.textContent==='Close preview')).onClick();await settle();});
    expect(dom.document.activeElement).toBe(selected); expect(find(e=>e.getAttribute('class')==='day-lane-inspection')).toBeNull();
    await act(async()=>{reactProps(selected).onClick({currentTarget:selected});await settle();});
    await act(async()=>{reactProps(find(e=>e.tagName==='BUTTON'&&e.textContent==='Open meeting')).onClick();await settle();});
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(entries[0].session);
    const css=readFileSync(new URL('./day-lanes.css',import.meta.url),'utf8');
    expect(css).not.toMatch(/width:240px!important/);
    expect(cards()).toHaveLength(2);
  });
  it('keeps phone chronological cards direct-opening even when the timeline model marks them compact',async()=>{
    Object.assign(window,{matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}})});
    try {
      await mount();const onSelect=vi.fn(),entries=buildSafeDay({...props,sessions:[{...sessions[0],ends_at:'2026-10-05T11:00:00+07:00'}]});
      await act(async()=>{root!.render(createElement(DayLanes,{entries,day:props.selectedDate,mode:'rooms',scale:2,locale:'en',conflicts:new Map(),onSelect,report:()=>null}));await settle();});
      await act(async()=>{reactProps(cards()[0]).onClick();await settle();});
      expect(onSelect).toHaveBeenCalledExactlyOnceWith(entries[0].session);
      expect(find(e=>e.getAttribute('class')==='day-lane-inspection')).toBeNull();
    } finally {Reflect.deleteProperty(window,'matchMedia');}
  });
  it('uses a refreshed meeting in the preview and clears the selection when filters remove it',async()=>{
    await mount();const onSelect=vi.fn(),entries=buildSafeDay({...props,sessions:[{...sessions[0],ends_at:'2026-10-05T11:00:00+07:00'}]});
    const render=async (rows:typeof entries)=>{await act(async()=>{root!.render(createElement(DayLanes,{entries:rows,day:props.selectedDate,mode:'rooms',scale:2,locale:'en',conflicts:new Map(),onSelect,report:()=>null}));await settle();});};
    await render(entries);await act(async()=>{reactProps(cards()[0]).onClick();await settle();});
    const fresh={...entries[0],teacherName:'Changed Teacher',session:{...entries[0].session,status:'cancelled'}};
    await render([fresh]);expect(find(e=>e.getAttribute('class')==='day-lane-inspection')?.textContent).toContain('Changed Teacher');
    await act(async()=>{reactProps(find(e=>e.tagName==='BUTTON'&&e.textContent==='Open meeting')).onClick();await settle();});
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(fresh.session);
    await render([]);await render([fresh]);expect(find(e=>e.getAttribute('class')==='day-lane-inspection')).toBeNull();
  });
  it('keeps warnings, cancellation, sharing and report status outside the compact detail disclosure',async()=>{
    await mount();
    const entries=buildSafeDay({...props,sessions:sessions.slice(0,3).map((s,n)=>({...s,ends_at:'2026-10-05T11:00:00+07:00',status:n===2?'cancelled':'scheduled'}))});
    await act(async()=>{root!.render(createElement(DayLanes,{entries,day:props.selectedDate,mode:'rooms',scale:2,locale:'en',conflicts:new Map([
      [entries[0].session.id,{teacher:true,room:true,shared:false}],[entries[1].session.id,{teacher:false,room:false,shared:true}],
    ]),onSelect:vi.fn(),report:()=>createElement('span',{className:'day-report-indicator'},'Submitted')}));await settle();});
    expect(cards().every(c=>reactProps(c)['data-compact']===true)).toBe(true);
    const css=readFileSync(new URL('./day-lanes.css',import.meta.url),'utf8');
    const hidden=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([,selector,body])=>selector.includes('[data-compact=true]')&&body.includes('clip-path:inset(50%)'));
    // A compact disclosure may hide only explicitly named secondary details.
    // The browser/deck gate still verifies actual geometry and computed styles.
    expect(hidden).toHaveLength(1);expect(hidden[0][1].trim().endsWith('> .day-lane-detail')).toBe(true);
    for(const label of ['Teacher overlap','Room overlap','Allowed shared room','Cancelled','Submitted']) {
      const matching=cards().flatMap(c=>elementsIn(c)).filter(e=>e.textContent===label);
      expect(matching.length,label).toBeGreaterThan(0);
      expect(matching.some(e=>{for(let at=e;at&&reactProps(at).className!=='day-lane-card';at=at.parentElement as typeof e) if(String(reactProps(at).className).split(' ').includes('day-lane-detail'))return false;return true;}),label).toBe(true);
    }
  });
  it('starts with all 70 in the list, defaults the first timeline to one branch, preserves explicit filters',async()=>{
    await mount(); expect(cards()).toHaveLength(70); expect(dom.document.body.textContent).not.toContain('CHILD_CANARY');
    expect(cards()[0].textContent).toContain('Demo Teacher');expect(cards()[0].textContent).toContain('Samyan');
    expect(dom.document.body.textContent).toContain('46 meetings with conflicts');
    await click('Rooms');expect(cards()).toHaveLength(24);
    expect(cards()[0].textContent).toContain('Demo Teacher');expect(cards()[0].textContent).toContain('Samyan');
    const select=find(e=>e.tagName==='SELECT');
    await act(async()=>{reactProps(select).onChange({ target:{ value:'branch:pinklao' } });await settle();});
    await click('Teachers'); expect(cards()).toHaveLength(23); expect(reactProps(select).value).toBe('branch:pinklao');
    await click('List');expect(cards()).toHaveLength(23);expect(reactProps(select).value).toBe('branch:pinklao');
    await click('Show all classes');await click('Rooms');expect(cards()).toHaveLength(70);
  });
  it('keeps search across views and opens the same meeting with no identity fields',async()=>{
    const onSelect=await mount();
    await act(async()=>{reactProps(find(e=>e.tagName==='INPUT')).onChange({ target:{ value:'AA169' } });await settle();});
    expect(cards()).toHaveLength(1);await click('Teachers');expect(cards()).toHaveLength(1);
    await act(async()=>{reactProps(cards()[0]).onClick();await settle();});
    expect(onSelect).toHaveBeenCalledOnce();expect(onSelect.mock.calls[0][0].id).toBe(uuid(69));
    expect(JSON.stringify(onSelect.mock.calls[0][0])).not.toContain('PRIVATE');
  });
  it('provides 70 distinct keyboard-native buttons in the timeline, including long shared overlaps',async()=>{
    await mount(); await click('Rooms');await click('Show all classes');
    expect(cards()).toHaveLength(70);
    expect(new Set(cards().map(c=>reactProps(c)['data-session-id'])).size).toBe(70);
    expect(cards().every(c=>c.tagName==='BUTTON'&&reactProps(c).type==='button')).toBe(true);
    await click('More space');expect(cards()).toHaveLength(70);
  });
  it('counts only displayed conflicted meetings while retaining hidden meetings as conflict context',async()=>{
    await mount();
    await act(async()=>{root!.render(createElement(DenseDayAgenda,{...props,sessions:[sessions[0]],onSelectSession:vi.fn()}));await settle();});
    expect(cards()).toHaveLength(1);
    expect(elementsIn(dom.document.body).filter(e=>e.tagName==='P'&&reactProps(e).className==='day-conflict day-conflict-total')).toHaveLength(0);
    const other={...sessions[0],id:uuid(999),room_id:uuid(301)};
    await act(async()=>{root!.render(createElement(DenseDayAgenda,{...props,sessions:[sessions[0]],allSessions:[sessions[0],other],onSelectSession:vi.fn()}));await settle();});
    expect(find(e=>e.tagName==='P'&&reactProps(e).className==='day-conflict day-conflict-total')!.textContent).toContain('1 meeting with a conflict');
    await act(async()=>{reactProps(find(e=>e.tagName==='INPUT')).onChange({target:{value:'no match'}});await settle();});
    expect(elementsIn(dom.document.body).filter(e=>e.tagName==='P'&&reactProps(e).className==='day-conflict day-conflict-total')).toHaveLength(0);
  });
  it.each([undefined,''] as const)('defaults controlled lanes only before an explicit branch choice (%s)',async branchKey=>{
    await mount();
    function Controlled() {
      const [filters,onFilters]=useState<DayAgendaFilters>(branchKey===undefined?{}:{branchKey});
      return createElement(DenseDayAgenda,{...props,filters,onFilters,onSelectSession:vi.fn()});
    }
    await act(async()=>{root!.render(createElement(Controlled));await settle();});
    await click('Rooms');expect(cards()).toHaveLength(branchKey===undefined?24:70);
    if(branchKey===undefined) await click('Show all classes');
    await click('Teachers');expect(cards()).toHaveLength(70);
  });
  it('keeps an explicit room carried from Week when first opening lanes',async()=>{
    await mount();const onFilters=vi.fn();
    await act(async()=>{root!.render(createElement(DenseDayAgenda,{...props,filters:{roomId:uuid(301)},onFilters,onSelectSession:vi.fn()}));await settle();});
    expect(cards()).toHaveLength(23);
    await click('Rooms');expect(cards()).toHaveLength(23);
    expect(onFilters).not.toHaveBeenCalled();
  });
  it.each(['empty','loading'])('defaults the active lanes when a first %s day becomes available',async initial=>{
    await mount();
    await act(async()=>{root!.render(createElement(DenseDayAgenda,{...props,sessions:[],unavailableText:initial==='loading'?'Loading':undefined,onSelectSession:vi.fn()}));await settle();});
    await click('Rooms'); expect(cards()).toHaveLength(0);
    await act(async()=>{root!.render(createElement(DenseDayAgenda,{...props,onSelectSession:vi.fn()}));await settle();});
    expect(cards()).toHaveLength(24);
  });
  it('keeps automatic branch selection local rather than notifying shared filters',async()=>{
    await mount(); const onFilters=vi.fn();
    await act(async()=>{root!.render(createElement(DenseDayAgenda,{...props,filters:{},onFilters,onSelectSession:vi.fn()}));await settle();});
    await click('Rooms'); expect(cards()).toHaveLength(24);
    expect(onFilters).not.toHaveBeenCalled();
  });
  it('makes the displayed automatic branch explicit when picking its room',async()=>{
    await mount();
    function Controlled() {
      const [filters,onFilters]=useState<DayAgendaFilters>({});
      return createElement(DenseDayAgenda,{...props,filters,onFilters,onSelectSession:vi.fn()});
    }
    await act(async()=>{root!.render(createElement(Controlled));await settle();});
    await click('Rooms');
    const selects=elementsIn(dom.document.body).filter(e=>e.tagName==='SELECT');
    const branch=reactProps(selects[0]).value;
    await act(async()=>{reactProps(selects[1]).onChange({target:{value:uuid(300)}});await settle();});
    expect(reactProps(selects[0]).value).toBe(branch);
    expect(cards()).toHaveLength(24);
  });
});
