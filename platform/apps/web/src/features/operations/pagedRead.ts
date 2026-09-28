/** Read through the local API's row limit; every caller supplies deterministic ordering. */
export async function readAllRows<T>(readPage: (from: number, to: number) => PromiseLike<{data:T[] | null;error:unknown}>, size = 500): Promise<T[]> {
  const rows: T[]=[];
  for(let from=0;;from+=size) {
    const result=await readPage(from,from+size-1);
    if(result.error)throw new Error('load');
    const page=result.data??[];
    rows.push(...page);
    if(page.length<size)return rows;
  }
}
