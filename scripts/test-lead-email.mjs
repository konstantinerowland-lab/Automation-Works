// Tests the consultation handler's lead email step with a fake Resend API.
// Run: npm test
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createHandler } from '../lib/consultation-handler.js';
import { sendLeadEmail, buildLeadEmail } from '../lib/lead-email.js';

const lead = {
  name: 'Sam <script>alert(1)</script>', email: 'sam@example.com', business: 'Sample Bistro', industry: 'Restaurant or takeout',
  package: 'Social media & marketing automation', budget: 'Not sure yet', availability: 'Weekday mornings',
  challenge: 'Catering requests get lost.\nWe need help.', consent: true,
};

function call(handler, body) {
  const req = Readable.from([JSON.stringify(body)]);
  Object.assign(req, { method: 'POST', headers: { host: 'x', 'content-type': 'application/json' } });
  return new Promise((resolve) => {
    const res = { statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { resolve({ status: this.statusCode, body: JSON.parse(b) }); } };
    handler(req, res);
  });
}
const store = () => { const saved = []; return { saved, ready: () => true, count: async () => 0, save: async (p, r) => saved.push(r) }; };

// 1. Successful send: right recipient, reply-to, subject; lead saved first.
{
  const calls = [];
  const fakeFetch = async (url, init) => { calls.push({ url, init: { ...init, body: JSON.parse(init.body) } }); return new Response(JSON.stringify({ id: 'email_123' }), { status: 200 }); };
  const s = store();
  const handler = createHandler({ ...s, notify: (r) => sendLeadEmail(r, { apiKey: 'test_key', fetchImpl: fakeFetch }) });
  const out = await call(handler, lead);
  assert.equal(out.status, 201); assert.equal(s.saved.length, 1); assert.equal(calls.length, 1);
  const { url, init } = calls[0];
  assert.equal(url, 'https://api.resend.com/emails');
  assert.equal(init.headers.Authorization, 'Bearer test_key');
  assert.deepEqual(init.body.to, ['sales@automationworks.ca']);
  assert.equal(init.body.reply_to, 'sam@example.com');
  assert.match(init.body.subject, /^New consultation request: Sample Bistro \(Social media & marketing automation\)$/);
  assert.match(init.body.text, new RegExp(out.body.reference));
  assert.ok(!init.body.html.includes('<script>'), 'HTML must be escaped');
  assert.ok(init.body.html.includes('&lt;script&gt;'));
  console.log('✔ sends to sales@automationworks.ca with reply-to, subject and escaped HTML');
}
// 2. Resend error: visitor still gets 201, lead still saved.
{
  const s = store(); const errors = []; const orig = console.error; console.error = (...a) => errors.push(a.join(' '));
  const handler = createHandler({ ...s, notify: (r) => sendLeadEmail(r, { apiKey: 'k', fetchImpl: async () => new Response('{"message":"domain not verified"}', { status: 403 }) }) });
  const out = await call(handler, lead); console.error = orig;
  assert.equal(out.status, 201); assert.equal(s.saved.length, 1); assert.match(errors.join(), /Resend responded 403/);
  console.log('✔ email failure is logged and the request still succeeds');
}
// 3. Timeout: aborted after timeoutMs, request still succeeds.
{
  const s = store(); const orig = console.error; console.error = () => {};
  const hang = (url, init) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new Error('aborted'))));
  const handler = createHandler({ ...s, notify: (r) => sendLeadEmail(r, { apiKey: 'k', fetchImpl: hang, timeoutMs: 50 }) });
  const out = await call(handler, lead); console.error = orig;
  assert.equal(out.status, 201);
  console.log('✔ a slow email service times out without blocking the visitor');
}
// 4. No key: skipped, nothing sent.
{
  assert.deepEqual(await sendLeadEmail({ ...lead }, { apiKey: '' }), { skipped: 'RESEND_API_KEY is not set' });
  console.log('✔ without RESEND_API_KEY nothing is sent');
}
// 5. Custom recipients and header-injection-safe subject.
{
  let body; await sendLeadEmail({ ...lead, business: 'A\r\nBcc: x@evil.test', service: 'S' }, { apiKey: 'k', to: 'sales@automationworks.ca, owner@automationworks.ca', fetchImpl: async (u, i) => { body = JSON.parse(i.body); return new Response('{"id":"1"}'); } });
  assert.deepEqual(body.to, ['sales@automationworks.ca', 'owner@automationworks.ca']);
  assert.ok(!/[\r\n]/.test(body.subject));
  console.log('✔ supports several recipients; subject has no line breaks');
}
console.log('All lead email tests passed.');
