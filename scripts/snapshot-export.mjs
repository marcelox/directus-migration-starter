// scripts/snapshot-export.mjs
//
// Pulls the current schema from the Directus instance at DIRECTUS_URL
// and writes it to snapshots/schema-YYYY-MM-DD.json.
//
// Run this whenever you make a schema change in the Directus admin UI.
// Commit the resulting file to git.

import 'dotenv/config';
import { createDirectus, rest, staticToken, schemaSnapshot } from '@directus/sdk';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

const { DIRECTUS_URL, DIRECTUS_TOKEN } = process.env;

if (!DIRECTUS_URL || !DIRECTUS_TOKEN) {
  console.error('Missing DIRECTUS_URL or DIRECTUS_TOKEN in .env');
  process.exit(1);
}

const client = createDirectus(DIRECTUS_URL)
  .with(staticToken(DIRECTUS_TOKEN))
  .with(rest());

async function export_snapshot() {
  console.log(`Fetching schema snapshot from ${DIRECTUS_URL}...`);
  const snapshot = await client.request(schemaSnapshot());

  const date = new Date().toISOString().split('T')[0];
  const dir = 'snapshots';
  const filename = `schema-${date}.json`;
  const filepath = join(dir, filename);

  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(filepath, JSON.stringify(snapshot, null, 2));

  console.log(`Snapshot saved: ${filepath}`);
  console.log('Commit this file to version control.');
}

export_snapshot().catch((err) => {
  console.error('Snapshot export failed:', err.errors ?? err);
  process.exit(1);
});
