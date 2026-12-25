export type MealType = "breakfast" | "lunch" | "dinner" | "supper" | "snack" | "other";

export interface Quantity {
  amount: number;
  unit: string;
}

export interface UnitConversion {
  unit: string;
  factor: number;
}

export interface FoodName {
  value: string;
  language: string;
  kind?: "preferred" | "synonym" | "translation";
}

export interface Food {
  id: string;
  name: string;
  names?: FoodName[];
  category: string;
  baseUnit: string;
  conversions?: UnitConversion[];
  shoppingCategory?: string;
  isPersonal?: boolean;
  preferredBrand?: string | null;
  packageSize?: Quantity | null;
  archived?: boolean;
}

export interface FoodReference {
  foodId: string;
  quantity: Quantity;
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

export interface Recipe {
  id: string;
  name: string;
  description?: string;
  categories?: string[];
  tags?: string[];
  ingredients: FoodReference[];
  steps: RecipeStep[];
  defaultServings: number;
  preparationMinutes?: number;
  cookingMinutes?: number;
  source?: string;
  notes?: string;
  archived?: boolean;
}

export interface FoodSetItem {
  foodId: string;
  quantity: Quantity;
  optional?: boolean;
}

export interface FoodSet {
  id: string;
  name: string;
  mealType: MealType;
  items: FoodSetItem[];
  notes?: string;
}

export type PlannedItem =
  | { type: "recipe"; recipeId: string }
  | { type: "food_set"; foodSetId: string };

export interface RotationSlot {
  week: number;
  weekday: number;
  mealType: MealType;
  item: PlannedItem;
  fixed?: boolean;
}

export interface RotationConstraints {
  avoidRecentDays?: number;
  categoryTargets?: Array<{ category: string; targetCount: number }>;
  fixedWeekdaySlots?: RotationSlot[];
}

export interface Rotation {
  id: string;
  name: string;
  lengthWeeks: number;
  mealTypes?: MealType[];
  slots: RotationSlot[];
  constraints?: RotationConstraints;
  active?: boolean;
}

export interface MealOccurrence {
  id: string;
  date: string;
  mealType: MealType;
  item: PlannedItem;
  rotationId?: string | null;
  servings?: number;
  status: "planned" | "skipped";
  notes?: string;
  eatingEventId?: string | null;
}

export type ConsumedItem =
  | { type: "recipe"; recipeId: string; servings?: number }
  | { type: "food_set"; foodSetId: string; servings?: number }
  | { type: "food"; foodId: string; quantity: Quantity }
  | { type: "free_text"; description: string };

export interface EatingEvent {
  id: string;
  occurredAt: string;
  items: ConsumedItem[];
  source: "planned" | "unplanned" | "partially_planned";
  mealOccurrenceId?: string | null;
  notes?: string;
  voidedAt?: string | null;
}

export interface ShoppingItem {
  id: string;
  foodId?: string | null;
  name: string;
  requiredQuantity: Quantity;
  purchasedQuantity?: Quantity;
  purchased: boolean;
  shoppingCategory?: string;
  sources: string[];
  manual: boolean;
}

export interface ShoppingList {
  id: string;
  name: string;
  from: string;
  to: string;
  status: "open" | "completed" | "archived";
  items: ShoppingItem[];
}

export interface PantryItem {
  id: string;
  foodId: string;
  quantity: Quantity;
  expiresOn?: string | null;
  location?: string;
  notes?: string;
}

export class DomainValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DomainValidationError";
  }
}

export function createQuantity(amount: number, unit: string): Quantity {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new DomainValidationError("Quantity amount must be greater than zero");
  }
  if (!unit.trim()) {
    throw new DomainValidationError("Quantity unit is required");
  }
  return { amount, unit: unit.trim().toLowerCase() };
}

