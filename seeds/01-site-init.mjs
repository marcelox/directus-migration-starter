// seeds/01-site-init.mjs
//
// Initializes the `site` singleton row with empty placeholder values.
// Idempotent: if the singleton already has any data, this is a no-op.
//
// The point of this seed is to ensure the singleton EXISTS so the
// frontend doesn't 404 on first deploy. The client (or you) fills in
// real content via the Directus admin UI.

import 'dotenv/config';
import {
  createDirectus,
  rest,
  staticToken,
  readSingleton,
  updateSingleton,
} from '@directus/sdk';

const { DIRECTUS_URL, DIRECTUS_TOKEN } = process.env;

if (!DIRECTUS_URL || !DIRECTUS_TOKEN) {
  console.error('Missing DIRECTUS_URL or DIRECTUS_TOKEN in .env');
  process.exit(1);
}

const client = createDirectus(DIRECTUS_URL)
  .with(staticToken(DIRECTUS_TOKEN))
  .with(rest());

// Empty placeholders — never real client copy.
// The admin UI is where actual content gets typed.
const PLACEHOLDER = {
  title: '',
  tagline: '',
  intro: '',
  cta_label: '',
  cta_href: '',
  contact_email: '',
  hero_image: null,
  hero_image_alt: '',
};

async function init_site_singleton() {
  console.log('Initializing site singleton...');

  // In Directus, a singleton always "exists" after the collection is
  // created — it just may have all-null values. Read it first to see
  // if anything is there.
  const current = await client.request(readSingleton('site'));

  const has_content = Object.entries(current ?? {}).some(([key, value]) => {
    if (key === 'id') return false;
    return value !== null && value !== '' && value !== undefined;
  });

  if (has_content) {
    console.log('  Site singleton already has content, skipping initialization.');
    return;
  }

  await client.request(updateSingleton('site', PLACEHOLDER));
  console.log('  Site singleton initialized with empty fields.');
  console.log('  Next: open the Directus admin UI and fill in real content.');
}

init_site_singleton().catch((err) => {
  console.error('Site init failed:', err.errors ?? err);
  process.exit(1);
});
