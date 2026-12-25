import { makeApi, Zodios, type ZodiosOptions } from "@zodios/core";
import { z } from "zod";

const UnitConversion = z.object({ unit: z.string(), factor: z.number().gt(0) }).passthrough();
const Quantity = z.object({ amount: z.number().gt(0), unit: z.string() }).passthrough();
const Food = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    names: z
      .array(
        z
          .object({
            value: z.string(),
            language: z.string(),
            kind: z.enum(["preferred", "synonym", "translation"]).optional(),
          })
          .passthrough(),
      )
      .optional(),
    category: z.string(),
    baseUnit: z.string(),
    conversions: z.array(UnitConversion).optional(),
    shoppingCategory: z.string().optional(),
    isPersonal: z.boolean().optional(),
    preferredBrand: z.union([z.string(), z.null()]).optional(),
    packageSize: z.union([Quantity, z.null()]).optional(),
    archived: z.boolean().optional().default(false),
  })
  .passthrough();
const PageInfo = z
  .object({
    limit: z.number().int().gte(1).lte(100),
    nextCursor: z.union([z.string(), z.null()]).optional(),
  })
  .passthrough();
const FoodPage = z.object({ items: z.array(Food), page: PageInfo }).passthrough();
const FoodInput = z
  .object({
    name: z.string().min(1).max(160),
    names: z
      .array(
        z
          .object({
            value: z.string(),
            language: z.string(),
            kind: z.enum(["preferred", "synonym", "translation"]).optional(),
          })
          .passthrough(),
      )
      .optional(),
    category: z.string(),
    baseUnit: z.string(),
    conversions: z.array(UnitConversion).optional(),
    shoppingCategory: z.string().optional(),
    isPersonal: z.boolean().optional().default(false),
    preferredBrand: z.union([z.string(), z.null()]).optional(),
    packageSize: z.union([Quantity, z.null()]).optional(),
  })
  .passthrough();
const FoodPatch = z
  .object({
    name: z.string(),
    names: z.array(z.object({}).partial().passthrough()),
    category: z.string(),
    baseUnit: z.string(),
    conversions: z.array(UnitConversion),
    shoppingCategory: z.string(),
    isPersonal: z.boolean(),
    preferredBrand: z.union([z.string(), z.null()]),
    packageSize: z.union([Quantity, z.null()]),
    archived: z.boolean(),
  })
  .partial()
  .passthrough();
const FoodReference = z
  .object({
    foodId: z.string().uuid(),
    quantity: Quantity,
    preparation: z.string().optional(),
    optional: z.boolean().optional().default(false),
    notes: z.string().optional(),
  })
  .passthrough();
const RecipeStep = z
  .object({
    position: z.number().int().gte(1),
    instruction: z.string(),
    durationMinutes: z.number().int().gte(0).optional(),
    temperatureC: z.number().optional(),
    equipment: z.array(z.string()).optional(),
  })
  .passthrough();
const Recipe = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    description: z.string().optional(),
    categories: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
    ingredients: z.array(FoodReference),
    steps: z.array(RecipeStep),
    defaultServings: z.number().gt(0),
    preparationMinutes: z.number().int().gte(0).optional(),
    cookingMinutes: z.number().int().gte(0).optional(),
    source: z.string().optional(),
    notes: z.string().optional(),
    archived: z.boolean().optional(),
  })
  .passthrough();
const RecipePage = z.object({ items: z.array(Recipe), page: PageInfo }).passthrough();
const RecipeInput = z
  .object({
    name: z.string().min(1).max(200),
    description: z.string().optional(),
    categories: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
    ingredients: z.array(FoodReference),
    steps: z.array(RecipeStep),
    defaultServings: z.number().gt(0),
    preparationMinutes: z.number().int().gte(0).optional(),
    cookingMinutes: z.number().int().gte(0).optional(),
    source: z.string().optional(),
    notes: z.string().optional(),
  })
  .passthrough();
const RecipePatch = z
  .object({
    name: z.string(),
    description: z.string(),
    categories: z.array(z.string()),
    tags: z.array(z.string()),
    ingredients: z.array(FoodReference),
    steps: z.array(RecipeStep),
    defaultServings: z.number().gt(0),
    preparationMinutes: z.number().int().gte(0),
    cookingMinutes: z.number().int().gte(0),
    source: z.string(),
    notes: z.string(),
  })
  .partial()
  .passthrough();
