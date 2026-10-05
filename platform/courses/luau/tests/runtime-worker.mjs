import { parentPort, workerData } from 'node:worker_threads';
import { executeCode } from '../src/runtime/engine.mjs';
parentPort.postMessage(await executeCode(workerData.source, workerData.initial, ...(workerData.practice ? [workerData.practice] : [])));
