import assert from "node:assert/strict";
import test from "node:test";
import {
  aggregateShopping,
  convertQuantity,
  createQuantity,
  historyRecencyFrequency,
  scaleRecipe,
  validateEatingEvent,
  validateMealOccurrence,
  validateRotation,
  type EatingEvent,
  type Recipe,
} from "../src/index.js";

test("quantity conversion uses only explicit conversions", () => {
  assert.deepEqual(
    convertQuantity(createQuantity(2, "kg"), "g", "g", [{ unit: "kg", factor: 1000 }]),
    {
      amount: 2000,
      unit: "g",
    },
  );
  assert.throws(() => convertQuantity(createQuantity(2, "cup"), "g", "g", []));
});

test("recipe scaling does not mutate the stored recipe", () => {
  const recipe: Recipe = {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Test",
    ingredients: [
      { foodId: "00000000-0000-4000-8000-000000000002", quantity: { amount: 200, unit: "g" } },
    ],
    steps: [{ position: 1, instruction: "Mix" }],
    defaultServings: 4,
  };
  const scaled = scaleRecipe(recipe, 2);
  assert.equal(scaled.ingredients[0].quantity.amount, 100);
  assert.equal(recipe.ingredients[0].quantity.amount, 200);
});

test("shopping aggregation retains provenance and rejects incompatible units", () => {
  const result = aggregateShopping([
    {
      foodId: "a",
      name: "Maito",
      quantity: { amount: 500, unit: "ml" },
      unitBase: "ml",
      conversions: [],
      source: "Recipe A",
    },
    {
      foodId: "a",
      name: "Maito",
      quantity: { amount: 0.5, unit: "l" },
      unitBase: "ml",
      conversions: [{ unit: "l", factor: 1000 }],
      source: "Recipe B",
    },
  ]);
  assert.equal(result[0].quantity.amount, 1000);
  assert.deepEqual(result[0].sources, ["Recipe A", "Recipe B"]);
  assert.throws(() =>
    aggregateShopping([
      {
        foodId: "b",
        name: "Jauho",
        quantity: { amount: 1, unit: "cup" },
        unitBase: "g",
        conversions: [],
        source: "Recipe",
      },
    ]),
  );
});

test("rotation, meal and eating event validation protect the invariants", () => {
  assert.throws(() => validateRotation({ lengthWeeks: 5, slots: [] }));
  assert.throws(() =>
    validateMealOccurrence({
      date: "bad-date",
      mealType: "dinner",
      item: { type: "recipe", recipeId: "x" },
      status: "planned",
    }),
  );
  assert.throws(() =>
    validateEatingEvent({
      occurredAt: "2026-12-13T12:00:00",
      items: [{ type: "free_text", description: "Soup" }],
    }),
  );
  assert.doesNotThrow(() =>
    validateEatingEvent({
      occurredAt: "2026-12-13T12:00:00Z",
      items: [{ type: "free_text", description: "Soup" }],
    }),
  );
});

test("history recency and frequency exclude voided events", () => {
  const events: EatingEvent[] = [
    {
      id: "1",
      occurredAt: "2026-12-10T12:00:00Z",
      items: [{ type: "free_text", description: "Oatmeal" }],
      source: "unplanned",
    },
    {
      id: "2",
      occurredAt: "2026-12-12T12:00:00Z",
      items: [{ type: "recipe", recipeId: "recipe-1" }],
      source: "planned",
      voidedAt: "2026-12-12T13:00:00Z",
    },
  ];
  const result = historyRecencyFrequency(
    events,
    [{ id: "recipe-1", subjectType: "recipe", name: "Test recipe" }],
    new Date("2026-12-13T12:00:00Z"),
    (event, subject) =>
      event.items.some((item) => item.type === "recipe" && item.recipeId === subject.id),
  );
  assert.equal(result[0].occurrenceCount, 0);
  assert.equal(result[0].lastEatenAt, null);
});
