# Felt

Felt is a personal mood journal built with React, TypeScript, Vite and Radix UI. Cloudflare Workers serves the app. Felt shares Jacked’s Supabase project for PostgreSQL storage and Google sign-in. [Open Felt](https://felt.ebiewener.workers.dev/)

After Google sign-in, the calendar opens at the current month. Select a day to record a mood from 1 to 9 and optional notes. The month menu lets you jump to a date, sign out, or edit the journal as Markdown.

**Bring over an Obsidian journal.** Sign in, open any month’s menu, choose **Edit as Markdown → Import file**, and save. Dates in the file update matching entries and add missing ones. **Download** exports the same format, including the plugin’s frontmatter. If another device edits the same date, Felt preserves the other edit and keeps your draft open.

## Development

Use Node 26.12.0 and pnpm 12.23.0.

```sh
pnpm install
pnpm dev
```

To use a local account database, start Docker and run the following from this repository.

```sh
pnpm exec supabase start
pnpm exec supabase status -o env |
  sed -n -e 's/^API_URL=/VITE_SUPABASE_URL=/p' \
         -e 's/^PUBLISHABLE_KEY=/VITE_SUPABASE_PUBLISHABLE_KEY=/p' > .env.development.local
```

Restart Vite after setting the environment. Felt’s local API uses port 55321 and PostgreSQL uses 55322. Enable the local Google provider in the Supabase config using its two referenced environment variables. Its Google callback is **http://127.0.0.1:55321/auth/v1/callback**. [Local config](supabase/config.jsonc)

## Production

Pushes to **main** build and deploy the **felt** Worker. GitHub Actions uses the repository variable **CLOUDFLARE_ACCOUNT_ID** and secret **CLOUDFLARE_API_TOKEN**. For a manual release, run **pnpm run deploy** with an authenticated cf CLI. [Deployment workflow](.github/workflows/deploy.yml)

Jacked’s Supabase project hosts Felt’s **mood_entries** table and **save_mood_entries** function. The browser uses the public project URL and publishable key in **.env.production**. Jacked remains the Auth Site URL. Felt’s exact HTTPS origin is an additional allowed redirect. The Google Web client returns to the existing Supabase callback, and Supabase redirects the browser back to Felt.

The Jacked repository owns production migration history and database backups for both apps. Submit shared-database changes to Jacked’s protected migration workflow. The SQL under **supabase/migrations/** here sets up Felt’s separate local development stack. [Production migrations](https://github.com/ericbiewener/jacked/tree/main/supabase/migrations) · [Database recovery](DATABASE-BACKUPS.md)

## Verification

```sh
pnpm check
pnpm build
pnpm test:e2e
pnpm exec cf deploy ./dist --dry-run
```

With Docker and the Felt Supabase stack running, **pnpm test:integration** verifies authenticated saves, isolation between two accounts, retries, conflicting writes, and sign-out through the local Data API. The browser tests use installed Google Chrome. **pnpm db:types** regenerates the client contract from the local database after a migration.