const MealType = z.enum(["breakfast", "lunch", "dinner", "supper", "snack", "other"]);
const FoodSetItem = z
  .object({
    foodId: z.string().uuid(),
    quantity: Quantity,
    optional: z.boolean().optional().default(false),
  })
  .passthrough();
const FoodSet = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    mealType: MealType,
    items: z.array(FoodSetItem),
    notes: z.string().optional(),
  })
  .passthrough();
const FoodSetPage = z.object({ items: z.array(FoodSet), page: PageInfo }).passthrough();
const FoodSetInput = z
  .object({
    name: z.string(),
    mealType: MealType,
    items: z.array(FoodSetItem),
    notes: z.string().optional(),
  })
  .passthrough();
const FoodSetPatch = z
  .object({ name: z.string(), mealType: MealType, items: z.array(FoodSetItem), notes: z.string() })
  .partial()
  .passthrough();
const PlannedItem = z.union([
  z.object({ type: z.unknown(), recipeId: z.string().uuid() }).passthrough(),
  z.object({ type: z.unknown(), foodSetId: z.string().uuid() }).passthrough(),
]);
const RotationSlot = z
  .object({
    week: z.number().int().gte(1).lte(4),
    weekday: z.number().int().gte(1).lte(7),
    mealType: MealType,
    item: PlannedItem,
    fixed: z.boolean().optional().default(false),
  })
  .passthrough();
const RotationConstraints = z
  .object({
    avoidRecentDays: z.number().int().gte(0).lte(90),
    categoryTargets: z.array(
      z.object({ category: z.string(), targetCount: z.number().int().gte(0) }).passthrough(),
    ),
    fixedWeekdaySlots: z.array(RotationSlot),
  })
  .partial()
  .passthrough();
const Rotation = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    lengthWeeks: z.number().int().gte(1).lte(4),
    mealTypes: z.array(MealType).optional(),
    slots: z.array(RotationSlot),
    constraints: RotationConstraints.optional(),
    active: z.boolean().optional(),
  })
  .passthrough();
const RotationInput = z
  .object({
    name: z.string(),
    lengthWeeks: z.number().int().gte(1).lte(4),
    mealTypes: z.array(MealType).optional(),
    slots: z.array(RotationSlot).optional(),
    constraints: RotationConstraints.optional(),
    active: z.boolean().optional().default(false),
  })
  .passthrough();
const RotationPatch = z
  .object({
    name: z.string(),
    lengthWeeks: z.number().int().gte(1).lte(4),
    mealTypes: z.array(MealType),
    slots: z.array(RotationSlot),
    constraints: RotationConstraints,
    active: z.boolean(),
  })
  .partial()
  .passthrough();
const generateRotation_Body = z
  .object({
    lengthWeeks: z.number().int().gte(1).lte(4),
    startDate: z.string(),
    constraints: RotationConstraints,
  })
  .partial()
  .passthrough();
const MealOccurrence = z
  .object({
    id: z.string().uuid(),
    date: z.string(),
    mealType: MealType,
    item: PlannedItem,
    rotationId: z.union([z.string(), z.null()]).optional(),
    servings: z.number().gt(0).optional(),
    status: z.enum(["planned", "skipped"]),
    notes: z.string().optional(),
    eatingEventId: z.union([z.string(), z.null()]).optional(),
  })
  .passthrough();
const MealOccurrenceInput = z
  .object({
    date: z.string(),
    mealType: MealType,
    item: PlannedItem,
    rotationId: z.union([z.string(), z.null()]).optional(),
    servings: z.number().gt(0).optional(),
    notes: z.string().optional(),
  })
  .passthrough();
const MealOccurrencePatch = z
  .object({
    date: z.string(),
    mealType: MealType,
    item: PlannedItem,
    servings: z.number().gt(0),
    notes: z.string(),
  })
  .partial()
  .passthrough();
