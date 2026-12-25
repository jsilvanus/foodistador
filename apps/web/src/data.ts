import type {
  EatingEvent,
  Food,
  FoodSet,
  MealOccurrence,
  PantryItem,
  Recipe,
  Rotation,
  ShoppingList,
} from "./types";

export const seedFoods: Food[] = [
  { id: "10000000-0000-4000-8000-000000000001", name: "Pasta", category: "Viljat", baseUnit: "g", shoppingCategory: "Kuiva-aineet", isPersonal: false, archived: false },
  { id: "10000000-0000-4000-8000-000000000002", name: "Broileri", category: "Liha", baseUnit: "g", shoppingCategory: "Liha ja kala", isPersonal: false, archived: false },
  { id: "10000000-0000-4000-8000-000000000003", name: "Tomaatti", category: "Kasvikset", baseUnit: "piece", shoppingCategory: "Tuoretuotteet", isPersonal: false, archived: false },
  { id: "10000000-0000-4000-8000-000000000004", name: "Jogurtti", category: "Maitotuotteet", baseUnit: "g", shoppingCategory: "Maitotuotteet", isPersonal: false, archived: false },
  { id: "10000000-0000-4000-8000-000000000005", name: "Kaura", category: "Viljat", baseUnit: "g", shoppingCategory: "Aamiaiset", isPersonal: false, archived: false },
  { id: "10000000-0000-4000-8000-000000000006", name: "Banaani", category: "Hedelmät", baseUnit: "piece", shoppingCategory: "Hedelmät", isPersonal: false, archived: false },
];

export const seedRecipes: Recipe[] = [
  {
    id: "20000000-0000-4000-8000-000000000001",
    name: "Broilerpasta",
    description: "Nopea arkiruoka tomaattikastikkeella.",
    categories: ["Pasta"],
    tags: ["arkiruoka", "suosikki"],
    ingredients: [
      { foodId: seedFoods[0]!.id, quantity: { amount: 400, unit: "g" }, optional: false },
      { foodId: seedFoods[1]!.id, quantity: { amount: 500, unit: "g" }, optional: false },
      { foodId: seedFoods[2]!.id, quantity: { amount: 4, unit: "piece" }, optional: false },
    ],
    steps: [
      { position: 1, instruction: "Keitä pasta pakkauksen ohjeen mukaan.", durationMinutes: 10 },
      { position: 2, instruction: "Paista broileri ja lisää tomaatit.", durationMinutes: 15 },
      { position: 3, instruction: "Sekoita pasta ja kastike.", durationMinutes: 2 },
    ],
    defaultServings: 4,
    preparationMinutes: 10,
    cookingMinutes: 20,
  },
  {
    id: "20000000-0000-4000-8000-000000000002",
    name: "Kaurapuuro",
    description: "Hidas aamupala banaanilla.",
    categories: ["Aamiainen"],
    tags: ["aamupala"],
    ingredients: [
      { foodId: seedFoods[4]!.id, quantity: { amount: 100, unit: "g" }, optional: false },
      { foodId: seedFoods[5]!.id, quantity: { amount: 1, unit: "piece" }, optional: false },
    ],
    steps: [
      { position: 1, instruction: "Keitä kaura veden kanssa.", durationMinutes: 5 },
      { position: 2, instruction: "Lisää viipaloitu banaani.", durationMinutes: 1 },
    ],
    defaultServings: 2,
  },
];

export const seedFoodSets: FoodSet[] = [
  {
    id: "30000000-0000-4000-8000-000000000001",
    name: "Jogurtti & banaani",
    mealType: "breakfast",
    items: [
      { foodId: seedFoods[3]!.id, quantity: { amount: 200, unit: "g" }, optional: false },
      { foodId: seedFoods[5]!.id, quantity: { amount: 1, unit: "piece" }, optional: false },
    ],
  },
];

export const seedRotation: Rotation = {
  id: "40000000-0000-4000-8000-000000000001",
  name: "Normaali viikko",
  lengthWeeks: 2,
  mealTypes: ["breakfast", "dinner"],
  active: true,
  slots: [
    { week: 1, weekday: 1, mealType: "dinner", item: { type: "recipe", recipeId: seedRecipes[0]!.id }, fixed: true },
    { week: 1, weekday: 2, mealType: "breakfast", item: { type: "food_set", foodSetId: seedFoodSets[0]!.id }, fixed: false },
    { week: 1, weekday: 3, mealType: "dinner", item: { type: "recipe", recipeId: seedRecipes[1]!.id }, fixed: false },
  ],
};

export function dateOffset(offset: number): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
}

export const seedPlan: MealOccurrence[] = [
  {
    id: "50000000-0000-4000-8000-000000000001",
    date: dateOffset(0),
    mealType: "dinner",
    item: { type: "recipe", recipeId: seedRecipes[0]!.id },
    status: "planned",
    servings: 4,
  },
  {
    id: "50000000-0000-4000-8000-000000000002",
    date: dateOffset(1),
    mealType: "dinner",
    item: { type: "recipe", recipeId: seedRecipes[1]!.id },
    status: "planned",
  },
  {
    id: "50000000-0000-4000-8000-000000000003",
    date: dateOffset(2),
    mealType: "breakfast",
    item: { type: "food_set", foodSetId: seedFoodSets[0]!.id },
    status: "planned",
  },
];

export const seedEvents: EatingEvent[] = [
  {
    id: "60000000-0000-4000-8000-000000000001",
    occurredAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    items: [{ type: "recipe", recipeId: seedRecipes[0]!.id, servings: 4 }],
    source: "planned",
  },
  {
    id: "60000000-0000-4000-8000-000000000002",
    occurredAt: new Date(Date.now() - 18 * 86400000).toISOString(),
    items: [{ type: "free_text", description: "Keitto" }],
    source: "unplanned",
  },
];

export const seedPantry: PantryItem[] = [
  {
    id: "70000000-0000-4000-8000-000000000001",
    foodId: seedFoods[0]!.id,
    quantity: { amount: 250, unit: "g" },
    location: "Kaappi",
  },
];

export const seedShopping: ShoppingList = {
  id: "80000000-0000-4000-8000-000000000001",
  name: "Viikon ostoslista",
  from: dateOffset(0),
  to: dateOffset(6),
  status: "open",
  items: [
    { id: "90000000-0000-4000-8000-000000000001", foodId: seedFoods[1]!.id, name: "Broileri", requiredQuantity: { amount: 500, unit: "g" }, purchased: false, shoppingCategory: "Liha ja kala", sources: ["Broilerpasta"], manual: false },
    { id: "90000000-0000-4000-8000-000000000002", foodId: seedFoods[2]!.id, name: "Tomaatti", requiredQuantity: { amount: 4, unit: "piece" }, purchased: false, shoppingCategory: "Tuoretuotteet", sources: ["Broilerpasta"], manual: false },
    { id: "90000000-0000-4000-8000-000000000003", name: "Leipä", requiredQuantity: { amount: 1, unit: "piece" }, purchased: true, shoppingCategory: "Leipä", sources: ["Tukkuvarasto"], manual: true },
  ],
};
