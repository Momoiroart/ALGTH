import { expect,it } from 'vitest';
import { readAllRows } from './pagedRead';
it('reads beyond API1000 rows and handles exact-page boundaries without losing reports',async()=>{
  for(const length of [1000,1201]) {
    const rows=Array.from({length},(_,id)=>({id})); const ranges:number[][]=[];
    expect(await readAllRows(async(from,to)=>{ranges.push([from,to]);return{data:rows.slice(from,to+1),error:null};})).toEqual(rows);
    expect(ranges).toEqual([[0,499],[500,999],[1000,1499]]);
  }
});
it('does not report partial success if a later page fails',async()=>{
  await expect(readAllRows(async from=>({data:from?null:Array(500).fill(0),error:from?'denied':null}))).rejects.toThrow('load');
});
