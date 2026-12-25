import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { createApp } from "../src/app.js";
import { InMemoryRepository } from "../src/repository.js";

async function withApp(run: (app: Awaited<ReturnType<typeof createApp>>) => Promise<void>) {
  const repository = new InMemoryRepository();
  const app = await createApp({ repository, logLevel: "silent" });
  try {
    await run(app);
  } finally {
    await app.close();
  }
}

test("thin vertical slice keeps plan and eating history separate", async () => {
  await withApp(async (app) => {
    const foodResponse = await app.inject({
      method: "POST",
      url: "/foods",
      payload: {
        name: "Kaura",
        category: "grain",
        baseUnit: "g",
        names: [{ value: "kaurahiutale", language: "fi", kind: "synonym" }],
      },
    });
    assert.equal(foodResponse.statusCode, 201);
    const food = foodResponse.json();

    const recipeResponse = await app.inject({
      method: "POST",
      url: "/recipes",
      payload: {
        name: "Puuro",
        ingredients: [{ foodId: food.id, quantity: { amount: 200, unit: "g" } }],
        steps: [{ position: 1, instruction: "Keitä." }],
        defaultServings: 4,
      },
    });
    assert.equal(recipeResponse.statusCode, 201);
    const recipe = recipeResponse.json();

    const planResponse = await app.inject({
      method: "POST",
      url: "/meal-plan",
      payload: {
        date: "2026-12-13",
        mealType: "breakfast",
        item: { type: "recipe", recipeId: recipe.id },
      },
    });
    assert.equal(planResponse.statusCode, 201);
    const occurrence = planResponse.json();

    const eatingResponse = await app.inject({
      method: "POST",
      url: "/eating-events",
      headers: { "idempotency-key": "thin-slice-1" },
      payload: {
        occurredAt: "2026-12-13T07:30:00+02:00",
        mealOccurrenceId: occurrence.id,
        items: [{ type: "recipe", recipeId: recipe.id, servings: 4 }],
      },
    });
    assert.equal(eatingResponse.statusCode, 201);
    const event = eatingResponse.json();
    assert.equal(event.source, "planned");

    const retryResponse = await app.inject({
      method: "POST",
      url: "/eating-events",
      headers: { "idempotency-key": "thin-slice-1" },
      payload: {
        occurredAt: "2026-12-13T07:30:00+02:00",
        mealOccurrenceId: occurrence.id,
        items: [{ type: "recipe", recipeId: recipe.id, servings: 4 }],
      },
    });
    assert.equal(retryResponse.statusCode, 200);
    assert.equal(retryResponse.json().id, event.id);

    const historyResponse = await app.inject({ method: "GET", url: "/eating-events" });
    assert.equal(historyResponse.statusCode, 200);
    assert.equal(historyResponse.json().items.length, 1);

    const skipResponse = await app.inject({
      method: "POST",
      url: "/meal-plan",
      payload: {
        date: "2026-12-14",
        mealType: "dinner",
        item: { type: "recipe", recipeId: recipe.id },
      },
    });
    const skippedOccurrence = skipResponse.json();
    const skipped = await app.inject({
      method: "POST",
      url: `/meal-plan/${skippedOccurrence.id}/skip`,
      payload: { reason: "Not hungry" },
    });
    assert.equal(skipped.statusCode, 200);
    assert.equal(skipped.json().status, "skipped");

    const historyAfterSkip = await app.inject({ method: "GET", url: "/eating-events" });
    assert.equal(historyAfterSkip.json().items.length, 1);
  });
});

test("idempotency key rejects a conflicting payload", async () => {
  await withApp(async (app) => {
    const first = await app.inject({
      method: "POST",
      url: "/eating-events",
      headers: { "idempotency-key": "conflict-key" },
      payload: {
        occurredAt: "2026-12-13T12:00:00Z",
        items: [{ type: "free_text", description: "Soup" }],
      },
    });
    assert.equal(first.statusCode, 201);
    const second = await app.inject({
      method: "POST",
      url: "/eating-events",
      headers: { "idempotency-key": "conflict-key" },
      payload: {
        occurredAt: "2026-12-14T12:00:00Z",
        items: [{ type: "free_text", description: "Pancakes" }],
      },
    });
    assert.equal(second.statusCode, 409);
  });
});

test("voided events are absent from eating-frequency analytics", async () => {
  await withApp(async (app) => {
    const created = await app.inject({
      method: "POST",
      url: "/eating-events",
      payload: {
        occurredAt: "2026-12-13T12:00:00Z",
        items: [{ type: "food", foodId: randomUUID(), quantity: { amount: 100, unit: "g" } }],
      },
    });
    const event = created.json();
    await app.inject({ method: "POST", url: `/eating-events/${event.id}/void` });
    const analytics = await app.inject({
      method: "GET",
      url: "/analytics/eating-frequency?groupBy=food",
    });
    assert.equal(analytics.statusCode, 200);
    assert.deepEqual(analytics.json().items, []);
  });
});
