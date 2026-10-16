// Original synthetic default explorers; no student records or browser capture.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Avatar } from '../../../apps/web/src/features/student/Avatar';
const output=resolve(process.argv[2]);mkdirSync(output,{recursive:true});
for(const kind of ['human','robot','alien'] as const) {
 const svg=renderToStaticMarkup(<Avatar value={{kind}} decorative bare size={1024}/>);
 writeFileSync(resolve(output,`${kind}-master.svg`),svg);
}
