// Starts the GitHub render workflow right away when a video is ready, instead of waiting for
// GitHub's schedule (which can run late or skip). Needs GITHUB_DISPATCH_TOKEN: a fine-grained token
// limited to this repository with "Actions: read and write". Without it, the schedule still renders.
const REPO = process.env.MARKETING_GITHUB_REPO || 'konstantinerowland-lab/Automation-Works';
const WORKFLOW = 'marketing-tick.yml';
const MIN_GAP_MS = 2 * 60 * 1000; // one run handles every queued video; don't start runs back to back

export async function startRender({ store, env = process.env, now = () => new Date(), fetchImpl = fetch }) {
  if (!env.GITHUB_DISPATCH_TOKEN) return { skipped: 'no token' };
  const last = Date.parse(await store.getSetting('render_dispatched_at', '1970-01-01')) || 0;
  if (now().getTime() - last < MIN_GAP_MS) return { skipped: 'recently started' };
  await store.setSetting('render_dispatched_at', now().toISOString());
  const res = await fetchImpl(`https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/dispatches`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.GITHUB_DISPATCH_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      'User-Agent': 'automationworks-dashboard',
    },
    body: JSON.stringify({ ref: 'main' }),
  });
  if (res.status !== 204) {
    await store.setSetting('render_dispatched_at', '1970-01-01');
    throw new Error(`GitHub refused to start the render (${res.status})`);
  }
  return { started: true };
}