export function convertQuantity(
  quantity: Quantity,
  targetUnit: string,
  baseUnit: string,
  conversions: UnitConversion[],
): Quantity {
  const from = quantity.unit.toLowerCase();
  const to = targetUnit.toLowerCase();
  const base = baseUnit.toLowerCase();
  if (from === to) return createQuantity(quantity.amount, to);

  const factorToBase = (unit: string): number | undefined => {
    if (unit === base) return 1;
    return conversions.find((conversion) => conversion.unit.toLowerCase() === unit)?.factor;
  };
  const fromFactor = factorToBase(from);
  const toFactor = factorToBase(to);
  if (!fromFactor || !toFactor) {
    throw new DomainValidationError(
      `Cannot convert quantity from ${quantity.unit} to ${targetUnit}: explicit conversion is missing`,
    );
  }
  return createQuantity((quantity.amount * fromFactor) / toFactor, to);
}

export function scaleRecipe(recipe: Recipe, servings: number): Recipe {
  if (!Number.isFinite(servings) || servings <= 0) {
    throw new DomainValidationError("Servings must be greater than zero");
  }
  const factor = servings / recipe.defaultServings;
  return {
    ...recipe,
    ingredients: recipe.ingredients.map((ingredient) => ({
      ...ingredient,
      quantity: createQuantity(ingredient.quantity.amount * factor, ingredient.quantity.unit),
    })),
  };
}

export interface ShoppingSource {
  foodId: string;
  name: string;
  quantity: Quantity;
  unitBase: string;
  conversions: UnitConversion[];
  source: string;
  shoppingCategory?: string;
}

export function aggregateShopping(
  sources: ShoppingSource[],
  mergeEquivalentFoods = true,
): Array<{
  foodId: string | null;
  name: string;
  quantity: Quantity;
  shoppingCategory?: string;
  sources: string[];
}> {
  const groups = new Map<
    string,
    {
      foodId: string | null;
      name: string;
      quantity: Quantity;
      baseUnit: string;
      conversions: UnitConversion[];
      shoppingCategory: string | undefined;
      sources: string[];
    }
  >();

  for (const input of sources) {
    const key = mergeEquivalentFoods ? input.foodId : `${input.foodId}:${input.quantity.unit}`;
    let group = groups.get(key);
    if (!group) {
      group = {
        foodId: input.foodId,
        name: input.name,
        quantity: { amount: 0, unit: input.unitBase },
        baseUnit: input.unitBase,
        conversions: input.conversions,
        shoppingCategory: input.shoppingCategory,
        sources: [],
      };
      groups.set(key, group);
    }
    const current = groups.get(key);
    if (!current)
      throw new DomainValidationError("Shopping aggregation could not create its source group");
    const converted = convertQuantity(
      input.quantity,
      current.baseUnit,
      input.unitBase,
      input.conversions,
    );
    current.quantity = createQuantity(
      current.quantity.amount + converted.amount,
      current.quantity.unit,
    );
    if (!current.sources.includes(input.source)) current.sources.push(input.source);
  }

  return [...groups.values()].map((group) => ({
    foodId: group.foodId,
    name: group.name,
    quantity: group.quantity,
    ...(group.shoppingCategory ? { shoppingCategory: group.shoppingCategory } : {}),
    sources: group.sources,
  }));
}

export function validateRotation(rotation: Pick<Rotation, "lengthWeeks" | "slots">): void {
  if (
    !Number.isInteger(rotation.lengthWeeks) ||
    rotation.lengthWeeks < 1 ||
    rotation.lengthWeeks > 4
  ) {
    throw new DomainValidationError("Rotation length must be between one and four weeks");
  }
  const seen = new Set<string>();
  for (const slot of rotation.slots) {
    if (!Number.isInteger(slot.week) || slot.week < 1 || slot.week > rotation.lengthWeeks) {
      throw new DomainValidationError("Rotation slot week is outside the rotation length");
    }
    if (!Number.isInteger(slot.weekday) || slot.weekday < 1 || slot.weekday > 7) {
      throw new DomainValidationError("Rotation slot weekday must be ISO 1 through 7");
    }
    if (!["breakfast", "lunch", "dinner", "supper", "snack", "other"].includes(slot.mealType)) {
      throw new DomainValidationError("Rotation slot has an invalid meal type");
    }
    const key = `${slot.week}:${slot.weekday}:${slot.mealType}`;
    if (seen.has(key)) throw new DomainValidationError("Rotation contains duplicate slots");
    seen.add(key);
  }
}

