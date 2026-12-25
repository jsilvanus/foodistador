# Migration rollback procedure

1. Stop API writers and announce the maintenance window.
2. Back up PostgreSQL: `pg_dump "$DATABASE_URL" > backup.sql`.
3. Confirm pending migrations with `npm run db:migrate -- --dry-run`.
4. Apply migrations with `npm run db:migrate`.
5. To roll back the latest migration: `npm run db:rollback`.
6. Restore only after verifying application compatibility:
   `psql "$DATABASE_URL" < backup.sql`.

Never edit an applied migration. Add a forward migration for schema changes.
