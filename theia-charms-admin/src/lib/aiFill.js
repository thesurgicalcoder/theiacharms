import { api } from '../services/adminApi';
import { shrinkBlob } from './splitImage';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Asks the AI to write a name + description from up to 3 pictures (not yet saved anywhere).
export async function describeBlobs(blobs, hint) {
  const small = await Promise.all(blobs.slice(0, 3).map((b) => shrinkBlob(b)));
  return (await api.aiDescribeFiles(small, hint)).data;
}

// Goes through rows one by one (the free AI allows only a few requests per minute). Stops politely when the limit is reached.
export async function fillRows(rows, getBlobs, apply, { overwrite = false, onProgress } = {}) {
  let done = 0; let failed = 0;
  for (const r of rows) {
    const blobs = getBlobs(r);
    if (!blobs.length) continue;
    try { apply(r, await describeBlobs(blobs, overwrite ? r.name : '')); done += 1; onProgress?.(done); }
    catch (e) {
      if ([429, 503].includes(e.status)) return { done, failed, stopped: e.message };
      failed += 1;
    }
    await sleep(1500);
  }
  return { done, failed, stopped: null };
}
