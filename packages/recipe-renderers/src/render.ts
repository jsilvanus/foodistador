import type { RecipePresentation, RecipeRenderControls } from "./model.js";
import { renderNormalRecipeHtml } from "./html.js";
import { renderEngineeredRecipeSvg } from "./svg.js";
import { exportSvgToPng } from "./png.js";

export function validateRecipeRenderControls(controls: RecipeRenderControls): RecipeRenderControls {
  if (controls.template !== "normal" && controls.template !== "engineered") {
    throw new Error(`Unsupported recipe presentation: ${String(controls.template)}`);
  }
  if (!["html", "svg", "png"].includes(controls.format)) {
    throw new Error(`Unsupported recipe export format: ${String(controls.format)}`);
  }
  if (
    controls.servings !== undefined &&
    (!Number.isFinite(controls.servings) || controls.servings <= 0)
  ) {
    throw new Error("Recipe presentation servings must be positive");
  }
  return {
    template: controls.template,
    format: controls.format,
    ...(controls.servings !== undefined ? { servings: controls.servings } : {}),
    locale: controls.locale ?? "fi-FI",
  };
}

export async function renderRecipeDocument(
  recipe: RecipePresentation,
  controls: RecipeRenderControls,
): Promise<string | Buffer> {
  const normalized = validateRecipeRenderControls(controls);
  if (normalized.template === "normal" && normalized.format === "html") {
    return renderNormalRecipeHtml(recipe, normalized);
  }
  if (normalized.template === "engineered" && normalized.format === "svg") {
    return renderEngineeredRecipeSvg(recipe, normalized);
  }
  if (normalized.template === "engineered" && normalized.format === "png") {
    const svg = renderEngineeredRecipeSvg(recipe, normalized);
    return exportSvgToPng(svg);
  }
  throw new Error(
    `Unsupported recipe presentation/export combination: ${normalized.template}/${normalized.format}`,
  );
}
