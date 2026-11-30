// Content lint: fails if public pricing creeps back into the site.
// Scans source (src/, public/) and, when present, the built output (dist/).
// The only allowed dollar amounts are the visitor's own budget-range choices
// on the consultation form (they describe the visitor's budget, not our prices).
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';

const PATTERNS = [
  [/\$\s?\d/, 'dollar amount'],
  [/CA\$|\bCAD\b/, 'currency'],
  [/\/\s?(mo|month)\b|per month|monthly (fee|price|plan|billing)/i, 'monthly price'],
  [/setup fee|one-time setup/i, 'setup fee'],
  [/#packages|data-package/, 'link to removed pricing section'],
  [/first 12 months/i, 'annual total toggle'],
  [/\b(Smart Form|Quick Automation|Business Workflow(?! Automation)|Website Refresh|Website Relaunch|Portal Starter|Connected Portal)\b/, 'old tier name'],
  [/"(price|priceRange|priceCurrency|offers|lowPrice|highPrice)"\s*:/, 'price field in structured data'],
  [/\bPricing\b/, '"Pricing" label'],
];
const BUDGET_ALLOW = /Under \$2,500|\$2,500[–-]\$5,000|\$5,000[–-]\$10,000|\$10,000[–-]\$25,000|\$25,000\+/g;
const EXTS = new Set(['.astro', '.ts', '.tsx', '.js', '.mjs', '.html', '.css', '.json', '.xml', '.txt', '.md']);
const SKIP = new Set(['node_modules', '.git', '.astro', '.vercel']);

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (EXTS.has(extname(p))) yield p;
  }
}

const roots = ['src', 'public', ...(existsSync('dist') ? ['dist'] : [])];
const hits = [];
for (const root of roots) {
  for (const file of walk(root)) {
    const lines = readFileSync(file, 'utf8').replace(BUDGET_ALLOW, '[budget option]').split('\n');
    lines.forEach((line, i) => {
      for (const [re, label] of PATTERNS) {
        if (re.test(line)) hits.push(`${file}:${i + 1}  ${label}: ${line.trim().slice(0, 140)}`);
      }
    });
  }
}
if (hits.length) {
  console.error(`Pricing check failed (${hits.length}):\n` + hits.join('\n'));
  process.exit(1);
}
console.log(`Pricing check passed: no public prices in ${roots.join(', ')}.`);
