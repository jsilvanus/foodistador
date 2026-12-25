# Foodistador — Product and Technical Plan

## Purpose

Foodistador is a compact, phone-friendly household food-planning application. It helps people decide what to eat, maintain reusable recipes and everyday food combinations, plan one-to-four-week rotations, remember what was actually eaten, and generate practical shopping lists.

The goal is to reduce daily decision fatigue, not create a complicated food administration system.

## Product principles

- **Plan and history are separate.** A planned meal is never assumed to have been eaten.
- **History records reality.** A quick "We ate this" action records consumption; users can also record an unplanned meal or a replacement.
- **Variety comes from actual history.** Last-eaten and "not eaten in a while" calculations use non-voided eating events, not planned meals.
- **Reusable building blocks.** Foods, recipes, food sets, rotations, dated meal occurrences and recurring shopping needs are distinct concepts.
- **Household-specific choices.** A broad catalogue is complemented by personal foods, favourites, exclusions and preferences.
- **Small UI.** The primary screen is a simple daily/weekly plan with quick actions. Details are shown when needed.
- **OpenAPI first.** OpenAPI is the canonical contract for the REST API. Client types, clients, validation and curated MCP tooling are generated or derived from it.
- **Faithful recipes.** Rendering must not invent or silently change ingredient quantities, units or instructions.

## Core product model

### Foods

A searchable catalogue of ingredients and everyday foods. Support names, synonyms, translations, categories, shopping categories, canonical units and explicit unit conversions. Household-specific entries and preferred brands should coexist with shared catalogue entries.

"Almost all possible foods" is a catalogue ambition, not a requirement to manually hard-code everything. Begin with a useful Finnish-language seed catalogue and provide a validated import path. Assess licensing, attribution, language coverage and data quality before adopting an external catalogue.

### Recipes

Structured recipes contain a name, description, categories/tags, ingredients referencing foods, quantities and units, ordered instructions, optional timing/temperature/equipment, default servings, source and notes. Recipes can be created manually; imported or AI-assisted content must be reviewable before saving.

### Food sets and everyday meals

A food set is a repeatable combination that need not be a cooked recipe: breakfast, supper/evening snack, packed lunch or simple snack. It contains foods and quantities and can be assigned to a meal slot and rotated like a recipe.

This makes it possible to vary everyday foods—such as yoghurt, sandwiches, porridge and fruit—instead of defaulting to the same thing every evening. Recurring household staples (milk, bread, coffee, etc.) are separate shopping inputs and do not have to be planned meals.

### Rotations and meal plan

A rotation is a reusable one-, two-, three- or four-week template. Slots identify weekday, meal type and a recipe or food set. Generation produces an editable proposal; users can fix slots and adjust the result.

The dated meal plan is the calendar application of a rotation. It can be changed without rewriting the template. Users can replace, move or skip a planned meal. Meal slots should be configurable; sensible types include breakfast, lunch, dinner, supper and snacks.

### Eating history

Eating events record what actually happened:

- Mark a planned meal as eaten.
- Record an unplanned meal or individual food.
- Record a replacement/deviation.
- Correct or void an erroneous event while preserving an audit trail.

The quick action should take as few interactions as possible, ideally one tap from the plan. Events store occurrence time and link to a recipe, food set, individual foods or free-text item where known.

Analytics such as last eaten, days since last eaten, frequency and underused categories use actual, non-voided eating events only. Skipping a planned meal does not create an eating event.

### Shopping and pantry

Generate a consolidated shopping list from:

1. Planned recipes for a selected date range.
2. Planned food sets, including breakfast, supper and snacks.
3. Recurring household staples and general everyday needs.
4. Manually added items.

Merge equivalent ingredients only when units can be converted safely. Optionally subtract pantry stock. Retain source information so users can see why an item is listed. Basic shopping actions are add, edit quantity, mark purchased and remove. Pantry tracking must remain optional and must not complicate basic list generation.

### Recipe presentation and export

Support two presentations:

- Normal recipe: readable ingredients and numbered instructions.
- Engineered recipe sheet: a distinct structured visual format requested by the product owner.

The exact existing engineered-recipe reference/specification must be identified before claiming compatibility with a named format. SVG is the canonical vector output; PNG is a raster export. HTML is useful for the web view and printing. Rendering is deterministic from structured recipe data and supports print-friendly dimensions.

## Main user journeys

1. **Plan a week:** open the compact plan, view the rotation, replace a meal or generate a one-to-four-week rotation.
2. **Record reality:** tap "We ate this" on a planned meal, or record what was eaten instead.
3. **Find variety:** inspect last-eaten dates and frequency; surface foods, recipes and categories not eaten for a configurable period.
4. **Build a shopping list:** select a date range and include plans, breakfast/supper sets and recurring staples; review the consolidated list.
5. **Maintain the catalogue:** search for a food or recipe, add a missing item, and save household-specific favourites or exclusions.
6. **Use a recipe:** view the normal recipe or engineered sheet and print/export as SVG or PNG.

## UI outline

Keep navigation small:

- **Today / Plan:** current day and week, quick "We ate this" action, deviations and upcoming meals.
- **Shopping:** active list with purchase check-off.
- **Foods & recipes:** searchable catalogue, favourites and recipe details.
- **Rotation:** edit the one-to-four-week pattern.
- **History / variety:** recent meals and "not eaten lately" insights.

