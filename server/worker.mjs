import { parentPort, workerData } from 'node:worker_threads';
import { verify } from '../.balance/verifier.mjs';
try {
  parentPort.postMessage(verify(workerData.day, workerData.steps));
} catch {
  parentPort.postMessage(null);
}
