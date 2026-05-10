// scripts/snapshot-apply.mjs
//
// Applies a schema snapshot to the Directus instance at DIRECTUS_URL.
// Computes the diff between the snapshot and the live schema, then
// applies only the differences. Safe to run multiple times — if the
// schema is already up to date, it's a no-op.
//
// Usage:
//   node scripts/snapshot-apply.mjs snapshots/schema-2026-05-09.json

import 'dotenv/config';
import {
  createDirectus,
  rest,
  staticToken,
  schemaDiff,
  schemaApply,
} from '@directus/sdk';
import { readFileSync, existsSync } from 'fs';

const { DIRECTUS_URL, DIRECTUS_TOKEN } = process.env;

if (!DIRECTUS_URL || !DIRECTUS_TOKEN) {
  console.error('Missing DIRECTUS_URL or DIRECTUS_TOKEN in .env');
  process.exit(1);
}

const snapshot_path = process.argv[2];
if (!snapshot_path) {
  console.error('Usage: node scripts/snapshot-apply.mjs <path-to-snapshot.json>');
  process.exit(1);
}

if (!existsSync(snapshot_path)) {
  console.error(`File not found: ${snapshot_path}`);
  process.exit(1);
}

const client = createDirectus(DIRECTUS_URL)
  .with(staticToken(DIRECTUS_TOKEN))
  .with(rest());

async function apply_snapshot() {
  const snapshot = JSON.parse(readFileSync(snapshot_path, 'utf-8'));

  console.log(`Diffing snapshot against ${DIRECTUS_URL}...`);
  const diff = await client.request(schemaDiff(snapshot));

  if (!diff || !diff.diff || Object.keys(diff.diff).length === 0) {
    console.log('Schema is already up to date. Nothing to apply.');
    return;
  }

  // Show a summary of what's about to change so you don't apply blind.
  const counts = Object.fromEntries(
    Object.entries(diff.diff).map(([key, value]) => [key, Array.isArray(value) ? value.length : 0]),
  );
  console.log('Pending changes:', counts);

  console.log('Applying schema diff...');
  await client.request(schemaApply(diff));
  console.log('Schema applied successfully.');
}

apply_snapshot().catch((err) => {
  console.error('Snapshot apply failed:', err.errors ?? err);
  process.exit(1);
});