Use responsive React components, phone-first layout, large touch targets and minimal modal complexity. The first screen should not be a statistics dashboard.

## Technical architecture

### Stack

- Node.js and TypeScript.
- React, Vite and TypeScript for the web application.
- Node.js HTTP API using a lightweight framework such as Fastify.
- OpenAPI 3.1 as the canonical API contract, maintained before endpoint implementation.
- Generated TypeScript API types/client and OpenAPI-derived runtime validation where practical.
- PostgreSQL for persistent structured household data.
- Podman-compatible development and deployment using a compose-compatible setup.
- A separate MCP adapter over the application API, initially using local STDIO transport. MCP contains no domain logic.

### Contract-first workflow

1. Edit and review openapi/openapi.yaml.
2. Validate and lint the OpenAPI document in CI.
3. Generate TypeScript types/client and validation artifacts.
4. Implement API routes against those generated contracts.
5. Test implementation conformance to the contract.
6. Maintain a curated MCP projection in openapi/mcp/tools.yaml.

OpenAPI is authoritative. Do not manually maintain parallel MCP JSON schemas or duplicate TypeScript DTO definitions.

### Suggested repository layout

    foodistador/
    ├── docs/
    │   ├── plan.md
    │   └── architecture.md
    ├── openapi/
    │   ├── openapi.yaml
    │   └── mcp/
    │       └── tools.yaml
    ├── apps/
    │   └── web/                 # React + Vite
    ├── services/
    │   ├── api/                 # Node.js HTTP API
    │   └── mcp/                 # Curated MCP adapter
    ├── packages/
    │   ├── domain/              # Domain rules and use cases
    │   ├── api-client/          # Generated client
    │   ├── api-types/           # Generated types/schemas
    │   └── recipe-renderers/    # HTML/SVG/PNG renderers
    ├── migrations/
    ├── tests/
    ├── compose.yaml
    ├── package.json
    └── TODO.md

Use npm workspaces initially; avoid a complex build orchestrator until it is justified.

## Domain invariants

- A meal-plan occurrence and an eating event are different records.
- An eating event may link to a planned occurrence, but must support unplanned consumption.
- Skipping a plan changes plan status only; it does not create an eating event.
- Correcting history does not silently change the plan.
- Voided events are excluded from frequency and recency analytics.
- Recipes reference foods by stable IDs; renaming a food must not break recipes or history.
- Quantities always carry units. Convert only where an explicit conversion exists.
- Shopping aggregation retains provenance and never combines incompatible units.
- Rotation generation produces an editable proposal; it never creates eating-history records.
- Rendering is presentation-only and does not mutate recipe data.

## First release scope

Include:

- Household food and recipe CRUD/search.
- Food sets for breakfast, supper and other simple meals.
- One-to-four-week rotations and a dated plan.
- One-action eating-history recording and corrections.
- Last-eaten, frequency and underused views.
- Shopping-list generation from plans, food sets and recurring staples.
- Normal recipe view and initial engineered SVG/PNG renderer.

Defer:

- Nutrition/calorie tracking and medical/dietary advice.
- Barcode scanning and grocery price comparison.
- Multi-household sharing and complex roles until tenancy is decided.
- Automatic online recipe scraping.
- AI-generated recipes without human review.
- Advanced pantry expiry and stock forecasting.
- Native mobile applications; responsive web first.

## Open decisions

- Identify the exact engineered-recipe format and obtain an example/specification; document attribution and compatibility requirements.
- Decide whether the first deployment is single-user, one shared household or multi-household. This determines authentication and tenancy.
- Select a broad food catalogue source only after reviewing licence, attribution, language coverage and data quality.
- Decide default meal slots and how household members/servings affect quantities.
- Confirm locale and measurement defaults. Finnish locale and metric units are sensible defaults but should be configurable.
- Decide whether recurring staples have quantities/frequencies or are simply manually included in each shopping list.

## Resolved initial decisions

- **Tenancy:** one shared household for the initial deployment. There is no multi-household or role model in the first release.
- **Authentication:** the API is initially for a trusted local/network boundary and has no public authentication scheme. Authentication must be added before public exposure.
- **Locale and units:** default locale is `fi-FI`, default timezone is `Europe/Helsinki`, and quantities use metric units. Locale, timezone and display units may be configurable.
- **Meal slots:** default slots are breakfast, lunch, dinner, supper and snack. Other remains available and slot configuration is a later household setting.
- **Paging:** collection endpoints use opaque `cursor` and `limit` parameters, with `limit` defaulting to 25 and capped at 100. `PageInfo.nextCursor` is null when complete.
- **Dates and timestamps:** `date` values are unqualified calendar dates. Eating-event `date-time` values must include a timezone offset or `Z`.
- **Recurring staples:** the initial model includes recurring household needs but quantities and frequencies remain a product follow-up. Shopping generation includes configurable manual/recurring inclusion, while exact recurrence rules are deferred.
- **Engineered recipe format:** compatibility cannot be claimed until the owner supplies a reference example/specification. The contract names only the presentation template `engineered`; implementation must preserve all structured data and must not invent missing details.

## Delivery approach

Build a thin end-to-end vertical slice first: create a food and recipe, put the recipe in a plan, record that it was eaten, and see it in history. Then add rotations, food sets, shopping aggregation, variety analytics and recipe exports. This validates the most important distinction—planned versus actually eaten—before broadening the application.
