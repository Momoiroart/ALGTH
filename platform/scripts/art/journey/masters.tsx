// Offline asset build only. Render the unchanged approved SVG masters, no browser.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { FriendArt } from '../../../packages/lantern-art/src/index';

const output = resolve(process.argv[2]);
mkdirSync(output, { recursive: true });
for (const friend of ['wun', 'tao', 'young'] as const) {
  let svg = renderToStaticMarkup(<FriendArt friend={friend}/>);
  svg = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" ');
  writeFileSync(resolve(output, `${friend}-master.svg`), svg);
}
