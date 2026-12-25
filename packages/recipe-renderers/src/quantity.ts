import type { RecipeQuantity } from "./model.js";

export function formatQuantity(quantity: RecipeQuantity, locale = "fi-FI"): string {
  const formatter = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 3,
  });
  return `${formatter.format(quantity.amount)} ${quantity.unit}`;
}

export function scaleQuantity(quantity: RecipeQuantity, factor: number): RecipeQuantity {
  return { amount: quantity.amount * factor, unit: quantity.unit };
}
