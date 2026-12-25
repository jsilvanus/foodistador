import type { RecipePresentation, RecipeRenderControls } from "./model.js";
import { formatQuantity, scaleQuantity } from "./quantity.js";

function escapeXml(value: unknown): string {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length <= maxChars) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
      if (word.length > maxChars) {
        while (line.length > maxChars) {
          lines.push(line.slice(0, maxChars));
          line = line.slice(maxChars);
        }
      }
    }
  }
  if (line) lines.push(line);
  return lines;
}

export type EngineeredSvgOptions = Pick<RecipeRenderControls, "servings" | "locale">;

export function renderEngineeredRecipeSvg(
  recipe: RecipePresentation,
  options: EngineeredSvgOptions = {},
): string {
  const width = 794;
  const locale = options.locale ?? "fi-FI";
  const factor =
    options.servings && recipe.defaultServings > 0 ? options.servings / recipe.defaultServings : 1;

  const ingredientLines: Array<[string, string]> = recipe.ingredients.map((ingredient) => {
    const name = ingredient.name ?? (ingredient.foodId ? ingredient.foodId : "");
    const quantity = formatQuantity(scaleQuantity(ingredient.quantity, factor), locale);
    const suffix = [
      ingredient.preparation,
      ingredient.optional ? "optional" : undefined,
      ingredient.notes,
    ]
      .filter(Boolean)
      .join("; ");
    return [quantity, suffix ? `${name} — ${suffix}` : name];
  });

  const titleLines = wrapText(recipe.name, 48);
  const descriptionLines = recipe.description ? wrapText(recipe.description, 86) : [];
  const ingredientTextLines = ingredientLines.flatMap(([quantity, name]) =>
    wrapText(`${quantity}  ${name}`, 82).map((line) => `• ${line}`),
  );
  const orderedSteps = [...recipe.steps].sort((a, b) => a.position - b.position);
  const stepLines = orderedSteps.flatMap((step) =>
    wrapText(`${step.position}. ${step.instruction}`, 82).map((line) => line),
  );
  const metadataLines = [
    recipe.preparationMinutes !== undefined
      ? `Preparation ${recipe.preparationMinutes} min`
      : undefined,
    recipe.cookingMinutes !== undefined ? `Cooking ${recipe.cookingMinutes} min` : undefined,
  ].filter((line): line is string => Boolean(line));
  const sourceLines = recipe.source ? wrapText(`Source: ${recipe.source}`, 86) : [];
  const noteLines = recipe.notes ? wrapText(`Notes: ${recipe.notes}`, 86) : [];

  const lineCount =
    titleLines.length +
    descriptionLines.length +
    metadataLines.length +
    ingredientTextLines.length +
    stepLines.length +
    sourceLines.length +
    noteLines.length +
    14;
  const height = Math.max(1123, 70 + lineCount * 24);

  const lines: string[] = [];
  let y = 72;
  lines.push(
    `<text x="58" y="${y}" font-size="30" font-weight="700" fill="#111827">${escapeXml(titleLines[0] ?? "")}</text>`,
  );
  y += 36;
  for (const titleLine of titleLines.slice(1)) {
    lines.push(
      `<text x="58" y="${y}" font-size="30" font-weight="700" fill="#111827">${escapeXml(titleLine)}</text>`,
    );
    y += 36;
  }

  y += 8;
  for (const line of descriptionLines) {
    lines.push(`<text x="58" y="${y}" font-size="16" fill="#374151">${escapeXml(line)}</text>`);
    y += 22;
  }
  for (const line of metadataLines) {
    lines.push(`<text x="58" y="${y}" font-size="14" fill="#4b5563">${escapeXml(line)}</text>`);
    y += 20;
  }

  y += 18;
  lines.push(
    `<line x1="58" y1="${y}" x2="${width - 58}" y2="${y}" stroke="#d1d5db" stroke-width="2"/>`,
  );
  y += 34;
  lines.push(
    `<text x="58" y="${y}" font-size="20" font-weight="700" fill="#111827">Ingredients</text>`,
  );
  y += 28;
  for (const line of ingredientTextLines) {
    lines.push(`<text x="58" y="${y}" font-size="16" fill="#111827">${escapeXml(line)}</text>`);
    y += 24;
  }

  y += 18;
  lines.push(
    `<text x="58" y="${y}" font-size="20" font-weight="700" fill="#111827">Instructions</text>`,
  );
  y += 28;
  for (const line of stepLines) {
    lines.push(`<text x="58" y="${y}" font-size="16" fill="#111827">${escapeXml(line)}</text>`);
    y += 24;
  }

  for (const line of [...sourceLines, ...noteLines]) {
    y += 18;
    lines.push(`<text x="58" y="${y}" font-size="14" fill="#4b5563">${escapeXml(line)}</text>`);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Engineered presentation for ${escapeXml(recipe.name)}">
  <title>${escapeXml(recipe.name)} — engineered presentation</title>
  <rect width="${width}" height="${height}" fill="#ffffff"/>
  ${lines.join("\n  ")}
</svg>`;
}
