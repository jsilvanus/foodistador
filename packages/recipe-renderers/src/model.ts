export interface RecipeQuantity {
  amount: number;
  unit: string;
}

export interface RecipeIngredient {
  name?: string;
  foodId?: string;
  quantity: RecipeQuantity;
  preparation?: string;
  optional?: boolean;
  notes?: string;
}

export interface RecipeStep {
  position: number;
  instruction: string;
  durationMinutes?: number;
  temperatureC?: number;
  equipment?: string[];
}

export interface RecipePresentation {
  id?: string;
  name: string;
  description?: string;
  categories?: string[];
  tags?: string[];
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  defaultServings: number;
  preparationMinutes?: number;
  cookingMinutes?: number;
  source?: string;
  notes?: string;
}

export type RecipeTemplate = "normal" | "engineered";
export type RecipeExportFormat = "html" | "svg" | "png";

export interface RecipeRenderControls {
  template: RecipeTemplate;
  format: RecipeExportFormat;
  servings?: number;
  locale?: string;
}

export const PRINT_CSS = `
@page { margin: 12mm; }
body { margin: 0; color: #111827; background: #fff; font-family: Georgia, serif; }
.recipe { max-width: 180mm; margin: 0 auto; }
.recipe h1 { break-after: avoid; }
.ingredients, .steps { break-inside: avoid-page; }
@media print {
  a { color: inherit; text-decoration: none; }
  .recipe-controls { display: none !important; }
}
`;
