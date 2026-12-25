# Foodistador MCP adapter

This package is a local STDIO MCP server generated from:

- `../../openapi/openapi.yaml`
- `../../openapi/mcp/tools.yaml`

Run `npm run mcp:generate` after contract or mapping changes. The server must
not contain Foodistador domain rules: every operation call is dispatched through
the application HTTP API using the generated `operationId` binding.

Search/get operations are read-oriented; they are represented as resources or
read-only tools. Manage, plan, record, shopping and suggestions are writes.
Destructive tools require explicit `confirm: true` in the MCP arguments.

Start after the API is available:

```sh
FOODISTADOR_API_BASE_URL=http://127.0.0.1:3000/api/v1 npm run start --workspace @foodistador/mcp
```