const ConsumedItem = z.union([
  z
    .object({
      type: z.unknown(),
      recipeId: z.string().uuid(),
      servings: z.number().gt(0).optional(),
    })
    .passthrough(),
  z
    .object({
      type: z.unknown(),
      foodSetId: z.string().uuid(),
      servings: z.number().gt(0).optional(),
    })
    .passthrough(),
  z.object({ type: z.unknown(), foodId: z.string().uuid(), quantity: Quantity }).passthrough(),
  z.object({ type: z.unknown(), description: z.string().max(300) }).passthrough(),
]);
const EatingEvent = z
  .object({
    id: z.string().uuid(),
    occurredAt: z.string().datetime({ offset: true }),
    items: z.array(ConsumedItem).min(1),
    source: z.enum(["planned", "unplanned", "partially_planned"]),
    mealOccurrenceId: z.union([z.string(), z.null()]).optional(),
    notes: z.string().optional(),
    voidedAt: z.union([z.string(), z.null()]).optional(),
  })
  .passthrough();
const EatingEventPage = z.object({ items: z.array(EatingEvent), page: PageInfo }).passthrough();
const EatingEventInput = z
  .object({
    occurredAt: z.string().datetime({ offset: true }),
    items: z.array(ConsumedItem).min(1),
    mealOccurrenceId: z.union([z.string(), z.null()]).optional(),
    notes: z.string().optional(),
  })
  .passthrough();
const EatingEventPatch = z
  .object({
    occurredAt: z.string().datetime({ offset: true }),
    items: z.array(ConsumedItem).min(1),
    notes: z.string(),
  })
  .partial()
  .passthrough();
const ShoppingItem = z
  .object({
    id: z.string().uuid(),
    foodId: z.union([z.string(), z.null()]).optional(),
    name: z.string(),
    requiredQuantity: Quantity,
    purchasedQuantity: Quantity.optional(),
    purchased: z.boolean(),
    shoppingCategory: z.string().optional(),
    sources: z.array(z.string()).optional(),
    manual: z.boolean().optional(),
  })
  .passthrough();
const ShoppingList = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    from: z.string(),
    to: z.string(),
    status: z.enum(["open", "completed", "archived"]),
    items: z.array(ShoppingItem),
  })
  .passthrough();
const ShoppingListGenerationInput = z
  .object({
    from: z.string(),
    to: z.string(),
    include: z
      .array(
        z.enum([
          "meal_plan",
          "breakfast",
          "lunch",
          "dinner",
          "supper",
          "snacks",
          "recurring",
          "manual",
        ]),
      )
      .optional(),
    subtractPantry: z.boolean().optional().default(true),
    mergeEquivalentFoods: z.boolean().optional().default(true),
  })
  .passthrough();
const ShoppingItemInput = z
  .object({
    foodId: z.union([z.string(), z.null()]).optional(),
    name: z.string(),
    requiredQuantity: Quantity,
    shoppingCategory: z.string().optional(),
  })
  .passthrough();
const ShoppingItemPatch = z
  .object({
    requiredQuantity: Quantity,
    purchasedQuantity: Quantity,
    purchased: z.boolean(),
    shoppingCategory: z.string(),
  })
  .partial()
  .passthrough();
const PantryItem = z
  .object({
    id: z.string().uuid(),
    foodId: z.string().uuid(),
    quantity: Quantity,
    expiresOn: z.union([z.string(), z.null()]).optional(),
    location: z.string().optional(),
    notes: z.string().optional(),
  })
  .passthrough();
const PantryItemInput = z
  .object({
    foodId: z.string().uuid(),
    quantity: Quantity,
    expiresOn: z.union([z.string(), z.null()]).optional(),
    location: z.string().optional(),
    notes: z.string().optional(),
  })
  .passthrough();
const PantryItemPatch = z
  .object({
    quantity: Quantity,
    expiresOn: z.union([z.string(), z.null()]),
    location: z.string(),
    notes: z.string(),
  })
  .partial()
  .passthrough();
const FrequencyStat = z
  .object({
    subjectId: z.union([z.string(), z.null()]),
    subjectType: z.enum(["food", "recipe", "category"]),
    name: z.string(),
    occurrenceCount: z.number().int().gte(0),
    lastEatenAt: z.union([z.string(), z.null()]).optional(),
    daysSinceLastEaten: z.union([z.number(), z.null()]).optional(),
    targetIntervalDays: z.union([z.number(), z.null()]).optional(),
  })
  .passthrough();
