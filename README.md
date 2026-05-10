# directus-migration-starter

Schema-as-code starter for self-hosted Directus projects. Designed for landing-page projects that grow into full sites.

This repo is a GitHub Template Repository. Click **Use this template** to spawn a per-client migration repo. Run the bootstrap once, then iterate via snapshots.

## What this is and isn't

**Is:** the source of truth for your Directus *schema* (collections, fields, relationships). Versioned, reproducible, idempotent.

**Isn't:** a place to store client *content*. Content lives in Directus itself, edited via the admin UI. The only seeded rows here are structural: empty singletons, default permissions, language records — things that need to exist for the site to render at all.

## Stack assumptions

- Self-hosted Directus (only API access is required)
- PostgreSQL (Directus's recommended database)
- Node 20+
- Static admin token from Directus (Settings → Access Tokens)

No SSH, no Coolify terminal access needed. All migrations run against the Directus REST API from your machine or CI.

## Quickstart

```bash
# 1. Use this template to create a new private repo
# 2. Clone it locally
git clone git@github.com:YOUR_NAME/YOUR_CLIENT.git
cd YOUR_CLIENT

# 3. Configure
cp .env.example .env
# Edit .env: set DIRECTUS_URL and DIRECTUS_TOKEN

npm install

# 4. Bootstrap a fresh Directus instance (creates the `site` singleton)
npm run bootstrap

# 5. Initialize the singleton row with empty fields
npm run seed

# 6. Open Directus admin UI, fill in title/tagline/etc.
# 7. Done. Frontend can now read the singleton.
```

After this point, the workflow is snapshot-based — see [Workflow](#workflow) below.

## Folder structure

```
.
├── README.md
├── package.json
├── .env.example
├── .gitignore
├── snapshots/             # versioned schema snapshots from Directus
│   └── .gitkeep
├── seeds/                 # idempotent scripts that create structural rows
│   ├── 00-bootstrap.mjs   # creates the `site` singleton collection + fields
│   └── 01-site-init.mjs   # creates the singleton row with empty values
└── scripts/
    ├── snapshot-export.mjs  # GET /schema/snapshot, write to snapshots/
    ├── snapshot-apply.mjs   # diff snapshot against target, apply changes
    └── seed-all.mjs         # run all seeds in order
```

## Workflow

```mermaid
flowchart LR
    A[Edit schema in<br/>Directus admin UI] --> B[npm run snapshot:export]
    B --> C[Commit snapshot<br/>to git]
    C --> D[On target instance:<br/>npm run snapshot:apply]
    D --> E[Schema synced]
```

The cycle:

1. **Make schema changes** in the Directus admin UI on your dev instance. (Or for the very first deploy, run `npm run bootstrap` which creates the minimal `site` singleton in code.)
2. **Export a snapshot** with `npm run snapshot:export`. This writes a dated JSON file to `snapshots/`.
3. **Commit and push** the snapshot.
4. **On any other Directus instance** (staging, prod, a new client clone), run `npm run snapshot:apply snapshots/schema-YYYY-MM-DD.json`. The script diffs the snapshot against the live schema and applies only what's different.

Snapshots are idempotent. Running `apply` twice with no changes is a no-op.

## Scripts

| Command | What it does |
|---|---|
| `npm run bootstrap` | One-time: create the `site` singleton collection + fields on a fresh instance |
| `npm run seed` | Run all `seeds/*.mjs` in order |
| `npm run snapshot:export` | Pull current schema from `DIRECTUS_URL`, save to `snapshots/schema-YYYY-MM-DD.json` |
| `npm run snapshot:apply <path>` | Apply a snapshot file to `DIRECTUS_URL` |

## The `site` singleton

The bootstrap script creates one collection: `site`, marked as a singleton (only ever one row). Default fields:

| Field | Type | Purpose |
|---|---|---|
| `title` | string | Site title, shown in `<title>` and hero |
| `tagline` | string | Short subtitle below title |
| `intro` | text | Body copy, markdown-friendly |
| `cta_label` | string | Call-to-action button text |
| `cta_href` | string | Call-to-action target (URL or mailto:) |
| `contact_email` | string | Contact address |
| `hero_image` | uuid (file) | Optional hero image |
| `hero_image_alt` | string | Alt text for the hero image — required if `hero_image` is set |

This is intentionally minimal. Add fields in the Directus UI as the project grows, then snapshot.

> **Note on i18n:** these fields are non-translatable in v1. To add translations, mark fields as translatable in the Directus UI and snapshot the result. The frontend pattern for reading translations is documented in `sveltekit-directus-starter`.

## Adding more collections

When the client needs a `services` collection (coach), `projects` collection (artist), `testimonials`, etc.:

1. Create the collection in the Directus admin UI.
2. Run `npm run snapshot:export`.
3. Commit the new snapshot.

The next person (or you on a new machine) runs `npm run snapshot:apply snapshots/schema-YYYY-MM-DD.json` and gets the same schema.

Don't write new bootstrap scripts. The bootstrap exists only for the first-ever deploy. Everything after that is snapshots.

## Troubleshooting

**`401 Unauthorized` on any script** — your `DIRECTUS_TOKEN` is wrong or the token's user lacks admin permissions. Generate a new static token under Settings → Access Tokens for an admin user.

**`schemaApply` says "version mismatch"** — the snapshot was taken from a different Directus version than the target. Either upgrade the target, or re-export the snapshot from an instance matching the target version. Avoid the `force: true` workaround unless you understand what you're overriding.

**Bootstrap fails with "collection already exists"** — you've already bootstrapped this instance. Skip bootstrap, go straight to `npm run seed` (which is idempotent).

**Seed fails halfway through** — check which seed file failed (the script logs the filename). Fix the issue, re-run `npm run seed`. Seeds are designed to be safe to re-run.

## License

MIT.
