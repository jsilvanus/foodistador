import assert from "node:assert/strict";
import test from "node:test";

import { validateEnvironment, validateEnvironmentSafe } from "../src/env.js";

test("environment defaults are development-ready", () => {
  const env = validateEnvironment({});

  assert.equal(env.NODE_ENV, "development");
  assert.equal(env.PORT, 3000);
  assert.equal(env.API_HOST, "127.0.0.1");
  assert.equal(env.LOG_LEVEL, "info");
});

test("environment rejects invalid ports", () => {
  const result = validateEnvironmentSafe({ PORT: "70000" });
  assert.equal(result.success, false);
});
