// Post-build sanity check: every public page exists in dist/, and the
// consultation function the forms post to is still in place.
import { existsSync, readFileSync } from 'node:fs';

const pages = [
  '', 'social-media-automation/', 'website-automation/', 'operations-automation/', 'consultation/',
  'construction/', 'real-estate/', 'home-services/', 'auto-detailing/',
  'salons/', 'fitness/', 'accounting/', 'property-management/', 'restaurants/', 'engineering/', 'logistics/', 'free-audit/',
];
const required = ['api/consultations.js', 'lib/consultation-handler.js', 'dist/sitemap.xml', 'dist/robots.txt', 'dist/logo.svg'];

const problems = [];
for (const file of required) if (!existsSync(file)) problems.push(`Missing ${file}`);
const titles = new Map();
for (const page of pages) {
  const file = `dist/${page}index.html`;
  if (!existsSync(file)) { problems.push(`Missing page ${file}`); continue; }
  const html = readFileSync(file, 'utf8');
  const title = html.match(/<title>(.*?)<\/title>/)?.[1];
  const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  if (!title || !desc) problems.push(`${file}: missing title or meta description`);
  if (!html.includes('property="og:title"')) problems.push(`${file}: missing OG tags`);
  if (titles.has(title)) problems.push(`${file}: duplicate title with ${titles.get(title)}`);
  titles.set(title, file);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dupes.length) problems.push(`${file}: duplicate ids ${[...new Set(dupes)].join(', ')}`);
  for (const block of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(block[1]); } catch { problems.push(`${file}: invalid JSON-LD`); }
  }
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`AutomationWorks: ${pages.length} pages built, metadata unique, consultation function present.`);
