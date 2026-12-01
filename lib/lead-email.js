// Emails a new consultation request to the sales inbox through Resend's HTTP API
// (https://resend.com/docs/api-reference/emails/send-email). No SDK dependency.
// Configuration (Vercel environment variables):
//   RESEND_API_KEY   required; without it no email is sent (the lead is still saved)
//   LEAD_NOTIFY_TO   optional, defaults to sales@automationworks.ca (comma-separate for several)
//   LEAD_NOTIFY_FROM optional, defaults to "AutomationWorks Website <leads@automationworks.ca>"

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const oneLine = (v) => String(v ?? '').replace(/[\r\n]+/g, ' ').trim();

export function buildLeadEmail(record) {
  const rows = [
    ['Reference', record.reference],
    ['Name', record.name],
    ['Email', record.email],
    ['Business', record.business],
    ['Industry', record.industry],
    ['Service', record.service],
    ['Budget', record.budget || 'Not given'],
    ['Preferred call times', record.availability || 'Not given'],
    ['Received', record.created_at],
    ...(record.source_video ? [['Came from video', record.source_video]] : []),
  ];
  const subject = oneLine(`New consultation request: ${record.business} (${record.service})`).slice(0, 180);
  const text = [
    'A new consultation request came in through automationworks.ca.',
    '',
    ...rows.map(([k, v]) => `${k}: ${oneLine(v)}`),
    '',
    'What they need help with:',
    String(record.challenge ?? ''),
    '',
    'Reply to this email to answer them directly.',
  ].join('\n');
  const html = `<!doctype html><html><body style="margin:0;background:#f4efe6;font-family:Arial,Helvetica,sans-serif;color:#111214">
<div style="max-width:600px;margin:0 auto;padding:28px 20px">
<p style="margin:0 0 6px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#b53a0b;font-weight:bold">New consultation request</p>
<h1 style="margin:0 0 18px;font-size:24px;line-height:1.2">${esc(record.business)}</h1>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;background:#ffffff;border-radius:12px;border-collapse:separate;padding:6px 0">
${rows.map(([k, v]) => `<tr><td style="padding:8px 16px;font-size:13px;color:#5b5449;width:150px;vertical-align:top">${esc(k)}</td><td style="padding:8px 16px;font-size:15px">${k === 'Email' ? `<a href="mailto:${esc(v)}" style="color:#b53a0b">${esc(v)}</a>` : esc(v)}</td></tr>`).join('\n')}
</table>
<h2 style="margin:22px 0 8px;font-size:15px">What they need help with</h2>
<div style="background:#ffffff;border-radius:12px;padding:14px 16px;font-size:15px;line-height:1.5;white-space:pre-wrap">${esc(record.challenge)}</div>
<p style="margin:18px 0 0;font-size:13px;color:#5b5449">Reply to this email to answer ${esc(record.name)} directly. The request is also saved privately in Vercel Blob storage.</p>
</div></body></html>`;
  return { subject, text, html };
}

export async function sendLeadEmail(record, { apiKey, to, from, fetchImpl = fetch, timeoutMs = 8000 } = {}) {
  if (!apiKey) return { skipped: 'RESEND_API_KEY is not set' };
  const { subject, text, html } = buildLeadEmail(record);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: from || 'AutomationWorks Website <leads@automationworks.ca>',
        to: (to || 'sales@automationworks.ca').split(',').map((s) => s.trim()).filter(Boolean),
        reply_to: record.email,
        subject,
        text,
        html,
        headers: { 'X-Entity-Ref-ID': String(record.reference || record.id || '') },
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Resend responded ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return { sent: true, id: (await res.json()).id };
  } finally {
    clearTimeout(timer);
  }
}
