# Foodistador

Foodistador is a household food-planning application with an OpenAPI-first Node.js
workspace. The contract is canonical:

- `openapi/openapi.yaml`
- Shared Node TypeScript configuration: `tsconfig.base.json`
- Generated API types: `packages/api-types`
- Typed fetch client: `packages/api-client`

## Local setup

Requirements:

- Node.js 24 or newer
- npm 10 or newer

From the repository root:

```sh
npm install
cp .env.example .env
npm run openapi:generate
npm run build
```

## Web application

The React/Vite application is in `apps/web`. It uses the generated
`@foodistador/api-types` and `@foodistador/api-client` packages.

```sh
npm run dev --workspace=@foodistador/web
npm run test --workspace=@foodistador/web
npm run build --workspace=@foodistador/web
```

Set `VITE_API_URL` in `.env` or the environment to point at an API other than
the default `/api/v1`. Until the REST API is implemented, the web workspace
uses a focused in-browser seed data flow for local development and UI tests.

The repository uses npm workspaces for `apps/*`, `services/*`, and `packages/*`.
Keep application-specific packages small and consume generated API types instead
of maintaining parallel DTO definitions.

## Common commands

```sh
npm run openapi:validate       # Lint openapi/openapi.yaml with Redocly
npm run openapi:generate       # Rebuild API types, Zod schemas and typed client sources
npm run openapi:check          # Fail if generated API artifacts are stale
npm run lint                   # Run ESLint
npm run format:check           # Check Prettier formatting
npm run format                 # Format repository files
npm run typecheck              # Compile TypeScript project references
npm run test                   # Run workspace and tooling tests
npm run build                  # Build all npm workspaces with a build script
npm run db:migrate             # Apply PostgreSQL migrations with node-pg-migrate
npm run db:rollback            # Roll back the latest migration
npm run db:seed                # Seed repeatable Finnish food and recipe data
```

## Backend and PostgreSQL

The first-release backend is in `services/api`; domain rules live in
`packages/domain`. It uses Fastify and generated Zod schemas from
`@foodistador/api-types`. Without `DATABASE_URL`, the API uses an in-memory
repository for development and tests. Set `DATABASE_URL` for PostgreSQL.

Start PostgreSQL with a Podman-compatible compose implementation:

```sh
podman compose up -d postgres
npm run db:migrate
npm run db:seed
npm run dev --workspace=@foodistador/api
```

Docker Compose is also compatible if it exposes the `docker compose` command.
Health is available at `GET /health`; PostgreSQL readiness is at `GET /ready`.

## Environment variables

Copy `.env.example` to `.env`. `@foodistador/config` provides Zod-based startup
validation. It currently validates `NODE_ENV`, `PORT`, `API_HOST`,
`DATABASE_URL`, and `LOG_LEVEL`; applications should call
`validateEnvironment()` during startup and exit with a readable error on failure.

## Generated OpenAPI artifacts

Generated files must not be edited manually. `scripts/generate-openapi.mjs` uses
pinned `openapi-typescript`, `openapi-zod-client`, and Redocly tooling to produce:

- `packages/api-types/src/openapi.ts` — generated TypeScript definitions
- `packages/api-types/src/generated-schemas.ts` — generated Zod runtime schemas
- `packages/api-client/src/index.ts` — typed `openapi-typescript-fetch` entry point

Run `npm run openapi:generate` after contract changes, review the diff, and run
`npm run openapi:check` to verify that committed artifacts are reproducible.
