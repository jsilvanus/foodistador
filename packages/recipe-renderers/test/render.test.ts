import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  exportSvgToPng,
  formatQuantity,
  renderEngineeredRecipeSvg,
  renderNormalRecipeHtml,
  renderRecipeDocument,
  type RecipePresentation,
} from "../src/index.js";

async function fixture(): Promise<RecipePresentation> {
  const text = await readFile(new URL("./fixtures/recipe.json", import.meta.url), "utf8");
  return JSON.parse(text) as RecipePresentation;
}

test("normal HTML renders supplied structured recipe data", async () => {
  const recipe = await fixture();
  const before = JSON.stringify(recipe);
  const html = renderNormalRecipeHtml(recipe, { locale: "fi-FI" });

  assert.match(html, /Porkkanakeitto/);
  assert.match(html, /Pehmeä arkikeitto/);
  assert.match(html, /0,5 kg/);
  assert.equal(JSON.stringify(recipe), before);
});

test("engineered SVG is deterministic and handles overflow", async () => {
  const recipe = await fixture();
  recipe.ingredients.push({
    name: "A very long descriptive ingredient name that must wrap without changing the supplied content",
    quantity: { amount: 123.456, unit: "g" },
  });
  const controls = { template: "engineered" as const, locale: "fi-FI" };
  const first = renderEngineeredRecipeSvg(recipe, controls);
  const second = renderEngineeredRecipeSvg(recipe, controls);

  assert.equal(first, second);
  assert.match(first, /width="794"/);
  assert.match(first, /Porkkanakeitto/);
  assert.match(first, /123,456 g/);
  assert.equal(recipe.ingredients.at(-1)?.quantity.amount, 123.456);
});

test("quantity formatting is locale-aware", () => {
  assert.equal(formatQuantity({ amount: 1.25, unit: "dl" }, "fi-FI"), "1,25 dl");
  assert.equal(formatQuantity({ amount: 1.25, unit: "dl" }, "en-US"), "1.25 dl");
});

test("PNG export starts with the PNG signature", async () => {
  const recipe = await fixture();
  const svg = renderEngineeredRecipeSvg(recipe, { locale: "fi-FI" });
  const png = await exportSvgToPng(svg);
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);

  const rendered = await renderRecipeDocument(recipe, {
    template: "engineered",
    format: "png",
    locale: "fi-FI",
  });
  assert.ok(Buffer.isBuffer(rendered));
});
