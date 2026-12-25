import { randomUUID, createHash } from "node:crypto";
import { Pool } from "pg";
import {
  DomainValidationError,
  validateEatingEvent,
  validateMealOccurrence,
  type EatingEvent,
  type Food,
  type MealOccurrence,
  type Recipe,
} from "@foodistador/domain";

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
  limit: number;
}

export interface Repository {
  health(): Promise<boolean>;
  close(): Promise<void>;
  createFood(input: Omit<Food, "id" | "archived">): Promise<Food>;
  searchFoods(
    query?: string,
    category?: string,
    personalOnly?: boolean,
    limit?: number,
    cursor?: string,
  ): Promise<Page<Food>>;
  getFood(id: string): Promise<Food | null>;
  updateFood(id: string, patch: Partial<Omit<Food, "id">>): Promise<Food | null>;
  createRecipe(input: Omit<Recipe, "id" | "archived">): Promise<Recipe>;
  searchRecipes(
    query?: string,
    category?: string,
    ingredientFoodId?: string,
    includeArchived?: boolean,
    limit?: number,
    cursor?: string,
  ): Promise<Page<Recipe>>;
  getRecipe(id: string): Promise<Recipe | null>;
  updateRecipe(id: string, patch: Partial<Omit<Recipe, "id">>): Promise<Recipe | null>;
  archiveRecipe(id: string): Promise<boolean>;
  createMealOccurrence(
    input: Omit<MealOccurrence, "id" | "status" | "eatingEventId">,
  ): Promise<MealOccurrence>;
  getMealPlan(from: string, to: string, mealType?: string): Promise<MealOccurrence[]>;
  updateMealOccurrence(
    id: string,
    patch: Partial<Pick<MealOccurrence, "date" | "mealType" | "item" | "servings" | "notes">>,
  ): Promise<MealOccurrence | null>;
  removeMealOccurrence(id: string): Promise<boolean>;
  skipMealOccurrence(id: string, reason?: string): Promise<MealOccurrence | null>;
  createEatingEvent(
    input: Omit<EatingEvent, "id" | "source" | "voidedAt">,
    idempotencyKey?: string,
  ): Promise<{ event: EatingEvent; replayed: boolean }>;
  searchEatingEvents(
    from?: string,
    to?: string,
    foodId?: string,
    recipeId?: string,
    limit?: number,
    cursor?: string,
  ): Promise<Page<EatingEvent>>;
  getEatingEvent(id: string): Promise<EatingEvent | null>;
  correctEatingEvent(
    id: string,
    patch: Partial<Pick<EatingEvent, "occurredAt" | "items" | "notes">>,
  ): Promise<EatingEvent | null>;
  voidEatingEvent(id: string): Promise<boolean>;
}

