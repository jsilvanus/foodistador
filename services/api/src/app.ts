import Fastify, { type FastifyInstance, type FastifyError, type FastifyRequest } from "fastify";
import { z } from "zod";
import { schemas } from "@foodistador/api-types";
import { DomainValidationError, historyRecencyFrequency } from "@foodistador/domain";
import type { Repository } from "./repository.js";

export interface AppOptions {
  repository: Repository;
  logLevel?: "fatal" | "error" | "warn" | "info" | "debug" | "trace" | "silent";
}

function problem(
  request: FastifyRequest,
  status: number,
  title: string,
  detail: string,
  errors?: Record<string, string[]>,
) {
  return {
    type: "about:blank",
    title,
    status,
    detail,
    instance: request.url,
    ...(errors ? { errors } : {}),
  };
}

function parseWithZod<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join(".") || "request";
      (errors[key] ??= []).push(issue.message);
    }
    throw Object.assign(new Error("Request validation failed"), {
      statusCode: 422,
      validationErrors: errors,
    });
  }
  return result.data;
}

export async function createApp(options: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: options.logLevel ?? "info",
      redact: {
        paths: [
          "req.headers.authorization",
          "req.headers.cookie",
          "req.headers.idempotency-key",
          "req.body.password",
          "req.body.token",
        ],
        censor: "[REDACTED]",
      },
    },
  });

  app.setErrorHandler(
    (error: FastifyError & { validationErrors?: Record<string, string[]> }, request, reply) => {
      if (error.validationErrors) {
        return reply
          .status(422)
          .type("application/problem+json")
          .send(
            problem(
              request,
              422,
              "Unprocessable Content",
              "The request payload is invalid",
              error.validationErrors,
            ),
          );
      }
      if (error instanceof DomainValidationError) {
        const conflict =
          error.message.includes("Idempotency-Key") || error.message.includes("incompatible");
        const status = conflict ? 409 : 422;
        return reply
          .status(status)
          .type("application/problem+json")
          .send(
            problem(
              request,
              status,
              status === 409 ? "Conflict" : "Unprocessable Content",
              error.message,
            ),
          );
      }
      if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
        return reply
          .status(error.statusCode)
          .type("application/problem+json")
          .send(problem(request, error.statusCode, "Request failed", error.message));
      }
      request.log.error({ err: error }, "Unhandled API error");
      return reply
        .status(500)
        .type("application/problem+json")
        .send(problem(request, 500, "Internal Server Error", "An unexpected error occurred"));
    },
  );

  app.get("/health", async () => ({ status: "ok" }));
  app.get("/ready", async (_request, reply) => {
    const ready = await options.repository.health();
    if (!ready) {
      return reply
        .status(503)
        .send({ status: "unready", dependencies: { database: "unavailable" } });
    }
    return { status: "ready", dependencies: { database: "available" } };
  });

  app.get("/foods", async (request) => {
    const query = request.query as Record<string, string | undefined>;
    const limit = query.limit ? Math.min(100, Math.max(1, Number(query.limit))) : 25;
    return options.repository.searchFoods(
      query.q,
      query.category,
      query.personalOnly === "true",
      limit,
      query.cursor,
    );
  });

  app.post("/foods", async (request, reply) => {
    const input = parseWithZod(schemas.FoodInput, request.body);
    const food = await options.repository.createFood(
      input as unknown as Parameters<Repository["createFood"]>[0],
    );
    return reply.status(201).send(food);
  });

  app.get("/foods/:foodId", async (request, reply) => {
    const { foodId } = request.params as { foodId: string };
    const food = await options.repository.getFood(foodId);
    if (!food)
      return reply
        .status(404)
        .type("application/problem+json")
        .send(problem(request, 404, "Not Found", "Food was not found"));
    return food;
  });

  app.patch("/foods/:foodId", async (request, reply) => {
    const { foodId } = request.params as { foodId: string };
    const patch = parseWithZod(schemas.FoodPatch, request.body);
    const food = await options.repository.updateFood(
      foodId,
      patch as unknown as Parameters<Repository["updateFood"]>[1],
    );
    if (!food)
      return reply
        .status(404)
        .type("application/problem+json")
        .send(problem(request, 404, "Not Found", "Food was not found"));
    return food;
  });

  app.get("/recipes", async (request) => {
    const query = request.query as Record<string, string | undefined>;
    const limit = query.limit ? Math.min(100, Math.max(1, Number(query.limit))) : 25;
    return options.repository.searchRecipes(
      query.q,
      query.category,
      query.ingredientFoodId,
      query.includeArchived === "true",
      limit,
      query.cursor,
    );
  });

  app.post("/recipes", async (request, reply) => {
    const input = parseWithZod(schemas.RecipeInput, request.body);
    const recipe = await options.repository.createRecipe(
      input as unknown as Parameters<Repository["createRecipe"]>[0],
    );
    return reply.status(201).send(recipe);
  });

  app.get("/recipes/:recipeId", async (request, reply) => {
    const { recipeId } = request.params as { recipeId: string };
    const recipe = await options.repository.getRecipe(recipeId);
    if (!recipe)
      return reply
        .status(404)
        .type("application/problem+json")
        .send(problem(request, 404, "Not Found", "Recipe was not found"));
    return recipe;
  });

  app.patch("/recipes/:recipeId", async (request, reply) => {
    const { recipeId } = request.params as { recipeId: string };
    const patch = parseWithZod(schemas.RecipePatch, request.body);
    const recipe = await options.repository.updateRecipe(
      recipeId,
      patch as unknown as Parameters<Repository["updateRecipe"]>[1],
    );
    if (!recipe)
      return reply
        .status(404)
        .type("application/problem+json")
        .send(problem(request, 404, "Not Found", "Recipe was not found"));
    return recipe;
  });

  app.post("/recipes/:recipeId/archive", async (request, reply) => {
    const { recipeId } = request.params as { recipeId: string };
    const archived = await options.repository.archiveRecipe(recipeId);
    if (!archived)
      return reply
        .status(404)
        .type("application/problem+json")
        .send(problem(request, 404, "Not Found", "Recipe was not found"));
    return reply.status(204).send();
  });

  app.get("/meal-plan", async (request) => {
    const query = request.query as { from?: string; to?: string; mealType?: string };
    if (!query.from || !query.to) {
      throw Object.assign(new Error("from and to are required"), { statusCode: 400 });
    }
    const items = await options.repository.getMealPlan(query.from, query.to, query.mealType);
    return { items };
  });

  app.post("/meal-plan", async (request, reply) => {
    const input = parseWithZod(schemas.MealOccurrenceInput, request.body);
    const occurrence = await options.repository.createMealOccurrence(
      input as unknown as Parameters<Repository["createMealOccurrence"]>[0],
    );
    return reply.status(201).send(occurrence);
  });

  app.patch("/meal-plan/:mealOccurrenceId", async (request, reply) => {
    const { mealOccurrenceId } = request.params as { mealOccurrenceId: string };
    const patch = parseWithZod(schemas.MealOccurrencePatch, request.body);
    const occurrence = await options.repository.updateMealOccurrence(
      mealOccurrenceId,
      patch as unknown as Parameters<Repository["updateMealOccurrence"]>[1],
    );
    if (!occurrence)
      return reply
        .status(404)
        .type("application/problem+json")
        .send(problem(request, 404, "Not Found", "Meal occurrence was not found"));
    return occurrence;
  });

  app.delete("/meal-plan/:mealOccurrenceId", async (request, reply) => {
    const { mealOccurrenceId } = request.params as { mealOccurrenceId: string };
    const removed = await options.repository.removeMealOccurrence(mealOccurrenceId);
    if (!removed)
      return reply
        .status(404)
        .type("application/problem+json")
        .send(problem(request, 404, "Not Found", "Meal occurrence was not found"));
    return reply.status(204).send();
  });

  app.post("/meal-plan/:mealOccurrenceId/skip", async (request, reply) => {
    const { mealOccurrenceId } = request.params as { mealOccurrenceId: string };
    const body = (request.body ?? {}) as { reason?: string };
    const occurrence = await options.repository.skipMealOccurrence(mealOccurrenceId, body.reason);
    if (!occurrence)
      return reply
        .status(404)
        .type("application/problem+json")
        .send(problem(request, 404, "Not Found", "Meal occurrence was not found"));
    return occurrence;
  });

  app.get("/eating-events", async (request) => {
    const query = request.query as Record<string, string | undefined>;
    const limit = query.limit ? Math.min(100, Math.max(1, Number(query.limit))) : 25;
    return options.repository.searchEatingEvents(
      query.from,
      query.to,
      query.foodId,
      query.recipeId,
      limit,
      query.cursor,
    );
  });

  app.post("/eating-events", async (request, reply) => {
    const input = parseWithZod(schemas.EatingEventInput, request.body);
    const headers = request.headers as Record<string, string | string[] | undefined>;
    const keyValue = headers["idempotency-key"];
    const key = Array.isArray(keyValue) ? keyValue[0] : keyValue;
    const result = await options.repository.createEatingEvent(
      input as unknown as Parameters<Repository["createEatingEvent"]>[0],
      key,
    );
    return reply.status(result.replayed ? 200 : 201).send(result.event);
  });

  app.get("/eating-events/:eatingEventId", async (request, reply) => {
    const { eatingEventId } = request.params as { eatingEventId: string };
    const event = await options.repository.getEatingEvent(eatingEventId);
    if (!event)
      return reply
        .status(404)
        .type("application/problem+json")
        .send(problem(request, 404, "Not Found", "Eating event was not found"));
    return event;
  });

  app.patch("/eating-events/:eatingEventId", async (request, reply) => {
    const { eatingEventId } = request.params as { eatingEventId: string };
    const patch = parseWithZod(schemas.EatingEventPatch, request.body);
    const event = await options.repository.correctEatingEvent(
      eatingEventId,
      patch as unknown as Parameters<Repository["correctEatingEvent"]>[1],
    );
    if (!event)
      return reply
        .status(404)
        .type("application/problem+json")
        .send(problem(request, 404, "Not Found", "Eating event was not found"));
    return event;
  });

  app.post("/eating-events/:eatingEventId/void", async (request, reply) => {
    const { eatingEventId } = request.params as { eatingEventId: string };
    const voided = await options.repository.voidEatingEvent(eatingEventId);
    if (!voided)
      return reply
        .status(404)
        .type("application/problem+json")
        .send(problem(request, 404, "Not Found", "Eating event was not found"));
    return reply.status(204).send();
  });

  app.get("/analytics/eating-frequency", async (request) => {
    const query = request.query as {
      from?: string;
      to?: string;
      groupBy?: "food" | "recipe" | "category";
    };
    const page = await options.repository.searchEatingEvents(
      query.from,
      query.to,
      undefined,
      undefined,
      100,
    );
    const active = page.items.filter((event) => !event.voidedAt);
    const grouped = new Map<
      string,
      { id: string | null; type: "food" | "recipe" | "category"; name: string }
    >();
    for (const event of active) {
      for (const item of event.items) {
        if (query.groupBy === "category") continue;
        if (query.groupBy === "recipe" && item.type === "recipe") {
          grouped.set(`recipe:${item.recipeId}`, {
            id: item.recipeId,
            type: "recipe",
            name: item.recipeId,
          });
        }
        if (query.groupBy === "food" && item.type === "food") {
          grouped.set(`food:${item.foodId}`, { id: item.foodId, type: "food", name: item.foodId });
        }
      }
    }
    const subjects = [...grouped.values()].map((subject) => ({
      id: subject.id,
      subjectType: subject.type,
      name: subject.name,
    }));
    const items = historyRecencyFrequency(active, subjects, new Date(), (event, subject) =>
      event.items.some(
        (item) =>
          (subject.subjectType === "recipe" &&
            item.type === "recipe" &&
            item.recipeId === subject.id) ||
          (subject.subjectType === "food" && item.type === "food" && item.foodId === subject.id),
      ),
    );
    return { items };
  });

  app.addHook("onClose", async () => {
    await options.repository.close();
  });

  return app;
}
