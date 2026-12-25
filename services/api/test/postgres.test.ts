import assert from "node:assert/strict";
import test from "node:test";
import { PostgresRepository } from "../src/repository.js";

test(
  "PostgreSQL persistence integration where DATABASE_URL is configured",
  { skip: !process.env.DATABASE_URL },
  async () => {
    const repository = new PostgresRepository(process.env.DATABASE_URL!);
    try {
      assert.equal(await repository.health(), true);
      const food = await repository.createFood({
        name: `Postgres test ${Date.now()}`,
        category: "test",
        baseUnit: "g",
        isPersonal: true,
      });
      assert.equal((await repository.getFood(food.id))?.name, food.name);
    } finally {
      await repository.close();
    }
  },
);
