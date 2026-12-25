import assert from "node:assert/strict";
import test from "node:test";

import { schemas } from "../src/generated-schemas.js";

test("generated API runtime schema validates an API error", () => {
  const result = schemas.Problem.safeParse({
    type: "https://example.com/problem",
    title: "Bad Request",
    status: 400,
  });

  assert.equal(result.success, true);
});
