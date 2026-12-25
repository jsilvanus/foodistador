import type { RecipePresentation, RecipeRenderControls } from "./model.js";
import { PRINT_CSS } from "./model.js";
import { formatQuantity, scaleQuantity } from "./quantity.js";

function escapeHtml(value: unknown): string {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderNormalRecipeHtml(
  recipe: RecipePresentation,
  controls: Pick<RecipeRenderControls, "servings" | "locale"> = {},
): string {
  const locale = controls.locale ?? "fi-FI";
  const factor =
    controls.servings && recipe.defaultServings > 0
      ? controls.servings / recipe.defaultServings
      : 1;

  const ingredients = recipe.ingredients
    .map((ingredient) => {
      const label = ingredient.name ?? (ingredient.foodId ? ingredient.foodId : "");
      const quantity = formatQuantity(scaleQuantity(ingredient.quantity, factor), locale);
      const details = [
        ingredient.preparation,
        ingredient.optional ? "optional" : undefined,
        ingredient.notes,
      ]
        .filter(Boolean)
        .map((value) => escapeHtml(value))
        .join("; ");
      return `<li><span class="quantity">${escapeHtml(quantity)}</span> ${escapeHtml(label)}${details ? `<small> (${details})</small>` : ""}</li>`;
    })
    .join("\n");

  const steps = [...recipe.steps]
    .sort((a, b) => a.position - b.position)
    .map((step) => {
      const timing = [
        step.durationMinutes !== undefined ? `${step.durationMinutes} min` : undefined,
        step.temperatureC !== undefined ? `${step.temperatureC} °C` : undefined,
        step.equipment?.length ? `Equipment: ${step.equipment.join(", ")}` : undefined,
      ]
        .filter(Boolean)
        .join(" · ");
      return `<li><span>${escapeHtml(step.instruction)}</span>${timing ? `<small>${escapeHtml(timing)}</small>` : ""}</li>`;
    })
    .join("\n");

  const description = recipe.description
    ? `<p class="description">${escapeHtml(recipe.description)}</p>`
    : "";
  const metadata = [
    recipe.preparationMinutes !== undefined
      ? `Preparation: ${recipe.preparationMinutes} min`
      : undefined,
    recipe.cookingMinutes !== undefined ? `Cooking: ${recipe.cookingMinutes} min` : undefined,
  ]
    .filter(Boolean)
    .join(" · ");
  const source = recipe.source ? `<p class="source">Source: ${escapeHtml(recipe.source)}</p>` : "";
  const notes = recipe.notes
    ? `<section class="notes"><h2>Notes</h2><p>${escapeHtml(recipe.notes)}</p></section>`
    : "";

  return `<!doctype html>
<html lang="${escapeHtml(locale)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(recipe.name)}</title>
  <style>${PRINT_CSS}</style>
</head>
<body>
  <article class="recipe">
    <h1>${escapeHtml(recipe.name)}</h1>
    ${description}
    ${metadata ? `<p class="timing">${escapeHtml(metadata)}</p>` : ""}
    ${source}
    <section class="ingredients">
      <h2>Ingredients</h2>
      <ul>${ingredients}</ul>
    </section>
    <section class="steps">
      <h2>Instructions</h2>
      <ol>${steps}</ol>
    </section>
    ${notes}
  </article>
</body>
</html>`;
}
