import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { validateEnvironment } from "@foodistador/config";

const env = validateEnvironment();
if (!env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required to seed PostgreSQL");
}

const pool = new Pool({ connectionString: env.DATABASE_URL });

const foods = [
  ["Kaura", "kaurahiutale", "kaura", "grain", "g", "shopping.pantry"],
  ["Maito", "maito", "maito", "dairy", "ml", "shopping.dairy"],
  ["Munat", "kananmuna", "munat", "protein", "piece", "shopping.dairy"],
  ["Peruna", "peruna", "perunat", "vegetable", "g", "shopping.produce"],
  ["Porkkana", "porkkana", "porkkanat", "vegetable", "g", "shopping.produce"],
  ["Jauheliha", "jauheliha", "lihamureke", "protein", "g", "shopping.meat"],
  ["Riisi", "riisi", "riisit", "grain", "g", "shopping.pantry"],
  ["Tomattipyree", "tomaattipyre", "tomaattipyree", "vegetable", "g", "shopping.pantry"],
] as const;

try {
  await pool.query("BEGIN");
  const foodIds = new Map<string, string>();
  for (const [name, synonym, plural, category, baseUnit, shoppingCategory] of foods) {
    const existing = await pool.query("SELECT id FROM foods WHERE name=$1 LIMIT 1", [name]);
    let foodId = existing.rows[0]?.id as string | undefined;
    if (!foodId) {
      const id = randomUUID();
      const result = await pool.query(
        `INSERT INTO foods (id,name,category,base_unit,shopping_category)
         VALUES ($1,$2,$3,$4,$5)
         RETURNING id`,
        [id, name, category, baseUnit, shoppingCategory],
      );
      foodId = result.rows[0].id as string;
    }
    foodIds.set(name, foodId);
    await pool.query(
      `INSERT INTO food_names (food_id,value,language,kind)
       VALUES ($1,$2,'fi','preferred'),($1,$3,'fi','synonym'),($1,$4,'fi','synonym')
       ON CONFLICT (food_id,value,language) DO NOTHING`,
      [foodId, name, synonym, plural],
    );
  }
  await pool.query(
    `INSERT INTO unit_conversions (food_id,unit,factor)
     SELECT id,'kg',1000 FROM foods WHERE base_unit='g'
     ON CONFLICT (food_id,unit) DO UPDATE SET factor=EXCLUDED.factor`,
  );
  await pool.query(
    `INSERT INTO unit_conversions (food_id,unit,factor)
     SELECT id,'l',1000 FROM foods WHERE base_unit='ml'
     ON CONFLICT (food_id,unit) DO UPDATE SET factor=EXCLUDED.factor`,
  );

  const oatsId = foodIds.get("Kaura")!;
  const milkId = foodIds.get("Maito")!;
  const porridgeId = "8d0b2e8d-0d44-4f0d-b0a5-9c2a6f4db6d1";
  await pool.query(
    `INSERT INTO recipes (id,name,description,categories,tags,default_servings,preparation_minutes,cooking_minutes)
     VALUES ($1,'Puuro','Klassinen suomalainen puuro','{"breakfast"}','{"finnish","porridge"}',4,2,20)
     ON CONFLICT (id) DO NOTHING`,
    [porridgeId],
  );
  await pool.query(
    `INSERT INTO recipe_ingredients (recipe_id,position,food_id,amount,unit)
     VALUES ($1,1,$2,200,'g'),($1,2,$3,800,'ml')
     ON CONFLICT (recipe_id,position) DO UPDATE SET food_id=EXCLUDED.food_id,amount=EXCLUDED.amount,unit=EXCLUDED.unit`,
    [porridgeId, oatsId, milkId],
  );
  await pool.query(
    `INSERT INTO recipe_steps (recipe_id,position,instruction,duration_minutes)
     VALUES ($1,1,'Kiehauta maito.',2),($1,2,'Lisää kaurahiutaleet ja keitä, kunnes puuro on kypsää.',18)
     ON CONFLICT (recipe_id,position) DO UPDATE SET instruction=EXCLUDED.instruction,duration_minutes=EXCLUDED.duration_minutes`,
    [porridgeId],
  );
  await pool.query("COMMIT");
  console.log("Seeded Finnish common foods and a repeatable porridge recipe.");
} catch (error) {
  await pool.query("ROLLBACK");
  throw error;
} finally {
  await pool.end();
}
