// Original approved Mok code master. No retired Meshy model or external art.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { writeFileSync } from 'node:fs';
import { FriendArt } from '../../../packages/lantern-art/src/index';
const svg = renderToStaticMarkup(<FriendArt friend="mok"/>).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" ');
writeFileSync(process.argv[2], svg);
