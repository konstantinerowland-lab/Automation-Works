// Creates the marketing dashboard tables. Safe to run more than once.
// (The app also creates them automatically the first time it connects.)
// Run: DATABASE_URL=postgres://... node scripts/marketing-migrate.mjs
import { neon } from '@neondatabase/serverless';
import { SCHEMA_STATEMENTS } from '../lib/marketing/schema.js';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Set DATABASE_URL first (Neon connection string).');
  process.exit(1);
}
const sql = neon(url);
for (const statement of SCHEMA_STATEMENTS) await sql.query(statement);
console.log(`Marketing dashboard: ${SCHEMA_STATEMENTS.length} statements applied.`);
