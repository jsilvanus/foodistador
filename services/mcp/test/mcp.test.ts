import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import YAML from "yaml";
import {
  callApplicationApi,
  dispatchOperation,
  findTool,
  resourceArguments,
  toolsList,
} from "../src/server.js";
import { generateMcpProjection } from "../../../scripts/generate-mcp.mjs";

const openapi = YAML.parse(
  fs.readFileSync(new URL("../../../openapi/openapi.yaml", import.meta.url), "utf8"),
);

test("generated MCP tools are derived and have JSON input schemas", () => {
  const mapping = YAML.parse(
    fs.readFileSync(new URL("../../../openapi/mcp/tools.yaml", import.meta.url), "utf8"),
  );
  const projection = generateMcpProjection(openapi, mapping);
  assert.ok(projection.tools.length > 20);
  for (const tool of projection.tools) {
    assert.equal(tool.inputSchema.type, "object");
    assert.equal(tool.inputSchema.additionalProperties, false);
  }
  assert.ok(findTool("searchFoods"));
  assert.equal(
    toolsList().some((tool) => tool.name === "search_foods"),
    true,
  );
});

test("unknown operationIds are rejected", () => {
  const mapping = {
    version: 1,
    groups: {
      search: {
        readOnly: true,
        tools: [
          {
            name: "unknown",
            operationId: "doesNotExist",
            parameters: [],
          },
        ],
      },
    },
  };
  assert.throws(() => generateMcpProjection(openapi, mapping), /Unknown operationId/);
});

test("ambiguous and unsupported mappings are rejected", () => {
  assert.throws(
    () =>
      generateMcpProjection(openapi, {
        version: 1,
        groups: {
          search: {
            tools: [
              { name: "same", operationId: "listRotations", parameters: [] },
              { name: "same", operationId: "listShoppingLists", parameters: [] },
            ],
          },
        },
      }),
    /duplicate MCP tool name/,
  );
});

test("dispatch bindings map paths, queries and request bodies", () => {
  const search = dispatchOperation("searchFoods", {
    q: "por",
    personalOnly: false,
    limit: 10,
  });
  assert.equal(search.method, "GET");
  assert.equal(search.urlPath, "/foods?q=por&personalOnly=false&limit=10");

  const meal = dispatchOperation("assignMeal", {
    body: {
      date: "2026-12-13",
      mealType: "dinner",
      item: { type: "recipe", recipeId: "11111111-1111-4111-8111-111111111111" },
    },
  });
  assert.equal(meal.method, "POST");
  assert.equal(meal.urlPath, "/meal-plan");
  assert.equal((meal.body as { mealType: string }).mealType, "dinner");
});

test("destructive operations require explicit confirmation", () => {
  assert.throws(() => dispatchOperation("voidEatingEvent", {}), /Explicit confirmation/);
  const dispatch = dispatchOperation("voidEatingEvent", {
    eatingEventId: "11111111-1111-4111-8111-111111111111",
    confirm: true,
  });
  assert.equal(dispatch.method, "POST");
  assert.match(dispatch.urlPath, /\/eating-events\/.+\/void/);
});

test("resource URI templates resolve stable resource arguments", () => {
  const resolved = resourceArguments("foodistador://foods/11111111-1111-4111-8111-111111111111");
  assert.equal(resolved?.resource.operationId, "getFood");
  assert.equal(resolved?.arguments.foodId, "11111111-1111-4111-8111-111111111111");
});

test("calls go through the application API", async () => {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const result = await callApplicationApi(
    "searchFoods",
    { q: "kaali" },
    {
      baseUrl: "http://api.example/api/v1",
      fetchImpl: async (input, init) => {
        calls.push({ url: String(input), init: init ?? {} });
        return new Response(JSON.stringify({ items: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      },
    },
  );
  assert.deepEqual(result, { items: [] });
  assert.equal(
    calls[0]?.url,
    "http://api.example/api/v1/foods?q=kaali&personalOnly=false&limit=25",
  );
  assert.equal(calls[0]?.init.method, "GET");
});
