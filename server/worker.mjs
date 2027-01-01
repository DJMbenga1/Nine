import { parentPort, workerData } from 'node:worker_threads';
import { inspectRun } from '../.balance/verifier.mjs';
try {
  parentPort.postMessage(inspectRun(workerData.day, workerData.steps, workerData.deal));
} catch {
  parentPort.postMessage(null);
}