const MealSuggestionInput = z
  .object({
    date: z.string(),
    mealType: MealType,
    servings: z.number().gt(0),
    considerEatingHistory: z.boolean().default(true),
    considerPantry: z.boolean().default(true),
    avoidRecentRepetition: z.boolean().default(true),
    maxDaysSinceLastEaten: z.number().int().gte(0),
    excludeRecipeIds: z.array(z.string().uuid()),
    limit: z.number().int().gte(1).lte(20).default(5),
  })
  .partial()
  .passthrough();
const MealSuggestion = z
  .object({
    item: PlannedItem,
    score: z.number().optional(),
    reasons: z.array(z.string()),
    missingIngredients: z.array(FoodReference).optional(),
  })
  .passthrough();
const renderRecipe_Body = z
  .object({
    template: z.enum(["normal", "engineered"]),
    format: z.enum(["html", "svg", "png"]),
    servings: z.number().gt(0).optional(),
    locale: z.string().optional().default("fi-FI"),
  })
  .passthrough();
const Problem = z
  .object({
    type: z.string().optional(),
    title: z.string(),
    status: z.number().int(),
    detail: z.string().optional(),
    instance: z.string().optional(),
    errors: z.record(z.array(z.string())).optional(),
  })
  .passthrough();

export const schemas = {
  UnitConversion,
  Quantity,
  Food,
  PageInfo,
  FoodPage,
  FoodInput,
  FoodPatch,
  FoodReference,
  RecipeStep,
  Recipe,
  RecipePage,
  RecipeInput,
  RecipePatch,
  MealType,
  FoodSetItem,
  FoodSet,
  FoodSetPage,
  FoodSetInput,
  FoodSetPatch,
  PlannedItem,
  RotationSlot,
  RotationConstraints,
  Rotation,
  RotationInput,
  RotationPatch,
  generateRotation_Body,
  MealOccurrence,
  MealOccurrenceInput,
  MealOccurrencePatch,
  ConsumedItem,
  EatingEvent,
  EatingEventPage,
  EatingEventInput,
  EatingEventPatch,
  ShoppingItem,
  ShoppingList,
  ShoppingListGenerationInput,
  ShoppingItemInput,
  ShoppingItemPatch,
  PantryItem,
  PantryItemInput,
  PantryItemPatch,
  FrequencyStat,
  MealSuggestionInput,
  MealSuggestion,
  renderRecipe_Body,
  Problem,
};

