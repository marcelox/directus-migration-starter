// scripts/seed-all.mjs
//
// Runs every file in seeds/ in alphanumeric order. The numeric prefix
// (00-, 01-, 02-) controls execution order — keep it explicit so a
// reader can tell what runs when.
//
// Note: 00-bootstrap.mjs is also runnable via `npm run bootstrap` for
// the first-time setup. seed-all runs it too, harmlessly, since
// bootstrap is idempotent.

import { execSync } from 'child_process';
import { readdirSync } from 'fs';
import { join } from 'path';

const seeds_dir = 'seeds';
const seeds = readdirSync(seeds_dir)
  .filter((f) => f.endsWith('.mjs'))
  .sort();

if (seeds.length === 0) {
  console.log('No seed files found in seeds/');
  process.exit(0);
}

for (const seed of seeds) {
  const path = join(seeds_dir, seed);
  console.log(`\n--- Running ${path} ---`);
  try {
    execSync(`node ${path}`, { stdio: 'inherit' });
  } catch {
    // execSync already printed the child's stderr.
    console.error(`\nSeed failed: ${path}`);
    process.exit(1);
  }
}

console.log('\nAll seeds complete.');
