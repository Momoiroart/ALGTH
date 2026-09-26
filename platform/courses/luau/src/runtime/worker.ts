import { executeCode } from './engine.mjs';

self.onmessage = async (event: MessageEvent) => {
  self.postMessage({ type: 'started' });
  const result = await executeCode(event.data.code, event.data.initial);
  self.postMessage({ type: 'result', result });
};
self.postMessage({ type: 'ready' });