const endpoints = makeApi([
  {
    method: "get",
    path: "/analytics/eating-frequency",
    alias: "getEatingFrequency",
    description: `Calculations use actual, non-voided eating events only.`,
    requestFormat: "json",
    parameters: [
      {
        name: "from",
        type: "Query",
        schema: z.string().optional(),
      },
      {
        name: "to",
        type: "Query",
        schema: z.string().optional(),
      },
      {
        name: "groupBy",
        type: "Query",
        schema: z.enum(["food", "recipe", "category"]).optional().default("category"),
      },
    ],
    response: z.object({ items: z.array(FrequencyStat) }).passthrough(),
  },
  {
    method: "get",
    path: "/analytics/underused",
    alias: "getUnderusedFoods",
    description: `Results are based on recorded eating history, not planned meals.`,
    requestFormat: "json",
    parameters: [
      {
        name: "minimumDaysSinceLastEaten",
        type: "Query",
        schema: z.number().int().gte(1).optional().default(14),
      },
      {
        name: "groupBy",
        type: "Query",
        schema: z.enum(["food", "recipe", "category"]).optional().default("category"),
      },
      {
        name: "limit",
        type: "Query",
        schema: z.number().int().gte(1).lte(100).optional().default(25),
      },
    ],
    response: z.object({ items: z.array(FrequencyStat) }).passthrough(),
  },
  {
    method: "get",
    path: "/eating-events",
    alias: "searchEatingEvents",
    description: `Returns recorded consumption, never inferred consumption from the meal plan.`,
    requestFormat: "json",
    parameters: [
      {
        name: "from",
        type: "Query",
        schema: z.string().optional(),
      },
      {
        name: "to",
        type: "Query",
        schema: z.string().optional(),
      },
      {
        name: "foodId",
        type: "Query",
        schema: z.string().uuid().optional(),
      },
      {
        name: "recipeId",
        type: "Query",
        schema: z.string().uuid().optional(),
      },
      {
        name: "category",
        type: "Query",
        schema: z.string().optional(),
      },
      {
        name: "limit",
        type: "Query",
        schema: z.number().int().gte(1).lte(100).optional().default(25),
      },
      {
        name: "cursor",
        type: "Query",
        schema: z.string().optional(),
      },
    ],
    response: EatingEventPage,
  },
  {
    method: "post",
    path: "/eating-events",
    alias: "recordEatingEvent",
    description: `Records actual consumption, whether planned or unplanned. This operation
must not infer that a meal was eaten merely because it was planned.
Clients should supply an idempotency key when retrying a request.
`,
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: EatingEventInput,
      },
      {
        name: "Idempotency-Key",
        type: "Header",
        schema: z.string().max(128).optional(),
      },
    ],
    response: EatingEvent,
  },
  {
    method: "get",
    path: "/eating-events/:eatingEventId",
    alias: "getEatingEvent",
    requestFormat: "json",
    parameters: [
      {
        name: "eatingEventId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: EatingEvent,
    errors: [
      {
        status: 404,
        description: `Requested resource was not found.`,
        schema: z.void(),
      },
    ],
  },
  {
    method: "patch",
    path: "/eating-events/:eatingEventId",
    alias: "correctEatingEvent",
    description: `Corrects the historical record; it does not modify the meal plan.`,
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: EatingEventPatch,
      },
      {
        name: "eatingEventId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: EatingEvent,
  },
  {
    method: "post",
    path: "/eating-events/:eatingEventId/void",
    alias: "voidEatingEvent",
    description: `Preserves an auditable correction instead of hard-deleting history.`,
    requestFormat: "json",
    parameters: [
      {
        name: "eatingEventId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: z.void(),
  },
  {
    method: "get",
    path: "/food-sets",
    alias: "searchFoodSets",
    requestFormat: "json",
    parameters: [
      {
        name: "q",
        type: "Query",
        schema: z.string().min(1).max(200).optional(),
      },
      {
        name: "mealType",
        type: "Query",
        schema: z.enum(["breakfast", "lunch", "dinner", "supper", "snack", "other"]).optional(),
      },
      {
        name: "limit",
        type: "Query",
        schema: z.number().int().gte(1).lte(100).optional().default(25),
      },
    ],
    response: FoodSetPage,
  },
  {
    method: "post",
    path: "/food-sets",
    alias: "createFoodSet",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: FoodSetInput,
      },
    ],
    response: FoodSet,
  },
  {
    method: "get",
    path: "/food-sets/:foodSetId",
    alias: "getFoodSet",
    requestFormat: "json",
    parameters: [
      {
        name: "foodSetId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: FoodSet,
    errors: [
      {
        status: 404,
        description: `Requested resource was not found.`,
        schema: z.void(),
      },
    ],
  },
  {
    method: "patch",
    path: "/food-sets/:foodSetId",
    alias: "updateFoodSet",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: FoodSetPatch,
      },
      {
        name: "foodSetId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: FoodSet,
  },
  {
    method: "get",
    path: "/foods",
    alias: "searchFoods",
    description: `Search the shared catalogue and, where applicable, the household&#x27;s personal foods.`,
    requestFormat: "json",
    parameters: [
      {
        name: "q",
        type: "Query",
        schema: z.string().min(1).max(200).optional(),
      },
      {
        name: "category",
        type: "Query",
        schema: z.string().optional(),
      },
      {
        name: "personalOnly",
        type: "Query",
        schema: z.boolean().optional().default(false),
      },
      {
        name: "limit",
        type: "Query",
        schema: z.number().int().gte(1).lte(100).optional().default(25),
      },
      {
        name: "cursor",
        type: "Query",
        schema: z.string().optional(),
      },
    ],
    response: FoodPage,
  },
  {
    method: "post",
    path: "/foods",
    alias: "createFood",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: FoodInput,
      },
    ],
    response: Food,
  },
  {
    method: "get",
    path: "/foods/:foodId",
    alias: "getFood",
    requestFormat: "json",
    parameters: [
      {
        name: "foodId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: Food,
    errors: [
      {
        status: 404,
        description: `Requested resource was not found.`,
        schema: z.void(),
      },
    ],
  },
  {
    method: "patch",
    path: "/foods/:foodId",
    alias: "updateFood",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: FoodPatch,
      },
      {
        name: "foodId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: Food,
    errors: [
      {
        status: 404,
        description: `Requested resource was not found.`,
        schema: z.void(),
      },
    ],
  },
  {
    method: "get",
    path: "/meal-plan",
    alias: "getMealPlan",
    requestFormat: "json",
    parameters: [
      {
        name: "from",
        type: "Query",
        schema: z.string(),
      },
      {
        name: "to",
        type: "Query",
        schema: z.string(),
      },
      {
        name: "mealType",
        type: "Query",
        schema: z.enum(["breakfast", "lunch", "dinner", "supper", "snack", "other"]).optional(),
      },
    ],
    response: z.object({ items: z.array(MealOccurrence) }).passthrough(),
  },
  {
    method: "post",
    path: "/meal-plan",
    alias: "assignMeal",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: MealOccurrenceInput,
      },
    ],
    response: MealOccurrence,
  },
  {
    method: "patch",
    path: "/meal-plan/:mealOccurrenceId",
    alias: "updatePlannedMeal",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: MealOccurrencePatch,
      },
      {
        name: "mealOccurrenceId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: MealOccurrence,
    errors: [
      {
        status: 404,
        description: `Requested resource was not found.`,
        schema: z.void(),
      },
    ],
  },
  {
    method: "delete",
    path: "/meal-plan/:mealOccurrenceId",
    alias: "removePlannedMeal",
    requestFormat: "json",
    parameters: [
      {
        name: "mealOccurrenceId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: z.void(),
    errors: [
      {
        status: 404,
        description: `Requested resource was not found.`,
        schema: z.void(),
      },
    ],
  },
  {
    method: "post",
    path: "/meal-plan/:mealOccurrenceId/skip",
    alias: "skipPlannedMeal",
    description: `Skipping a plan does not create an eating event.`,
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: z
          .object({ reason: z.string().max(500) })
          .partial()
          .passthrough()
          .optional(),
      },
      {
        name: "mealOccurrenceId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: MealOccurrence,
  },
  {
    method: "get",
    path: "/pantry",
    alias: "getPantry",
    requestFormat: "json",
    parameters: [
      {
        name: "foodId",
        type: "Query",
        schema: z.string().uuid().optional(),
      },
    ],
    response: z.object({ items: z.array(PantryItem) }).passthrough(),
  },
  {
    method: "post",
    path: "/pantry",
    alias: "addPantryItem",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: PantryItemInput,
      },
    ],
    response: PantryItem,
  },
  {
    method: "patch",
    path: "/pantry/:pantryItemId",
    alias: "updatePantryItem",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: PantryItemPatch,
      },
      {
        name: "pantryItemId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: PantryItem,
  },
  {
    method: "delete",
    path: "/pantry/:pantryItemId",
    alias: "removePantryItem",
    requestFormat: "json",
    parameters: [
      {
        name: "pantryItemId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: z.void(),
  },
  {
    method: "get",
    path: "/recipes",
    alias: "searchRecipes",
    requestFormat: "json",
    parameters: [
      {
        name: "q",
        type: "Query",
        schema: z.string().min(1).max(200).optional(),
      },
      {
        name: "category",
        type: "Query",
        schema: z.string().optional(),
      },
      {
        name: "ingredientFoodId",
        type: "Query",
        schema: z.string().uuid().optional(),
      },
      {
        name: "includeArchived",
        type: "Query",
        schema: z.boolean().optional().default(false),
      },
      {
        name: "limit",
        type: "Query",
        schema: z.number().int().gte(1).lte(100).optional().default(25),
      },
      {
        name: "cursor",
        type: "Query",
        schema: z.string().optional(),
      },
    ],
    response: RecipePage,
  },
  {
    method: "post",
    path: "/recipes",
    alias: "createRecipe",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: RecipeInput,
      },
    ],
    response: Recipe,
  },
  {
    method: "get",
    path: "/recipes/:recipeId",
    alias: "getRecipe",
    requestFormat: "json",
    parameters: [
      {
        name: "recipeId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: Recipe,
    errors: [
      {
        status: 404,
        description: `Requested resource was not found.`,
        schema: z.void(),
      },
    ],
  },
  {
    method: "patch",
    path: "/recipes/:recipeId",
    alias: "updateRecipe",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: RecipePatch,
      },
      {
        name: "recipeId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: Recipe,
    errors: [
      {
        status: 404,
        description: `Requested resource was not found.`,
        schema: z.void(),
      },
    ],
  },
  {
    method: "post",
    path: "/recipes/:recipeId/archive",
    alias: "archiveRecipe",
    requestFormat: "json",
    parameters: [
      {
        name: "recipeId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: z.void(),
    errors: [
      {
        status: 404,
        description: `Requested resource was not found.`,
        schema: z.void(),
      },
    ],
  },
  {
    method: "post",
    path: "/renders/recipes/:recipeId",
    alias: "renderRecipe",
    description: `Produces a conventional recipe or the configurable engineered recipe
sheet. SVG is the canonical vector output; PNG is a raster export.
Rendering must use structured recipe data and must not invent or alter
ingredient quantities or instructions.
`,
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: renderRecipe_Body,
      },
      {
        name: "recipeId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: z.void(),
    errors: [
      {
        status: 404,
        description: `Requested resource was not found.`,
        schema: z.void(),
      },
    ],
  },
  {
    method: "get",
    path: "/rotations",
    alias: "listRotations",
    requestFormat: "json",
    response: z.object({ items: z.array(Rotation) }).passthrough(),
  },
  {
    method: "post",
    path: "/rotations",
    alias: "createRotation",
    description: `A rotation is a reusable template, not a record of what was actually eaten.`,
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: RotationInput,
      },
    ],
    response: Rotation,
  },
  {
    method: "get",
    path: "/rotations/:rotationId",
    alias: "getRotation",
    requestFormat: "json",
    parameters: [
      {
        name: "rotationId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: Rotation,
    errors: [
      {
        status: 404,
        description: `Requested resource was not found.`,
        schema: z.void(),
      },
    ],
  },
  {
    method: "patch",
    path: "/rotations/:rotationId",
    alias: "updateRotation",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: RotationPatch,
      },
      {
        name: "rotationId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: Rotation,
  },
  {
    method: "post",
    path: "/rotations/:rotationId/generate",
    alias: "generateRotation",
    description: `Generates a proposed rotation; it does not create eating-history records.`,
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: generateRotation_Body,
      },
      {
        name: "rotationId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: Rotation,
  },
  {
    method: "get",
    path: "/shopping-lists",
    alias: "listShoppingLists",
    requestFormat: "json",
    parameters: [
      {
        name: "status",
        type: "Query",
        schema: z.enum(["open", "completed", "archived"]).optional(),
      },
    ],
    response: z.object({ items: z.array(ShoppingList) }).passthrough(),
  },
  {
    method: "post",
    path: "/shopping-lists",
    alias: "generateShoppingList",
    description: `Combines planned recipes, food sets and recurring household needs.`,
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: ShoppingListGenerationInput,
      },
    ],
    response: ShoppingList,
  },
  {
    method: "get",
    path: "/shopping-lists/:shoppingListId",
    alias: "getShoppingList",
    requestFormat: "json",
    parameters: [
      {
        name: "shoppingListId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: ShoppingList,
    errors: [
      {
        status: 404,
        description: `Requested resource was not found.`,
        schema: z.void(),
      },
    ],
  },
  {
    method: "post",
    path: "/shopping-lists/:shoppingListId/items",
    alias: "addShoppingItem",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: ShoppingItemInput,
      },
      {
        name: "shoppingListId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: ShoppingItem,
  },
  {
    method: "patch",
    path: "/shopping-lists/:shoppingListId/items/:itemId",
    alias: "updateShoppingItem",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: ShoppingItemPatch,
      },
      {
        name: "shoppingListId",
        type: "Path",
        schema: z.string().uuid(),
      },
      {
        name: "itemId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: ShoppingItem,
  },
  {
    method: "delete",
    path: "/shopping-lists/:shoppingListId/items/:itemId",
    alias: "removeShoppingItem",
    requestFormat: "json",
    parameters: [
      {
        name: "shoppingListId",
        type: "Path",
        schema: z.string().uuid(),
      },
      {
        name: "itemId",
        type: "Path",
        schema: z.string().uuid(),
      },
    ],
    response: z.void(),
  },
  {
    method: "post",
    path: "/suggestions/meals",
    alias: "suggestMeals",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: MealSuggestionInput,
      },
    ],
    response: z.object({ items: z.array(MealSuggestion) }).passthrough(),
  },
]);

export const api = new Zodios(endpoints);

export function createApiClient(baseUrl: string, options?: ZodiosOptions) {
  return new Zodios(baseUrl, endpoints, options);
}
