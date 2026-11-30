# Felt

Felt is a personal mood journal built with React, TypeScript, Vite and Radix UI. Cloudflare Workers serves the app. A connected Supabase project provides PostgreSQL storage and Google sign-in. [Open Felt](https://felt.ebiewener.workers.dev/)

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

A deployment without Supabase configuration shows the sign-in screen and keeps the calendar closed. Run **pnpm run deploy** with an authenticated cf CLI to publish the current build. For automatic deployment from GitHub Actions, set the **CLOUDFLARE_ACCOUNT_ID** repository variable and **CLOUDFLARE_API_TOKEN** secret. Pushes to **main** build and deploy the Worker. The database jobs run when a Supabase project is configured.

### Enable private journals

1. Create a dedicated Supabase project using PostgreSQL 17. Keep the project reference and browser publishable key for GitHub Actions.
2. Set the Supabase Auth Site URL and allowed redirect URL to the HTTPS origin of the Felt Worker. In Google Auth Platform, add the same origin to a Web application OAuth client and add the Supabase callback URI from the project’s Google provider page. Enable Google in Supabase with that client ID and secret. [Google sign-in setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
3. Configure the GitHub variables, environment secrets, and private backup bucket. [Database backups](DATABASE-BACKUPS.md)
4. Push to **main**, or run **Deploy to Cloudflare** on **main** with **backup_only** cleared. The workflow builds the app, restore-tests a backup before applying pending migrations, and publishes the static assets with the pinned cf CLI. The Worker name is **felt**. [Deployment workflow](.github/workflows/deploy.yml) · [Worker configuration](cloudflare.config.ts)

For a manual frontend deployment against an already migrated project, set the HTTPS API URL and publishable key in **.env.production.local**, then run **pnpm run deploy**. Vite embeds these public values at build time. Keep the Google client secret and privileged Supabase keys on the server. [Environment variable names](.env.example)

## Verification

```sh
pnpm check
pnpm build
pnpm test:e2e
pnpm exec cf deploy ./dist --dry-run
```

With Docker and the Felt Supabase stack running, **pnpm test:integration** verifies authenticated saves, isolation between two accounts, retries, conflicting writes, and sign-out through the local Data API. The browser tests use installed Google Chrome. **pnpm db:types** regenerates the client contract from the local database after a migration.
