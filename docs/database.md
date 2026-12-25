# Database migrations

The development database is PostgreSQL 17. Start it with Podman or Docker:

```bash
podman compose up -d postgres
# Docker equivalent:
# docker compose up -d postgres
```

Migrations use the pinned `node-pg-migrate` TypeScript migration tool. Set
`DATABASE_URL` (or use the `.env.example` default) and run:

```bash
npm run db:migrate
npm run db:rollback
npm run db:seed
```

`db:rollback` rolls back the last migration batch. Inspect migration history in
the `pgmigrations` table before an irreversible production rollback. Back up
the database before migrations or rollbacks:

```bash
pg_dump "$DATABASE_URL" > foodistador-backup.sql
psql "$DATABASE_URL" < foodistador-backup.sql
```

The initial migration creates the one-household model, catalogue, recipes,
rotation and plan, eating history, shopping and pantry tables. It is repeatable
only at migration-runner level; seed data uses `ON CONFLICT` and is repeatable.