export function validateMealOccurrence(
  occurrence: Pick<MealOccurrence, "date" | "mealType" | "item" | "status" | "servings">,
): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(occurrence.date)) {
    throw new DomainValidationError("Meal occurrence date must be an unqualified YYYY-MM-DD date");
  }
  if (!["breakfast", "lunch", "dinner", "supper", "snack", "other"].includes(occurrence.mealType)) {
    throw new DomainValidationError("Meal occurrence has an invalid meal type");
  }
  if (!["planned", "skipped"].includes(occurrence.status)) {
    throw new DomainValidationError("Meal occurrence has an invalid status");
  }
  if (
    occurrence.servings !== undefined &&
    (!Number.isFinite(occurrence.servings) || occurrence.servings <= 0)
  ) {
    throw new DomainValidationError("Meal occurrence servings must be greater than zero");
  }
  if (occurrence.item.type !== "recipe" && occurrence.item.type !== "food_set") {
    throw new DomainValidationError("Meal occurrence must reference a recipe or food set");
  }
}

export function validateEatingEvent(event: Pick<EatingEvent, "occurredAt" | "items">): void {
  if (!/(Z|[+-]\d{2}:\d{2})$/.test(event.occurredAt)) {
    throw new DomainValidationError("Eating event occurredAt must include a timezone offset or Z");
  }
  if (!event.items.length)
    throw new DomainValidationError("Eating event must contain at least one consumed item");
  for (const item of event.items) {
    if (item.type === "recipe" || item.type === "food_set") {
      if (item.servings !== undefined && (!Number.isFinite(item.servings) || item.servings <= 0)) {
        throw new DomainValidationError("Consumed serving count must be greater than zero");
      }
    } else if (item.type === "food") {
      createQuantity(item.quantity.amount, item.quantity.unit);
    } else if (!item.description.trim()) {
      throw new DomainValidationError("Free-text consumed item description is required");
    }
  }
}

export function deriveEatingEventSource(mealOccurrenceId?: string | null): "planned" | "unplanned" {
  return mealOccurrenceId ? "planned" : "unplanned";
}

export interface FrequencyStat {
  subjectId: string | null;
  subjectType: "food" | "recipe" | "category";
  name: string;
  occurrenceCount: number;
  lastEatenAt: string | null;
  daysSinceLastEaten: number | null;
  targetIntervalDays?: number | null;
}

export function historyRecencyFrequency(
  events: EatingEvent[],
  subjects: Array<{ id: string | null; subjectType: "food" | "recipe" | "category"; name: string }>,
  now = new Date(),
  resolver: (
    event: EatingEvent,
    subject: { id: string | null; subjectType: "food" | "recipe" | "category"; name: string },
  ) => boolean,
): FrequencyStat[] {
  const active = events.filter((event) => !event.voidedAt);
  return subjects.map((subject) => {
    const matching = active.filter((event) => resolver(event, subject));
    let lastEatenAt: string | null = null;
    for (const event of matching) {
      if (!lastEatenAt || Date.parse(event.occurredAt) > Date.parse(lastEatenAt)) {
        lastEatenAt = event.occurredAt;
      }
    }
    const days = lastEatenAt
      ? Math.max(0, Math.floor((now.getTime() - Date.parse(lastEatenAt)) / 86_400_000))
      : null;
    return {
      subjectId: subject.id,
      subjectType: subject.subjectType,
      name: subject.name,
      occurrenceCount: matching.length,
      lastEatenAt,
      daysSinceLastEaten: days,
      targetIntervalDays: null,
    };
  });
}
