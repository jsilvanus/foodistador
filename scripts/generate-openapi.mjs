import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const openapi = path.join(repoRoot, "openapi", "openapi.yaml");
const typesOutput = path.join(repoRoot, "packages", "api-types", "src", "openapi.ts");
const schemasOutput = path.join(repoRoot, "packages", "api-types", "src", "generated-schemas.ts");

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run(path.join(repoRoot, "node_modules", ".bin", "openapi-typescript"), [
  openapi,
  "--output",
  typesOutput,
]);

run(path.join(repoRoot, "node_modules", ".bin", "openapi-zod-client"), [
  openapi,
  "--output",
  schemasOutput,
  "--export-schemas",
]);
