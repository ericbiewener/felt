# Database backups and recovery

Felt stores mood scores and notes in PostgreSQL. The backup includes the journal, Supabase Auth data, schema, policies and migration history. The GitHub Actions runner encrypts the archive, uploads it to R2, downloads and decrypts it, and restores it in a disposable PostgreSQL 17 container. The runner checks migration history and journal ownership before releasing a pending migration.

## Hosting configuration

Use a private R2 bucket named **felt-database-backups** with a bucket-wide retention lock of at least 30 days. A lifecycle rule expiring **snapshots/** objects after 31 days matches Jacked’s retention policy. Use the cf CLI for Cloudflare resources. Restrict both GitHub production environments to the main branch.

| GitHub location            | Name                          | Value                                                                                                      |
| -------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Repository variable        | SUPABASE_PROJECT_REF          | Felt’s hosted project reference                                                                            |
| Repository variable        | VITE_SUPABASE_PUBLISHABLE_KEY | Felt’s browser publishable key                                                                             |
| Repository variable        | CLOUDFLARE_ACCOUNT_ID         | Cloudflare account containing the Worker and R2 bucket                                                     |
| Repository secret          | CLOUDFLARE_API_TOKEN          | Worker deployment token                                                                                    |
| production-backup secret   | BACKUP_DB_URL                 | Direct or session-pooler PostgreSQL URI for a dedicated read-only Felt login, port 5432, database postgres |
| production-backup variable | BACKUP_DB_CA_CERT             | Optional public CA certificate in PEM format for a private database CA                                     |
| production-backup secret   | BACKUP_ENCRYPTION_KEY         | Random GPG passphrase of at least 32 characters, with a recovery copy in a password manager                |
| production-backup secret   | R2_BACKUP_TOKEN               | Cloudflare token permitting bucket-lock reads and object reads and writes through the cf CLI               |
| production-database secret | SUPABASE_ACCESS_TOKEN         | Supabase management token scoped to query the Felt project and apply its migrations                        |

The backup login needs read access across owners, including Auth and migration history. Grant a dedicated login **pg_read_all_data** and **BYPASSRLS**. Use a URL-encoded password and the project’s direct host or its session pooler. Connections verify the host’s TLS certificate. The workflow gives the migration credential to a separate job after the backup passes.

A daily run at 3:17 a.m. Pacific creates and verifies a backup. To run one on demand, dispatch **Deploy to Cloudflare** on main and leave **backup_only** checked. For a release with pending migrations, the backup receipt is tied to the workflow run, attempt, commit and migration list. Rerun all jobs after fixing a failure. The workflow also handles a new database whose migration history has yet to be created.

## Recover a snapshot

Use a fresh Supabase destination with matching PostgreSQL and Auth versions, a private working directory, and the passphrase used for the original snapshot. Obtain the manifest object key and SHA-256 from the successful backup step. Confirm the key and digest before extracting the SQL files.

```bash
set -euo pipefail
umask 077
bucket=felt-database-backups
cf r2 objects get "$MANIFEST_KEY" --bucket-name "$bucket" > manifest.gpg
printf '%s  manifest.gpg\n' "$MANIFEST_SHA256" | sha256sum --check --status
gpg --output manifest.json --decrypt manifest.gpg
jq -e --arg project "$SUPABASE_PROJECT_REF" \
  '.project == $project and (.parts | length > 0)' manifest.json >/dev/null
jq -r '.parts[] | [.key, .sha256] | @tsv' manifest.json > parts.tsv
: > database.gpg
while IFS=$'\t' read -r key sha; do
  cf r2 objects get "$key" --bucket-name "$bucket" > part
  printf '%s  part\n' "$sha" | sha256sum --check --status
  cat part >> database.gpg
done < parts.tsv
gpg --output database.tar.gz --decrypt database.gpg
tar -xzf database.tar.gz roles.sql schema.sql history-schema.sql policies.sql data.sql history-data.sql
```

Load the six files in the order shown above using **psql -X --set ON_ERROR_STOP=1**. Import each of the two data files within a transaction using **SET LOCAL session_replication_role = replica**. The restore function implements this sequence. Compare the migration history with the manifest, then run the ownership checks within a rolled-back transaction if the snapshot contains the journal schema. Configure the destination’s Google provider and verify sign-in and a private journal read before directing traffic to it. [Restore implementation](scripts/backup/backup.py) · [Ownership checks](scripts/backup/verify.sql)

To rehearse locally, run **pnpm exec python3 scripts/backup/test_workflow.py** with Docker, GPG, Python 3.11 or later, and ports 55491–55492 available. It creates and removes temporary databases and uses a temporary directory for encrypted objects. The pull-request workflow runs the same rehearsal when the database or deployment code changes.
