// Builder's preview of the H0 block engine (not part of the app): every sample in both looks, with what the runner
// prints. Serve: node ../../apps/web/node_modules/vite/bin/vite.js courses/posn/scripts/blocks-preview (from platform).
import { createRoot } from 'react-dom/client';
import { BlockView } from '../../src/blocks/BlockView.tsx';
import { runBlocks } from '../../src/blocks/run.ts';
import { samples } from '../../src/blocks/samples.ts';
import '../../src/trace.css';

createRoot(document.getElementById('root')!).render(
  <main style={{ fontFamily: 'system-ui', padding: 16, maxWidth: 960, margin: '0 auto', display: 'grid', gap: 24 }}>
    <h1>Block engine preview</h1>
    {samples.map(sample => (
      <section key={sample.id} data-sample={sample.id} style={{ display: 'grid', gap: 8 }}>
        <h2>{sample.title}</h2>
        {(['blockly', 'scratch'] as const).map(look => <BlockView key={look} program={sample.program} look={look} label={`${sample.title} (${look})`}/>)}
        <p>Output: <code>{runBlocks(sample.program).output.join(' ')}</code></p>
      </section>
    ))}
  </main>,
);
