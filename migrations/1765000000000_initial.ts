import type { MigrationBuilder } from "node-pg-migrate";

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.sql("CREATE EXTENSION IF NOT EXISTS pgcrypto");
  pgm.sql(`
    CREATE TABLE household (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL,
      locale text NOT NULL DEFAULT 'fi-FI',
      timezone text NOT NULL DEFAULT 'Europe/Helsinki',
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    INSERT INTO household (name) VALUES ('Yhteinen koti');
  `);

  pgm.sql(`
    CREATE TABLE foods (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      household_id uuid REFERENCES household(id),
      name text NOT NULL,
      category text NOT NULL,
      base_unit text NOT NULL,
      shopping_category text,
      is_personal boolean NOT NULL DEFAULT false,
      preferred_brand text,
      package_amount numeric,
      package_unit text,
      archived boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE food_names (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      food_id uuid NOT NULL REFERENCES foods(id) ON DELETE CASCADE,
      value text NOT NULL,
      language text NOT NULL DEFAULT 'fi',
      kind text NOT NULL DEFAULT 'preferred',
      UNIQUE(food_id, value, language)
    );
  `);

  pgm.sql(`
    CREATE TABLE unit_conversions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      food_id uuid NOT NULL REFERENCES foods(id) ON DELETE CASCADE,
      unit text NOT NULL,
      factor numeric NOT NULL CHECK (factor > 0),
      UNIQUE(food_id, unit)
    );
  `);

  pgm.sql(`
    CREATE TABLE recipes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      household_id uuid REFERENCES household(id),
      name text NOT NULL,
      description text,
      categories text[] NOT NULL DEFAULT '{}',
      tags text[] NOT NULL DEFAULT '{}',
      default_servings numeric NOT NULL CHECK (default_servings > 0),
      preparation_minutes integer CHECK (preparation_minutes >= 0),
      cooking_minutes integer CHECK (cooking_minutes >= 0),
      source text,
      notes text,
      archived boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE recipe_ingredients (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      recipe_id uuid NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
      position integer NOT NULL,
      food_id uuid NOT NULL REFERENCES foods(id),
      amount numeric NOT NULL CHECK (amount > 0),
      unit text NOT NULL,
      preparation text,
      optional boolean NOT NULL DEFAULT false,
      notes text,
      UNIQUE(recipe_id, position)
    );
    CREATE TABLE recipe_steps (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      recipe_id uuid NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
      position integer NOT NULL,
      instruction text NOT NULL,
      duration_minutes integer CHECK (duration_minutes >= 0),
      temperature_c numeric,
      equipment text[] NOT NULL DEFAULT '{}',
      UNIQUE(recipe_id, position)
    );
  `);

  pgm.sql(`
    CREATE TABLE food_sets (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      household_id uuid REFERENCES household(id),
      name text NOT NULL,
      meal_type text NOT NULL,
      notes text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE food_set_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      food_set_id uuid NOT NULL REFERENCES food_sets(id) ON DELETE CASCADE,
      position integer NOT NULL,
      food_id uuid NOT NULL REFERENCES foods(id),
      amount numeric NOT NULL CHECK (amount > 0),
      unit text NOT NULL,
      optional boolean NOT NULL DEFAULT false,
      UNIQUE(food_set_id, position)
    );
  `);

  pgm.sql(`
    CREATE TABLE rotations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      household_id uuid REFERENCES household(id),
      name text NOT NULL,
      length_weeks integer NOT NULL CHECK (length_weeks BETWEEN 1 AND 4),
      meal_types text[] NOT NULL DEFAULT '{}',
      constraints jsonb NOT NULL DEFAULT '{}',
      active boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE rotation_slots (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      rotation_id uuid NOT NULL REFERENCES rotations(id) ON DELETE CASCADE,
      week integer NOT NULL CHECK (week BETWEEN 1 AND 4),
      weekday integer NOT NULL CHECK (weekday BETWEEN 1 AND 7),
      meal_type text NOT NULL,
      item_type text NOT NULL CHECK (item_type IN ('recipe', 'food_set')),
      item_id uuid NOT NULL,
      fixed boolean NOT NULL DEFAULT false,
      UNIQUE(rotation_id, week, weekday, meal_type)
    );
  `);

  pgm.sql(`
    CREATE TABLE meal_occurrences (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      household_id uuid REFERENCES household(id),
      date date NOT NULL,
      meal_type text NOT NULL,
      item_type text NOT NULL CHECK (item_type IN ('recipe', 'food_set')),
      item_id uuid NOT NULL,
      rotation_id uuid REFERENCES rotations(id),
      servings numeric CHECK (servings > 0),
      status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'skipped')),
      notes text,
      eating_event_id uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  pgm.sql(`
    CREATE TABLE eating_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      household_id uuid REFERENCES household(id),
      occurred_at timestamptz NOT NULL,
      source text NOT NULL CHECK (source IN ('planned', 'unplanned', 'partially_planned')),
      meal_occurrence_id uuid REFERENCES meal_occurrences(id),
      notes text,
      voided_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      corrected_at timestamptz
    );
    CREATE TABLE consumed_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      eating_event_id uuid NOT NULL REFERENCES eating_events(id) ON DELETE CASCADE,
      position integer NOT NULL,
      item_type text NOT NULL CHECK (item_type IN ('recipe', 'food_set', 'food', 'free_text')),
      recipe_id uuid,
      food_set_id uuid,
      food_id uuid,
      amount numeric,
      unit text,
      servings numeric CHECK (servings > 0),
      description text,
      UNIQUE(eating_event_id, position)
    );
    ALTER TABLE meal_occurrences
      ADD CONSTRAINT meal_occurrences_eating_event_fkey
      FOREIGN KEY (eating_event_id) REFERENCES eating_events(id);
    CREATE TABLE eating_event_idempotency (
      key text PRIMARY KEY,
      request_hash text NOT NULL,
      eating_event_id uuid NOT NULL REFERENCES eating_events(id),
      household_id uuid REFERENCES household(id),
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  pgm.sql(`
    CREATE TABLE shopping_lists (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      household_id uuid REFERENCES household(id),
      name text NOT NULL,
      date_from date NOT NULL,
      date_to date NOT NULL,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'completed', 'archived')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE shopping_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      shopping_list_id uuid NOT NULL REFERENCES shopping_lists(id) ON DELETE CASCADE,
      food_id uuid REFERENCES foods(id),
      name text NOT NULL,
      required_amount numeric NOT NULL CHECK (required_amount > 0),
      required_unit text NOT NULL,
      purchased_amount numeric,
      purchased_unit text,
      purchased boolean NOT NULL DEFAULT false,
      shopping_category text,
      manual boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE shopping_item_sources (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      shopping_item_id uuid NOT NULL REFERENCES shopping_items(id) ON DELETE CASCADE,
      source text NOT NULL
    );
  `);

  pgm.sql(`
    CREATE TABLE pantry_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      household_id uuid REFERENCES household(id),
      food_id uuid NOT NULL REFERENCES foods(id),
      amount numeric NOT NULL CHECK (amount > 0),
      unit text NOT NULL,
      expires_on date,
      location text,
      notes text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  pgm.sql(`
    CREATE INDEX idx_foods_name_search ON foods USING gin (to_tsvector('simple', name));
    CREATE INDEX idx_food_names_value ON food_names (lower(value));
    CREATE INDEX idx_food_names_food_id ON food_names(food_id);
    CREATE INDEX idx_recipes_name_search ON recipes USING gin (to_tsvector('simple', name));
    CREATE INDEX idx_recipe_ingredients_food_id ON recipe_ingredients(food_id);
    CREATE INDEX idx_eating_events_occurred_at ON eating_events(occurred_at DESC);
    CREATE INDEX idx_eating_events_meal_occurrence ON eating_events(meal_occurrence_id);
    CREATE INDEX idx_eating_events_voided_at ON eating_events(voided_at);
    CREATE INDEX idx_consumed_items_food ON consumed_items(food_id);
    CREATE INDEX idx_consumed_items_recipe ON consumed_items(recipe_id);
    CREATE INDEX idx_meal_occurrences_date ON meal_occurrences(date);
    CREATE INDEX idx_meal_occurrences_meal_type ON meal_occurrences(meal_type);
    CREATE INDEX idx_rotation_slots_rotation ON rotation_slots(rotation_id);
  `);
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.sql(`
    DROP TABLE IF EXISTS pantry_items CASCADE;
    DROP TABLE IF EXISTS shopping_item_sources CASCADE;
    DROP TABLE IF EXISTS shopping_items CASCADE;
    DROP TABLE IF EXISTS shopping_lists CASCADE;
    DROP TABLE IF EXISTS eating_event_idempotency CASCADE;
    DROP TABLE IF EXISTS consumed_items CASCADE;
    DROP TABLE IF EXISTS eating_events CASCADE;
    DROP TABLE IF EXISTS meal_occurrences CASCADE;
    DROP TABLE IF EXISTS rotation_slots CASCADE;
    DROP TABLE IF EXISTS rotations CASCADE;
    DROP TABLE IF EXISTS food_set_items CASCADE;
    DROP TABLE IF EXISTS food_sets CASCADE;
    DROP TABLE IF EXISTS recipe_steps CASCADE;
    DROP TABLE IF EXISTS recipe_ingredients CASCADE;
    DROP TABLE IF EXISTS recipes CASCADE;
    DROP TABLE IF EXISTS unit_conversions CASCADE;
    DROP TABLE IF EXISTS food_names CASCADE;
    DROP TABLE IF EXISTS foods CASCADE;
    DROP TABLE IF EXISTS household CASCADE;
  `);
}
