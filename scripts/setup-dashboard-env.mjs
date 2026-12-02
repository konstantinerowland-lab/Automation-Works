// One-time setup for the marketing dashboard's secrets. Run it in your own terminal:
//   node scripts/setup-dashboard-env.mjs          Claude key + dashboard and scheduler secrets
//   node scripts/setup-dashboard-env.mjs --fal    only the fal key (voiceover)
//   node scripts/setup-dashboard-env.mjs --github only the GitHub token that starts renders
// It signs you in to Vercel if needed, creates two random secrets, asks for your Claude API key
// (typing is hidden), saves all three in Vercel as sensitive variables (Production + Preview),
// and saves the scheduler secret in GitHub. No value is printed or written to disk here.
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const TEAM = 'kosta-x-george';
const PROJECT = 'automationworks';
const REPO = 'konstantinerowland-lab/Automation-Works';

function findVercelToken() {
  const roots = [join(homedir(), 'Library/Application Support/com.vercel.cli'), join(homedir(), '.local/share/com.vercel.cli'), join(homedir(), '.vercel')];
  const walk = (dir, depth = 0) => {
    if (!existsSync(dir) || depth > 3) return null;
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (name === 'auth.json') {
        try { const t = JSON.parse(readFileSync(p, 'utf8')).token; if (t) return t; } catch { /* keep looking */ }
      } else if (statSync(p).isDirectory()) {
        const t = walk(p, depth + 1);
        if (t) return t;
      }
    }
    return null;
  };
  for (const r of roots) { const t = walk(r); if (t) return t; }
  return null;
}

function askHidden(question) {
  return new Promise((resolve) => {
    process.stdout.write(question);
    const stdin = process.stdin;
    stdin.setRawMode?.(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode?.(false); stdin.pause(); stdin.off('data', onData);
          process.stdout.write('\n');
          return resolve(value.trim());
        }
        if (ch === '\u0003') { process.stdout.write('\nCancelled.\n'); process.exit(1); }
        if (ch === '\u007f') { value = value.slice(0, -1); continue; }
        value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

let token = findVercelToken();
if (!token) {
  console.log('Step 1 of 3: sign in to Vercel (a browser window opens). Use the account that owns the automationworks project.\n');
  spawnSync('npx', ['--yes', 'vercel@latest', 'login'], { stdio: 'inherit' });
  token = findVercelToken();
  if (!token) { console.error('\nCould not find the Vercel sign-in. Please tell Claude this step failed.'); process.exit(1); }
}
console.log('Signed in to Vercel.\n');

const falOnly = process.argv.includes('--fal');
const githubOnly = process.argv.includes('--github');
let vars;
if (githubOnly) {
  console.log('Step 2 of 3: paste the GitHub token (Cmd+V once), then press Enter. What you type stays hidden.');
  let tok = '';
  for (let attempt = 1; attempt <= 3; attempt++) {
    tok = await askHidden('GitHub token: ');
    if (tok.length % 2 === 0 && tok.slice(0, tok.length / 2) === tok.slice(tok.length / 2)) tok = tok.slice(0, tok.length / 2);
    if (/^github_pat_\w{20,}$/.test(tok)) break;
    console.log(tok ? 'That doesn’t look like a GitHub token (they start with "github_pat_"). Paste it again, then Enter.' : 'Nothing was pasted. Press Cmd+V first, then Enter.');
    if (attempt === 3) { console.error('Nothing was saved. Run this again to retry.'); process.exit(1); }
  }
  vars = { GITHUB_DISPATCH_TOKEN: tok };
} else if (falOnly) {
  console.log('Step 2 of 3: paste your fal API key and press Enter. What you type stays hidden.');
  let falKey = '';
  for (let attempt = 1; attempt <= 3; attempt++) {
    falKey = await askHidden('fal API key: ');
    // Pasted twice by accident? Keep one copy.
    if (falKey.length % 2 === 0 && falKey.slice(0, falKey.length / 2) === falKey.slice(falKey.length / 2)) falKey = falKey.slice(0, falKey.length / 2);
    if (falKey.length >= 20 && !/\s/.test(falKey)) break;
    console.log(falKey ? 'That doesn’t look like a fal key. Paste it again (Cmd+V), then press Enter.' : 'Nothing was pasted. Press Cmd+V first, then Enter.');
    if (attempt === 3) { console.error('Nothing was saved. Run this again to retry.'); process.exit(1); }
  }
  vars = { FAL_KEY: falKey };
} else {
  console.log('Step 2 of 3: paste your Claude API key and press Enter. What you type stays hidden.');
  const anthropicKey = await askHidden('Claude API key: ');
  if (!anthropicKey.startsWith('sk-ant-')) {
    console.error('That doesn’t look like a Claude API key (they start with "sk-ant-"). Nothing was saved. Run this again to retry.');
    process.exit(1);
  }
  vars = {
    ANTHROPIC_API_KEY: anthropicKey,
    DASHBOARD_SECRET: randomBytes(32).toString('base64url'),
    CRON_SECRET: randomBytes(32).toString('base64url'),
  };
}

console.log('\nStep 3 of 3: saving to Vercel and GitHub…');
const res = await fetch(`https://api.vercel.com/v10/projects/${PROJECT}/env?slug=${TEAM}&upsert=true`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(Object.entries(vars).map(([key, value]) => ({ key, value, type: 'sensitive', target: ['production', 'preview'] }))),
});
if (!res.ok) {
  const body = await res.json().catch(() => ({}));
  console.error(`Vercel refused the change (${res.status}): ${body?.error?.message || 'unknown error'}. Nothing else was changed.`);
  process.exit(1);
}
console.log(`  Vercel: ${Object.keys(vars).join(', ')} saved (Production + Preview).`);
if (falOnly || githubOnly) { console.log(`\nAll done. Tell Claude "${githubOnly ? 'GitHub token' : 'fal key'} saved".`); process.exit(0); }

const gh = process.env.GH_BIN || 'gh';
const out = spawnSync(gh, ['secret', 'set', 'MARKETING_CRON_SECRET', '--repo', REPO], { input: vars.CRON_SECRET, encoding: 'utf8' });
if (out.status !== 0) {
  console.error(`  GitHub: could not save MARKETING_CRON_SECRET (${(out.stderr || '').trim()}). The dashboard still works; only the hourly schedule needs it.`);
  process.exit(1);
}
console.log('  GitHub: MARKETING_CRON_SECRET saved.');
console.log('\nAll done. Tell Claude "secrets saved".');
