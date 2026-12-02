// fal's queue API (https://fal.ai/docs/model-endpoints/queue): submit a job, then collect it on a
// later round. Nothing waits on a slow model, so a function never times out.
import { cleanKey } from './voice.js';

const headers = (key) => ({ Authorization: `Key ${cleanKey(key)}`, 'Content-Type': 'application/json' });

/** Submit a job. Returns { requestId, statusUrl, responseUrl }. */
export async function submit(modelId, input, { key, fetchImpl = fetch } = {}) {
  const res = await fetchImpl(`https://queue.fal.run/${modelId}`, { method: 'POST', headers: headers(key), body: JSON.stringify(input) });
  if (!res.ok) throw new Error(`fal refused the job (${res.status})`);
  const body = await res.json();
  if (!body.status_url || !body.response_url) throw new Error('fal returned no job address');
  return { requestId: body.request_id, statusUrl: body.status_url, responseUrl: body.response_url };
}

/**
 * Check a job. Returns { done: false } while it runs, { done: true, output } when finished.
 * Throws if fal reports that the job failed.
 */
export async function collect(job, { key, fetchImpl = fetch } = {}) {
  const res = await fetchImpl(job.statusUrl, { headers: headers(key) });
  if (!res.ok) throw new Error(`fal status check failed (${res.status})`);
  const status = await res.json();
  if (status.status !== 'COMPLETED') return { done: false, status: status.status };
  if (status.error) throw new Error(`fal job failed: ${String(status.error).slice(0, 120)}`);
  const out = await fetchImpl(job.responseUrl, { headers: headers(key) });
  if (!out.ok) throw new Error(`fal result could not be read (${out.status})`);
  return { done: true, output: await out.json() };
}