function cursorOffset(cursor?: string): number {
  if (!cursor) return 0;
  const parsed = Number.parseInt(cursor, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export class InMemoryRepository implements Repository {
  private foods = new Map<string, Food>();
  private recipes = new Map<string, Recipe>();
  private occurrences = new Map<string, MealOccurrence>();
  private events = new Map<string, EatingEvent>();
  private idempotency = new Map<string, { hash: string; eventId: string }>();

  async health(): Promise<boolean> {
    return true;
  }

  async close(): Promise<void> {}

  private hash(value: unknown): string {
    return createHash("sha256").update(JSON.stringify(value)).digest("hex");
  }

  async createFood(input: Omit<Food, "id" | "archived">): Promise<Food> {
    const food: Food = { ...input, id: randomUUID(), archived: false };
    this.foods.set(food.id, food);
    return structuredClone(food);
  }

  async searchFoods(
    query?: string,
    category?: string,
    personalOnly?: boolean,
    limit = 25,
    cursor?: string,
  ) {
    const offset = cursorOffset(cursor);
    const needle = query?.trim().toLowerCase();
    const items = [...this.foods.values()]
      .filter(
        (food) =>
          (!category || food.category === category) &&
          (!personalOnly || food.isPersonal) &&
          (!needle ||
            food.name.toLowerCase().includes(needle) ||
            food.names?.some((name) => name.value.toLowerCase().includes(needle))),
      )
      .sort((a, b) => a.name.localeCompare(b.name, "fi"));
    const page = items.slice(offset, offset + limit);
    return {
      items: structuredClone(page),
      limit,
      nextCursor: offset + page.length < items.length ? String(offset + page.length) : null,
    };
  }

  async getFood(id: string): Promise<Food | null> {
    const food = this.foods.get(id);
    return food ? structuredClone(food) : null;
  }

  async updateFood(id: string, patch: Partial<Omit<Food, "id">>) {
    const food = this.foods.get(id);
    if (!food) return null;
    const updated = { ...food, ...patch };
    this.foods.set(id, updated);
    return structuredClone(updated);
  }

  async createRecipe(input: Omit<Recipe, "id" | "archived">): Promise<Recipe> {
    const recipe: Recipe = { ...input, id: randomUUID(), archived: false };
    this.recipes.set(recipe.id, recipe);
    return structuredClone(recipe);
  }

  async searchRecipes(
    query?: string,
    category?: string,
    ingredientFoodId?: string,
    includeArchived = false,
    limit = 25,
    cursor?: string,
  ) {
    const offset = cursorOffset(cursor);
    const needle = query?.trim().toLowerCase();
    const items = [...this.recipes.values()]
      .filter(
        (recipe) =>
          (includeArchived || !recipe.archived) &&
          (!category || recipe.categories?.includes(category)) &&
          (!ingredientFoodId ||
            recipe.ingredients.some((ingredient) => ingredient.foodId === ingredientFoodId)) &&
          (!needle || recipe.name.toLowerCase().includes(needle)),
      )
      .sort((a, b) => a.name.localeCompare(b.name, "fi"));
    const page = items.slice(offset, offset + limit);
    return {
      items: structuredClone(page),
      limit,
      nextCursor: offset + page.length < items.length ? String(offset + page.length) : null,
    };
  }

  async getRecipe(id: string): Promise<Recipe | null> {
    const recipe = this.recipes.get(id);
    return recipe ? structuredClone(recipe) : null;
  }

  async updateRecipe(id: string, patch: Partial<Omit<Recipe, "id">>) {
    const recipe = this.recipes.get(id);
    if (!recipe) return null;
    const updated = { ...recipe, ...patch };
    this.recipes.set(id, updated);
    return structuredClone(updated);
  }

  async archiveRecipe(id: string): Promise<boolean> {
    const recipe = this.recipes.get(id);
    if (!recipe) return false;
    recipe.archived = true;
    return true;
  }

  async createMealOccurrence(
    input: Omit<MealOccurrence, "id" | "status" | "eatingEventId">,
  ): Promise<MealOccurrence> {
    const occurrence: MealOccurrence = {
      ...input,
      id: randomUUID(),
      status: "planned",
      eatingEventId: null,
    };
    validateMealOccurrence(occurrence);
    this.occurrences.set(occurrence.id, occurrence);
    return structuredClone(occurrence);
  }

  async getMealPlan(from: string, to: string, mealType?: string): Promise<MealOccurrence[]> {
    return structuredClone(
      [...this.occurrences.values()]
        .filter(
          (occurrence) =>
            occurrence.date >= from &&
            occurrence.date <= to &&
            (!mealType || occurrence.mealType === mealType),
        )
        .sort((a, b) => `${a.date}:${a.mealType}`.localeCompare(`${b.date}:${b.mealType}`)),
    );
  }

  async updateMealOccurrence(
    id: string,
    patch: Partial<Pick<MealOccurrence, "date" | "mealType" | "item" | "servings" | "notes">>,
  ) {
    const occurrence = this.occurrences.get(id);
    if (!occurrence) return null;
    const updated = { ...occurrence, ...patch };
    validateMealOccurrence(updated);
    this.occurrences.set(id, updated);
    return structuredClone(updated);
  }

  async removeMealOccurrence(id: string): Promise<boolean> {
    return this.occurrences.delete(id);
  }

  async skipMealOccurrence(id: string, reason?: string): Promise<MealOccurrence | null> {
    const occurrence = this.occurrences.get(id);
    if (!occurrence) return null;
    const updated: MealOccurrence = { ...occurrence, status: "skipped" };
    if (reason !== undefined) {
      updated.notes = reason;
    }
    this.occurrences.set(id, updated);
    return structuredClone(updated);
  }

  async createEatingEvent(
    input: Omit<EatingEvent, "id" | "source" | "voidedAt">,
    idempotencyKey?: string,
  ) {
    validateEatingEvent(input);
    if (idempotencyKey) {
      if (!/^[A-Za-z0-9._:-]{1,128}$/.test(idempotencyKey)) {
        throw new DomainValidationError("Idempotency-Key contains unsupported characters");
      }
      const hash = this.hash(input);
      const existing = this.idempotency.get(idempotencyKey);
      if (existing) {
        if (existing.hash !== hash)
          throw new DomainValidationError("Idempotency-Key was reused with a different event");
        const event = this.events.get(existing.eventId);
        if (!event) throw new DomainValidationError("Idempotent eating event is unavailable");
        return { event: structuredClone(event), replayed: true };
      }
      const event: EatingEvent = {
        ...input,
        id: randomUUID(),
        source: input.mealOccurrenceId ? "planned" : "unplanned",
        voidedAt: null,
      };
      this.events.set(event.id, event);
      this.idempotency.set(idempotencyKey, { hash, eventId: event.id });
      if (event.mealOccurrenceId) {
        const occurrence = this.occurrences.get(event.mealOccurrenceId);
        if (occurrence) occurrence.eatingEventId = event.id;
      }
      return { event: structuredClone(event), replayed: false };
    }
    const event: EatingEvent = {
      ...input,
      id: randomUUID(),
      source: input.mealOccurrenceId ? "planned" : "unplanned",
      voidedAt: null,
    };
    this.events.set(event.id, event);
    if (event.mealOccurrenceId) {
      const occurrence = this.occurrences.get(event.mealOccurrenceId);
      if (occurrence) occurrence.eatingEventId = event.id;
    }
    return { event: structuredClone(event), replayed: false };
  }

  async searchEatingEvents(
    from?: string,
    to?: string,
    foodId?: string,
    recipeId?: string,
    limit = 25,
    cursor?: string,
  ) {
    const offset = cursorOffset(cursor);
    const needleFrom = from ?? "0000-01-01";
    const needleTo = to ?? "9999-12-31";
    const items = [...this.events.values()]
      .filter((event) => {
        const date = event.occurredAt.slice(0, 10);
        return (
          date >= needleFrom &&
          date <= needleTo &&
          (!foodId || event.items.some((item) => item.type === "food" && item.foodId === foodId)) &&
          (!recipeId ||
            event.items.some((item) => item.type === "recipe" && item.recipeId === recipeId))
        );
      })
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
    const page = items.slice(offset, offset + limit);
    return {
      items: structuredClone(page),
      limit,
      nextCursor: offset + page.length < items.length ? String(offset + page.length) : null,
    };
  }

  async getEatingEvent(id: string): Promise<EatingEvent | null> {
    const event = this.events.get(id);
    return event ? structuredClone(event) : null;
  }

  async correctEatingEvent(
    id: string,
    patch: Partial<Pick<EatingEvent, "occurredAt" | "items" | "notes">>,
  ) {
    const event = this.events.get(id);
    if (!event) return null;
    const updated = { ...event, ...patch };
    validateEatingEvent(updated);
    this.events.set(id, updated);
    return structuredClone(updated);
  }

  async voidEatingEvent(id: string): Promise<boolean> {
    const event = this.events.get(id);
    if (!event) return false;
    event.voidedAt = new Date().toISOString();
    return true;
  }
}

export class PostgresRepository implements Repository {
  readonly pool: Pool;

  constructor(databaseUrl: string) {
    this.pool = new Pool({ connectionString: databaseUrl });
  }

  async health(): Promise<boolean> {
    try {
      await this.pool.query("SELECT 1");
      return true;
    } catch {
      return false;
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }

  async createFood(input: Omit<Food, "id" | "archived">): Promise<Food> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await client.query(
        `INSERT INTO foods (name, category, base_unit, shopping_category, is_personal, preferred_brand, package_amount, package_unit)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [
          input.name,
          input.category,
          input.baseUnit,
          input.shoppingCategory ?? null,
          input.isPersonal ?? false,
          input.preferredBrand ?? null,
          input.packageSize?.amount ?? null,
          input.packageSize?.unit ?? null,
        ],
      );
      const row = result.rows[0];
      for (const name of input.names ?? []) {
        await client.query(
          "INSERT INTO food_names (food_id, value, language, kind) VALUES ($1,$2,$3,$4)",
          [row.id, name.value, name.language, name.kind ?? "preferred"],
        );
      }
      for (const conversion of input.conversions ?? []) {
        await client.query(
          "INSERT INTO unit_conversions (food_id, unit, factor) VALUES ($1,$2,$3)",
          [row.id, conversion.unit, conversion.factor],
        );
      }
      await client.query("COMMIT");
      return (await this.getFood(row.id)) as Food;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async searchFoods(
    query?: string,
    category?: string,
    personalOnly?: boolean,
    limit = 25,
    cursor?: string,
  ) {
    const offset = cursorOffset(cursor);
    const params: unknown[] = [];
    const conditions: string[] = ["archived = false"];
    if (query) {
      params.push(`%${query}%`);
      conditions.push(`name ILIKE $${params.length}`);
    }
    if (category) {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }
    if (personalOnly) conditions.push("is_personal = true");
    params.push(limit + 1, offset);
    const result = await this.pool.query(
      `SELECT * FROM foods WHERE ${conditions.join(" AND ")}
       ORDER BY name ASC LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );
    const hasMore = result.rows.length > limit;
    const rows = result.rows.slice(0, limit);
    const items = await Promise.all(rows.map((row) => this.getFood(row.id)));
    return {
      items: items.filter((item): item is Food => item !== null),
      limit,
      nextCursor: hasMore ? String(offset + limit) : null,
    };
  }

  async getFood(id: string): Promise<Food | null> {
    const foodResult = await this.pool.query("SELECT * FROM foods WHERE id = $1", [id]);
    if (!foodResult.rows[0]) return null;
    const row = foodResult.rows[0];
    const names = await this.pool.query(
      "SELECT value, language, kind FROM food_names WHERE food_id = $1",
      [id],
    );
    const conversions = await this.pool.query(
      "SELECT unit, factor FROM unit_conversions WHERE food_id = $1",
      [id],
    );
    return {
      id: row.id,
      name: row.name,
      names: names.rows,
      category: row.category,
      baseUnit: row.base_unit,
      conversions: conversions.rows.map((conversion) => ({
        unit: conversion.unit,
        factor: Number(conversion.factor),
      })),
      ...(row.shopping_category !== null ? { shoppingCategory: row.shopping_category } : {}),
      isPersonal: row.is_personal,
      preferredBrand: row.preferred_brand,
      packageSize: row.package_amount
        ? { amount: Number(row.package_amount), unit: row.package_unit }
        : null,
      archived: row.archived,
    };
  }

  async updateFood(id: string, patch: Partial<Omit<Food, "id">>) {
    const fields: string[] = [];
    const values: unknown[] = [];
    const mapping: Array<[keyof typeof patch, string]> = [
      ["name", "name"],
      ["category", "category"],
      ["baseUnit", "base_unit"],
      ["shoppingCategory", "shopping_category"],
      ["isPersonal", "is_personal"],
      ["preferredBrand", "preferred_brand"],
      ["archived", "archived"],
    ];
    for (const [key, column] of mapping) {
      if (patch[key] !== undefined) {
        values.push(patch[key]);
        fields.push(`${column} = $${values.length}`);
      }
    }
    if (fields.length) {
      values.push(id);
      await this.pool.query(
        `UPDATE foods SET ${fields.join(", ")}, updated_at = now() WHERE id = $${values.length}`,
        values,
      );
    }
    if (patch.names) {
      await this.pool.query("DELETE FROM food_names WHERE food_id = $1", [id]);
      for (const name of patch.names) {
        await this.pool.query(
          "INSERT INTO food_names (food_id,value,language,kind) VALUES ($1,$2,$3,$4)",
          [id, name.value, name.language, name.kind ?? "preferred"],
        );
      }
    }
    if (patch.conversions) {
      await this.pool.query("DELETE FROM unit_conversions WHERE food_id = $1", [id]);
      for (const conversion of patch.conversions) {
        await this.pool.query(
          "INSERT INTO unit_conversions (food_id,unit,factor) VALUES ($1,$2,$3)",
          [id, conversion.unit, conversion.factor],
        );
      }
    }
    return await this.getFood(id);
  }

  async createRecipe(input: Omit<Recipe, "id" | "archived">): Promise<Recipe> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await client.query(
        `INSERT INTO recipes (name,description,categories,tags,default_servings,preparation_minutes,cooking_minutes,source,notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
        [
          input.name,
          input.description ?? null,
          input.categories ?? [],
          input.tags ?? [],
          input.defaultServings,
          input.preparationMinutes ?? null,
          input.cookingMinutes ?? null,
          input.source ?? null,
          input.notes ?? null,
        ],
      );
      const id = result.rows[0].id;
      for (const [position, ingredient] of input.ingredients.entries()) {
        await client.query(
          `INSERT INTO recipe_ingredients (recipe_id,position,food_id,amount,unit,preparation,optional,notes)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [
            id,
            position + 1,
            ingredient.foodId,
            ingredient.quantity.amount,
            ingredient.quantity.unit,
            ingredient.preparation ?? null,
            ingredient.optional ?? false,
            ingredient.notes ?? null,
          ],
        );
      }
      for (const step of input.steps) {
        await client.query(
          `INSERT INTO recipe_steps (recipe_id,position,instruction,duration_minutes,temperature_c,equipment)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [
            id,
            step.position,
            step.instruction,
            step.durationMinutes ?? null,
            step.temperatureC ?? null,
            step.equipment ?? [],
          ],
        );
      }
      await client.query("COMMIT");
      return (await this.getRecipe(id)) as Recipe;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async searchRecipes(
    query?: string,
    category?: string,
    ingredientFoodId?: string,
    includeArchived = false,
    limit = 25,
    cursor?: string,
  ) {
    const offset = cursorOffset(cursor);
    const params: unknown[] = [];
    const conditions: string[] = includeArchived ? ["true"] : ["archived = false"];
    if (query) {
      params.push(`%${query}%`);
      conditions.push(`name ILIKE $${params.length}`);
    }
    if (category) {
      params.push(category);
      conditions.push(`$${params.length} = ANY(categories)`);
    }
    params.push(limit + 1, offset);
    let ingredientJoin = "";
    if (ingredientFoodId) {
      params.unshift(ingredientFoodId);
      ingredientJoin = `JOIN recipe_ingredients ri ON ri.recipe_id = recipes.id`;
      conditions.push(`ri.food_id = $1`);
    }
    const limitIndex = params.length - 1;
    const offsetIndex = params.length;
    const result = await this.pool.query(
      `SELECT DISTINCT recipes.* FROM recipes ${ingredientJoin} WHERE ${conditions.join(" AND ")}
       ORDER BY name ASC LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
      params,
    );
    const hasMore = result.rows.length > limit;
    const rows = result.rows.slice(0, limit);
    const items = await Promise.all(rows.map((row) => this.getRecipe(row.id)));
    return {
      items: items.filter((item): item is Recipe => item !== null),
      limit,
      nextCursor: hasMore ? String(offset + limit) : null,
    };
  }

  async getRecipe(id: string): Promise<Recipe | null> {
    const result = await this.pool.query("SELECT * FROM recipes WHERE id = $1", [id]);
    if (!result.rows[0]) return null;
    const row = result.rows[0];
    const ingredients = await this.pool.query(
      "SELECT food_id, amount, unit, preparation, optional, notes FROM recipe_ingredients WHERE recipe_id = $1 ORDER BY position",
      [id],
    );
    const steps = await this.pool.query(
      "SELECT position,instruction,duration_minutes,temperature_c,equipment FROM recipe_steps WHERE recipe_id = $1 ORDER BY position",
      [id],
    );
    return {
      id: row.id,
      name: row.name,
      ...(row.description !== null ? { description: row.description } : {}),
      categories: row.categories,
      tags: row.tags,
      ingredients: ingredients.rows.map((ingredient) => ({
        foodId: ingredient.food_id,
        quantity: { amount: Number(ingredient.amount), unit: ingredient.unit },
        ...(ingredient.preparation !== null ? { preparation: ingredient.preparation } : {}),
        optional: ingredient.optional,
        ...(ingredient.notes !== null ? { notes: ingredient.notes } : {}),
      })),
      steps: steps.rows.map((step) => ({
        position: step.position,
        instruction: step.instruction,
        ...(step.duration_minutes !== null ? { durationMinutes: step.duration_minutes } : {}),
        ...(step.temperature_c !== null ? { temperatureC: Number(step.temperature_c) } : {}),
        equipment: step.equipment,
      })),
      defaultServings: Number(row.default_servings),
      ...(row.preparation_minutes !== null ? { preparationMinutes: row.preparation_minutes } : {}),
      ...(row.cooking_minutes !== null ? { cookingMinutes: row.cooking_minutes } : {}),
      ...(row.source !== null ? { source: row.source } : {}),
      ...(row.notes !== null ? { notes: row.notes } : {}),
      archived: row.archived,
    };
  }

  async updateRecipe(id: string, patch: Partial<Omit<Recipe, "id">>) {
    const fields: string[] = [];
    const values: unknown[] = [];
    const mapping: Array<[keyof typeof patch, string]> = [
      ["name", "name"],
      ["description", "description"],
      ["categories", "categories"],
      ["tags", "tags"],
      ["defaultServings", "default_servings"],
      ["preparationMinutes", "preparation_minutes"],
      ["cookingMinutes", "cooking_minutes"],
      ["source", "source"],
      ["notes", "notes"],
      ["archived", "archived"],
    ];
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      for (const [key, column] of mapping) {
        if (patch[key] !== undefined) {
          values.push(patch[key]);
          fields.push(`${column} = $${values.length}`);
        }
      }
      if (fields.length) {
        values.push(id);
        await client.query(
          `UPDATE recipes SET ${fields.join(", ")}, updated_at = now() WHERE id = $${values.length}`,
          values,
        );
      }
      if (patch.ingredients) {
        await client.query("DELETE FROM recipe_ingredients WHERE recipe_id = $1", [id]);
        for (const [position, ingredient] of patch.ingredients.entries()) {
          await client.query(
            "INSERT INTO recipe_ingredients (recipe_id,position,food_id,amount,unit,preparation,optional,notes) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
            [
              id,
              position + 1,
              ingredient.foodId,
              ingredient.quantity.amount,
              ingredient.quantity.unit,
              ingredient.preparation ?? null,
              ingredient.optional ?? false,
              ingredient.notes ?? null,
            ],
          );
        }
      }
      if (patch.steps) {
        await client.query("DELETE FROM recipe_steps WHERE recipe_id = $1", [id]);
        for (const step of patch.steps) {
          await client.query(
            "INSERT INTO recipe_steps (recipe_id,position,instruction,duration_minutes,temperature_c,equipment) VALUES ($1,$2,$3,$4,$5,$6)",
            [
              id,
              step.position,
              step.instruction,
              step.durationMinutes ?? null,
              step.temperatureC ?? null,
              step.equipment ?? [],
            ],
          );
        }
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
    return await this.getRecipe(id);
  }

  async archiveRecipe(id: string): Promise<boolean> {
    const result = await this.pool.query(
      "UPDATE recipes SET archived = true, updated_at = now() WHERE id = $1",
      [id],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async createMealOccurrence(
    input: Omit<MealOccurrence, "id" | "status" | "eatingEventId">,
  ): Promise<MealOccurrence> {
    const occurrence: MealOccurrence = {
      ...input,
      id: randomUUID(),
      status: "planned",
      eatingEventId: null,
    };
    validateMealOccurrence(occurrence);
    await this.pool.query(
      `INSERT INTO meal_occurrences (id,date,meal_type,item_type,item_id,rotation_id,servings,status,notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        occurrence.id,
        occurrence.date,
        occurrence.mealType,
        occurrence.item.type === "recipe" ? "recipe" : "food_set",
        occurrence.item.type === "recipe" ? occurrence.item.recipeId : occurrence.item.foodSetId,
        occurrence.rotationId ?? null,
        occurrence.servings ?? null,
        "planned",
        occurrence.notes ?? null,
      ],
    );
    return occurrence;
  }

  async getMealPlan(from: string, to: string, mealType?: string): Promise<MealOccurrence[]> {
    const params: unknown[] = [from, to];
    let mealFilter = "";
    if (mealType) {
      params.push(mealType);
      mealFilter = ` AND meal_type = $3`;
    }
    const result = await this.pool.query(
      `SELECT * FROM meal_occurrences WHERE date >= $1 AND date <= $2${mealFilter} ORDER BY date, meal_type`,
      params,
    );
    return result.rows.map((row) => ({
      id: row.id,
      date: row.date.toISOString().slice(0, 10),
      mealType: row.meal_type,
      item:
        row.item_type === "recipe"
          ? { type: "recipe", recipeId: row.item_id }
          : { type: "food_set", foodSetId: row.item_id },
      rotationId: row.rotation_id,
      ...(row.servings !== null ? { servings: Number(row.servings) } : {}),
      status: row.status,
      ...(row.notes !== null ? { notes: row.notes } : {}),
      eatingEventId: row.eating_event_id,
    }));
  }

  async updateMealOccurrence(
    id: string,
    patch: Partial<Pick<MealOccurrence, "date" | "mealType" | "item" | "servings" | "notes">>,
  ) {
    const currentRows = await this.pool.query("SELECT * FROM meal_occurrences WHERE id = $1", [id]);
    if (!currentRows.rows[0]) return null;
    const current = await this.getMealPlan("0000-01-01", "9999-12-31");
    const occurrence = current.find((item) => item.id === id);
    if (!occurrence) return null;
    const updated = { ...occurrence, ...patch };
    validateMealOccurrence(updated);
    await this.pool.query(
      `UPDATE meal_occurrences SET date=$1, meal_type=$2, item_type=$3, item_id=$4, servings=$5, notes=$6, updated_at=now() WHERE id=$7`,
      [
        updated.date,
        updated.mealType,
        updated.item.type === "recipe" ? "recipe" : "food_set",
        updated.item.type === "recipe" ? updated.item.recipeId : updated.item.foodSetId,
        updated.servings ?? null,
        updated.notes ?? null,
        id,
      ],
    );
    return updated;
  }

  async removeMealOccurrence(id: string): Promise<boolean> {
    const result = await this.pool.query("DELETE FROM meal_occurrences WHERE id = $1", [id]);
    return (result.rowCount ?? 0) > 0;
  }

  async skipMealOccurrence(id: string, reason?: string): Promise<MealOccurrence | null> {
    const result = await this.pool.query(
      "UPDATE meal_occurrences SET status='skipped', notes=COALESCE($1,notes), updated_at=now() WHERE id=$2 RETURNING *",
      [reason ?? null, id],
    );
    if (!result.rows[0]) return null;
    const row = result.rows[0];
    return {
      id: row.id,
      date: row.date.toISOString().slice(0, 10),
      mealType: row.meal_type,
      item:
        row.item_type === "recipe"
          ? { type: "recipe", recipeId: row.item_id }
          : { type: "food_set", foodSetId: row.item_id },
      status: "skipped",
      ...(row.notes !== null ? { notes: row.notes } : {}),
      eatingEventId: row.eating_event_id,
    };
  }

  async createEatingEvent(
    input: Omit<EatingEvent, "id" | "source" | "voidedAt">,
    idempotencyKey?: string,
  ) {
    validateEatingEvent(input);
    if (idempotencyKey && !/^[A-Za-z0-9._:-]{1,128}$/.test(idempotencyKey)) {
      throw new DomainValidationError("Idempotency-Key contains unsupported characters");
    }
    const hash = createHash("sha256").update(JSON.stringify(input)).digest("hex");
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      if (idempotencyKey) {
        const existing = await client.query(
          "SELECT eating_event_id, request_hash FROM eating_event_idempotency WHERE key=$1",
          [idempotencyKey],
        );
        if (existing.rows[0]) {
          if (existing.rows[0].request_hash !== hash)
            throw new DomainValidationError("Idempotency-Key was reused with a different event");
          await client.query("COMMIT");
          const event = await this.getEatingEvent(existing.rows[0].eating_event_id);
          if (!event) throw new DomainValidationError("Idempotent eating event is unavailable");
          return { event, replayed: true };
        }
      }
      const eventId = randomUUID();
      await client.query(
        `INSERT INTO eating_events (id,occurred_at,source,meal_occurrence_id,notes)
         VALUES ($1,$2,$3,$4,$5)`,
        [
          eventId,
          input.occurredAt,
          input.mealOccurrenceId ? "planned" : "unplanned",
          input.mealOccurrenceId ?? null,
          input.notes ?? null,
        ],
      );
      for (const [position, item] of input.items.entries()) {
        await client.query(
          `INSERT INTO consumed_items (eating_event_id,position,item_type,recipe_id,food_set_id,food_id,amount,unit,servings,description)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [
            eventId,
            position + 1,
            item.type,
            item.type === "recipe" ? item.recipeId : null,
            item.type === "food_set" ? item.foodSetId : null,
            item.type === "food" ? item.foodId : null,
            item.type === "food" ? item.quantity.amount : null,
            item.type === "food" ? item.quantity.unit : null,
            item.type === "recipe" || item.type === "food_set" ? (item.servings ?? null) : null,
            item.type === "free_text" ? item.description : null,
          ],
        );
      }
      if (input.mealOccurrenceId) {
        await client.query(
          "UPDATE meal_occurrences SET eating_event_id=$1, updated_at=now() WHERE id=$2",
          [eventId, input.mealOccurrenceId],
        );
      }
      if (idempotencyKey) {
        await client.query(
          "INSERT INTO eating_event_idempotency (key,request_hash,eating_event_id) VALUES ($1,$2,$3)",
          [idempotencyKey, hash, eventId],
        );
      }
      await client.query("COMMIT");
      const event = await this.getEatingEvent(eventId);
      if (!event) throw new DomainValidationError("Eating event was not persisted");
      return { event, replayed: false };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async searchEatingEvents(
    from?: string,
    to?: string,
    foodId?: string,
    recipeId?: string,
    limit = 25,
    cursor?: string,
  ) {
    const offset = cursorOffset(cursor);
    const params: unknown[] = [];
    const conditions: string[] = [];
    if (from) {
      params.push(from);
      conditions.push(`occurred_at >= $${params.length}::timestamptz`);
    }
    if (to) {
      params.push(`${to}T23:59:59Z`);
      conditions.push(`occurred_at <= $${params.length}::timestamptz`);
    }
    if (foodId) {
      params.push(foodId);
      conditions.push(
        `EXISTS (SELECT 1 FROM consumed_items ci WHERE ci.eating_event_id=eating_events.id AND ci.food_id=$${params.length})`,
      );
    }
    if (recipeId) {
      params.push(recipeId);
      conditions.push(
        `EXISTS (SELECT 1 FROM consumed_items ci WHERE ci.eating_event_id=eating_events.id AND ci.recipe_id=$${params.length})`,
      );
    }
    params.push(limit + 1, offset);
    const result = await this.pool.query(
      `SELECT id FROM eating_events ${conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""}
       ORDER BY occurred_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );
    const hasMore = result.rows.length > limit;
    const items = await Promise.all(
      result.rows.slice(0, limit).map((row) => this.getEatingEvent(row.id)),
    );
    return {
      items: items.filter((item): item is EatingEvent => item !== null),
      limit,
      nextCursor: hasMore ? String(offset + limit) : null,
    };
  }

  async getEatingEvent(id: string): Promise<EatingEvent | null> {
    const result = await this.pool.query("SELECT * FROM eating_events WHERE id=$1", [id]);
    if (!result.rows[0]) return null;
    const row = result.rows[0];
    const items = await this.pool.query(
      "SELECT item_type,recipe_id,food_set_id,food_id,amount,unit,servings,description FROM consumed_items WHERE eating_event_id=$1 ORDER BY position",
      [id],
    );
    return {
      id: row.id,
      occurredAt: row.occurred_at.toISOString(),
      items: items.rows.map((item) => {
        if (item.item_type === "recipe")
          return {
            type: "recipe",
            recipeId: item.recipe_id,
            ...(item.servings !== null ? { servings: Number(item.servings) } : {}),
          };
        if (item.item_type === "food_set")
          return {
            type: "food_set",
            foodSetId: item.food_set_id,
            ...(item.servings !== null ? { servings: Number(item.servings) } : {}),
          };
        if (item.item_type === "food")
          return {
            type: "food",
            foodId: item.food_id,
            quantity: { amount: Number(item.amount), unit: item.unit },
          };
        return { type: "free_text", description: item.description };
      }),
      source: row.source,
      mealOccurrenceId: row.meal_occurrence_id,
      ...(row.notes !== null ? { notes: row.notes } : {}),
      voidedAt: row.voided_at?.toISOString() ?? null,
    };
  }

  async correctEatingEvent(
    id: string,
    patch: Partial<Pick<EatingEvent, "occurredAt" | "items" | "notes">>,
  ) {
    const current = await this.getEatingEvent(id);
    if (!current) return null;
    const updated = { ...current, ...patch };
    validateEatingEvent(updated);
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        "UPDATE eating_events SET occurred_at=$1, notes=$2, corrected_at=now() WHERE id=$3",
        [updated.occurredAt, updated.notes ?? null, id],
      );
      await client.query("DELETE FROM consumed_items WHERE eating_event_id=$1", [id]);
      for (const [position, item] of updated.items.entries()) {
        await client.query(
          `INSERT INTO consumed_items (eating_event_id,position,item_type,recipe_id,food_set_id,food_id,amount,unit,servings,description)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [
            id,
            position + 1,
            item.type,
            item.type === "recipe" ? item.recipeId : null,
            item.type === "food_set" ? item.foodSetId : null,
            item.type === "food" ? item.foodId : null,
            item.type === "food" ? item.quantity.amount : null,
            item.type === "food" ? item.quantity.unit : null,
            item.type === "recipe" || item.type === "food_set" ? (item.servings ?? null) : null,
            item.type === "free_text" ? item.description : null,
          ],
        );
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
    return await this.getEatingEvent(id);
  }

  async voidEatingEvent(id: string): Promise<boolean> {
    const result = await this.pool.query(
      "UPDATE eating_events SET voided_at=COALESCE(voided_at,now()) WHERE id=$1",
      [id],
    );
    return (result.rowCount ?? 0) > 0;
  }
}
