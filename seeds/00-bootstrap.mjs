// seeds/00-bootstrap.mjs
//
// One-time setup: creates the `site` singleton collection on a fresh
// Directus instance. Run once, then never again — subsequent schema
// changes go through snapshots.
//
// Idempotent: if the collection or a field already exists, that step
// is skipped. Safe to re-run if interrupted halfway.

import 'dotenv/config';
import {
  createDirectus,
  rest,
  staticToken,
  createCollection,
  createField,
  readCollections,
  readFieldsByCollection,
} from '@directus/sdk';

const { DIRECTUS_URL, DIRECTUS_TOKEN } = process.env;

if (!DIRECTUS_URL || !DIRECTUS_TOKEN) {
  console.error('Missing DIRECTUS_URL or DIRECTUS_TOKEN in .env');
  process.exit(1);
}

const client = createDirectus(DIRECTUS_URL)
  .with(staticToken(DIRECTUS_TOKEN))
  .with(rest());

const COLLECTION = 'site';

// Field definitions for the singleton.
// `meta.interface` controls how the field renders in the Directus admin UI.
// `schema` controls the underlying database column.
const FIELDS = [
  {
    field: 'title',
    type: 'string',
    meta: { interface: 'input', width: 'full', note: 'Site title — appears in the browser tab and as the main heading.' },
    schema: { is_nullable: true },
  },
  {
    field: 'tagline',
    type: 'string',
    meta: { interface: 'input', width: 'full', note: 'One-line subtitle below the main title.' },
    schema: { is_nullable: true },
  },
  {
    field: 'intro',
    type: 'text',
    meta: { interface: 'input-multiline', width: 'full', note: 'Body copy. Markdown is fine if your frontend renders it.' },
    schema: { is_nullable: true },
  },
  {
    field: 'cta_label',
    type: 'string',
    meta: { interface: 'input', width: 'half', note: 'Text shown on the call-to-action button.' },
    schema: { is_nullable: true },
  },
  {
    field: 'cta_href',
    type: 'string',
    meta: { interface: 'input', width: 'half', note: 'URL or mailto: link for the CTA.' },
    schema: { is_nullable: true },
  },
  {
    field: 'contact_email',
    type: 'string',
    meta: { interface: 'input', width: 'half', note: 'Public contact address.' },
    schema: { is_nullable: true },
  },
  {
    field: 'hero_image',
    type: 'uuid',
    meta: { interface: 'file-image', special: ['file'], width: 'full', note: 'Optional hero image. If set, hero_image_alt is required for accessibility.' },
    schema: { is_nullable: true },
  },
  {
    field: 'hero_image_alt',
    type: 'string',
    meta: { interface: 'input', width: 'full', note: 'Alt text for the hero image. REQUIRED whenever hero_image is set — empty alt makes the image invisible to screen readers.' },
    schema: { is_nullable: true },
  },
];

async function collection_exists(name) {
  const all = await client.request(readCollections());
  return all.some((c) => c.collection === name);
}

async function get_existing_fields(collection_name) {
  try {
    const fields = await client.request(readFieldsByCollection(collection_name));
    return new Set(fields.map((f) => f.field));
  } catch {
    return new Set();
  }
}

async function bootstrap() {
  console.log(`Bootstrapping schema on ${DIRECTUS_URL}...`);

  // 1. Create the singleton collection if missing.
  if (await collection_exists(COLLECTION)) {
    console.log(`  Collection "${COLLECTION}" already exists, skipping creation.`);
  } else {
    await client.request(
      createCollection({
        collection: COLLECTION,
        meta: {
          singleton: true,
          icon: 'web',
          note: 'Single-row collection holding the landing-page content.',
        },
        schema: {},
      }),
    );
    console.log(`  Created collection "${COLLECTION}" as singleton.`);
  }

  // 2. Create each field if missing.
  const existing = await get_existing_fields(COLLECTION);
  for (const field of FIELDS) {
    if (existing.has(field.field)) {
      console.log(`  Field "${field.field}" already exists, skipping.`);
      continue;
    }
    await client.request(createField(COLLECTION, field));
    console.log(`  Created field "${field.field}" (${field.type}).`);
  }

  console.log('\nBootstrap complete. Next: npm run seed');
}

bootstrap().catch((err) => {
  console.error('Bootstrap failed:', err.errors ?? err);
  process.exit(1);
});
