import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("root package declares npm workspaces and required commands", async () => {
  const pkg = JSON.parse(await readFile("package.json", "utf8"));

  assert.deepEqual(pkg.workspaces, ["apps/*", "services/*", "packages/*"]);
  for (const script of ["lint", "typecheck", "test", "build", "openapi:validate"]) {
    assert.equal(typeof pkg.scripts[script], "string");
  }
  assert.equal(pkg.devDependencies["openapi-typescript"], "7.13.0");
  assert.equal(pkg.devDependencies["@redocly/cli"], "2.91.0");
});

test("generated OpenAPI artifacts are present", async () => {
  await readFile("packages/api-types/src/openapi.ts", "utf8");
  await readFile("packages/api-types/src/generated-schemas.ts", "utf8");
  await readFile("packages/api-client/src/index.ts", "utf8");
});
