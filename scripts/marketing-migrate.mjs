// Creates the marketing dashboard tables. Safe to run more than once.
// Run: DATABASE_URL=postgres://... node scripts/marketing-migrate.mjs
import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Set DATABASE_URL first (Neon connection string).');
  process.exit(1);
}
const sql = neon(url);
const statements = readFileSync(new URL('../lib/marketing/schema.sql', import.meta.url), 'utf8')
  .split('\n').filter((l) => !l.trim().startsWith('--')).join('\n')
  .split(';').map((s) => s.trim()).filter(Boolean);
for (const statement of statements) await sql.query(statement);
console.log(`Marketing dashboard: ${statements.length} statements applied.`);
