# Database backups and recovery

Jacked’s Supabase database contains Felt’s journal entries and the shared Auth users. Jacked’s deployment workflow backs up the database to encrypted R2 storage, restores the backup into an isolated database, and checks it before applying a production migration. Its daily backup covers Felt along with the rest of the project.

Use the Jacked workflow for a backup or a database release. Recover the shared project to a fresh destination first. For a Felt-only recovery, review the affected mood entries against their user IDs there before applying a scoped repair. [Backup workflow](https://github.com/ericbiewener/jacked/blob/main/.github/workflows/deploy.yml) · [Recovery instructions](https://github.com/ericbiewener/jacked/blob/main/DATABASE-BACKUPS.md)
