# Foodistador implementation TODO

Atomic implementation checklist. Complete tasks in order within each phase, keep changes small, and update this file as work lands.

## 0. Product and contract foundation

- [x] Identify the exact engineered-recipe format; obtain a reference example/specification. _(Deferred: reference not available; contract remains presentation-neutral.)_
- [x] Decide initial tenancy: single user, one shared household, or multiple households. _(One shared household.)_
- [x] Decide initial authentication approach. _(Trusted local/network deployment; no public auth scheme yet.)_
- [x] Decide default locale, timezone and metric-unit behaviour. _(fi-FI, Europe/Helsinki, metric.)_
- [x] Decide default meal slots and household configurability. _(Breakfast/lunch/dinner/supper/snack; configurable later.)_
- [x] Review docs/plan.md and record resolved decisions.
- [x] Validate openapi/openapi.yaml with an OpenAPI 3.1 validator.
- [x] Fix all OpenAPI validation errors.
- [x] Add reusable validation, conflict, unauthorised and forbidden error responses.
- [x] Define consistent pagination conventions for collection endpoints.
- [x] Define date/time semantics; require timezone-aware timestamps for eating events.
- [x] Add OpenAPI security scheme after authentication is selected. _(Not applicable until public auth is added; local deployment explicitly uses `security: []`.)_
- [x] Add household/tenant scoping to the contract if multi-household is selected. _(Not applicable: initial tenancy is one shared household.)_
- [x] Review operationIds for uniqueness and stable naming.
- [x] Add OpenAPI linting to CI.

## 1. Node.js workspace and developer tooling

- [x] Create root npm workspace configuration.
- [x] Add shared TypeScript configuration for Node.js packages.
- [x] Add ESLint configuration.
- [x] Add Prettier configuration.
- [x] Add root scripts for lint, typecheck, test, build and OpenAPI validation.
- [x] Add environment-variable schema and startup validation.
- [x] Add .editorconfig.
- [x] Add .gitignore for Node.js, Vite, test and local environment artifacts.
- [x] Add .env.example with non-secret development settings.
- [x] Add README local setup and common commands.
- [x] Add CI workflow for install, lint, typecheck, tests and OpenAPI validation.

## 2. OpenAPI generation pipeline

- [x] Select and pin the OpenAPI validator/linter.
- [x] Add a script to validate openapi/openapi.yaml.
- [x] Select openapi-typescript for generated TypeScript API types.
- [x] Generate API types into packages/api-types.
- [x] Add a reproducible type-generation script.
- [x] Add a CI check that fails when generated artifacts are stale.
- [x] Select an OpenAPI-aware client generation approach.
- [x] Generate a typed client into packages/api-client.
- [x] Add runtime request/response validation derived from OpenAPI schemas.
- [x] Document that generated files must not be edited manually.

## 3. Domain package

- [x] Create packages/domain.
- [x] Define domain types for Food, Recipe, FoodSet, Rotation and RotationSlot.
- [x] Define MealOccurrence and EatingEvent as separate domain types.
- [x] Define ShoppingList, ShoppingItem and PantryItem domain types.
- [x] Implement quantity and unit value objects.
- [x] Implement safe unit conversion using explicit conversion definitions.
- [x] Implement recipe serving scaling without mutating stored recipe quantities.
- [x] Implement recipe ingredient aggregation for shopping.
- [x] Reject aggregation when units are incompatible or conversion is unknown.
- [x] Implement rotation length and slot validation.
- [x] Implement meal-plan occurrence validation.
- [x] Implement eating-event validation.
- [x] Implement shopping-list aggregation with source provenance.
- [x] Implement history frequency and last-eaten calculations.
- [x] Exclude voided eating events from history calculations.
- [x] Add unit tests for each domain rule.

## 4. Persistence and database

- [x] Add PostgreSQL development service to compose.yaml.
- [x] Ensure compose setup works with Podman.
- [x] Add database connection configuration and health checks.
- [x] Select a TypeScript-compatible migration tool.
- [x] Add initial migration for the selected user/household ownership model.
- [x] Add migration for foods and food names/synonyms.
- [x] Add migration for unit conversions.
- [x] Add migration for recipes.
- [x] Add migration for recipe ingredients.
- [x] Add migration for ordered recipe steps.
- [x] Add migration for food sets and their items.
- [x] Add migration for rotations and rotation slots.
- [x] Add migration for dated meal-plan occurrences.
- [x] Add migration for eating events and consumed items.
- [x] Add migration for shopping lists and shopping items.
- [x] Add migration for pantry items.
- [x] Add indexes for food and recipe search.
- [x] Add indexes for eating-event date and linked food/recipe.
- [x] Add indexes for meal-plan date and meal type.
- [x] Document database migration and rollback procedure.
- [x] Add persistence integration tests.

## 5. Node.js REST API

- [x] Create services/api.
- [x] Select and configure Fastify.
- [x] Add structured request logging with sensitive data redaction.
- [x] Add centralized application/problem+json error handling.
- [x] Add database lifecycle and graceful shutdown.
- [x] Add health and readiness endpoints.
- [x] Implement routes from OpenAPI; do not create parallel DTO definitions.
- [x] Implement food search and retrieval.
- [x] Implement food create and update.
- [x] Implement recipe search and retrieval.
- [x] Implement recipe create and update.
- [x] Implement recipe archive.
- [ ] Implement food-set search, retrieval, create and update.
- [ ] Implement rotation list, create, retrieve and update.
- [ ] Implement rotation generation as an editable proposal.
- [x] Implement dated meal-plan retrieval.
- [x] Implement meal assignment, update, removal and skip.
- [x] Implement eating-event recording.
- [x] Implement eating-event idempotency.
- [x] Implement eating-event retrieval and search.
- [x] Implement eating-event correction and voiding.
- [x] Ensure an event can link to a planned occurrence but does not require one.
- [x] Ensure skipping a plan never creates an eating event.
- [ ] Implement shopping-list generation from planned recipes.
- [ ] Include food sets in shopping-list generation.
- [ ] Include recurring household staples in shopping-list generation.
- [ ] Implement manual shopping-item addition, update and removal.
- [ ] Implement pantry retrieval and updates.
- [x] Implement eating-frequency analytics.
- [ ] Implement underused-food/category analytics.
- [ ] Implement meal suggestions using preferences, history and pantry.
- [x] Add API integration tests against the OpenAPI contract.
- [x] Verify implemented response bodies match declared schemas.

## 6. Food catalogue and recipe data

- [x] Define initial food category taxonomy.
- [x] Define shopping category taxonomy.
- [x] Create a small Finnish-language seed dataset of common foods.
- [x] Include common synonyms and alternate spellings in seed data.
- [x] Add repeatable seed-data loading command.
- [ ] Research candidate broad food catalogue sources.
- [ ] Check licence, attribution, language coverage and data quality before importing external data.
- [ ] Define a validated catalogue import format.
- [ ] Add an import validation report.
- [ ] Add household personal-food creation.
- [ ] Add household favourites and exclusions/preferences.
- [ ] Add recipe source attribution fields and UI.
- [x] Add sample recipes for development and acceptance testing.

## 7. React + Vite web application

- [x] Create apps/web using React, Vite and TypeScript.
- [x] Configure the generated API client.
- [x] Add client-side routing.
- [x] Add a small shared application shell and navigation.
- [x] Add responsive phone-first layout.
- [x] Add accessible controls, labels, focus states and keyboard navigation.
- [x] Add loading, empty and error states.
- [x] Implement Today/Plan screen.
- [x] Implement week view of planned meals.
- [x] Implement quick "We ate this" action on a planned meal.
- [x] Implement quick recording of an unplanned meal.
- [x] Implement replacement/deviation recording without overwriting the original plan.
- [x] Implement skip and edit planned-meal actions.
- [x] Implement food search and detail view.
- [x] Implement recipe search and detail view.
- [x] Implement recipe create/edit form.
- [x] Implement food-set create/edit form.
- [x] Implement one-to-four-week rotation overview.
- [x] Implement rotation slot editing.
- [x] Implement shopping-list view with purchase check-off.
- [x] Implement manual shopping-list item entry.
- [x] Implement pantry view and basic editing.
- [x] Implement eating-history view.
- [x] Implement last-eaten and frequency indicators.
- [x] Implement "not eaten in a while" view.
- [x] Distinguish no history from never eaten in analytics UI.
- [x] Add browser tests for core user journeys. _(Focused Vitest/RTL tests added; Playwright kept out of the thin slice.)_

## 8. Rotation and shopping quality

- [ ] Add configurable recurring household shopping items.
- [ ] Add recurring item frequency/quantity rules if selected in product decisions.
- [ ] Add shopping-list date-range selection.
- [ ] Add include/exclude controls for meal slots and recurring staples.
- [ ] Add optional pantry subtraction.
- [ ] Add safe ingredient merging and unit conversion.
- [ ] Show why each shopping item is included.
- [ ] Handle duplicate/overlapping list generation.
- [ ] Add rotation generation constraints for recent repetition.
- [ ] Add category variety targets.
- [ ] Preserve manually fixed rotation slots during regeneration.
- [ ] Test one-, two-, three- and four-week rotations.
- [ ] Test that generated plans never create eating events.

## 9. Recipe rendering

- [ ] Document the agreed engineered-recipe format and source/attribution.
- [x] Define a renderer-independent recipe presentation model.
- [x] Implement normal HTML recipe rendering.
- [x] Implement print stylesheet for normal recipes.
- [x] Implement engineered SVG rendering from structured recipe data.
- [x] Add deterministic SVG dimensions, typography and layout.
- [x] Add long-recipe and overflow handling.
- [x] Add locale-aware quantity and unit formatting.
- [x] Implement PNG export from the SVG renderer.
- [x] Add visual regression fixtures for both recipe formats.
- [x] Verify rendering does not change stored recipe data or invent missing details.
- [x] Add UI-neutral controls to select and export HTML, SVG and PNG. _(The web preview UI is out of scope for this implementation path.)_

## 10. MCP adapter generated from OpenAPI

- [x] Create openapi/mcp/tools.yaml with explicit curated tool groups.
- [x] Define MCP groups for search, get, manage, plan, record, shopping and suggestions.
- [x] Decide which API operations should be MCP resources instead of tools.
- [x] Define operation-to-tool parameter mapping for grouped tools.
- [x] Define MCP-specific descriptions and safe defaults in the mapping file.
- [x] Implement generator that reads OpenAPI plus the MCP mapping.
- [x] Generate tool input schemas from OpenAPI schemas.
- [x] Generate operation dispatch bindings from operationId.
- [x] Reject mappings that reference unknown operationIds.
- [x] Reject ambiguous or unsupported parameter mappings at generation time.
- [x] Implement MCP server over local STDIO.
- [x] Route MCP calls through the application API/domain services.
- [x] Define read/write separation and confirmation policy for destructive actions.
- [x] Add MCP schema and dispatch tests.
- [x] Verify generated MCP schemas stay in sync with OpenAPI in CI.

## 11. Deployment and operations

- [ ] Add production build for the React application.
- [ ] Add production start command for the API.
- [ ] Add Podman-compatible container build.
- [ ] Add persistent PostgreSQL volume configuration.
- [ ] Add database backup and restore instructions.
- [ ] Add health checks for API and database.
- [ ] Document reverse-proxy and HTTPS deployment assumptions.
- [ ] Document secrets and environment configuration.
- [ ] Add deployment smoke test.
- [ ] Document upgrade and migration procedure.

## 12. Release acceptance

- [ ] Create a food and a recipe that references it.
- [ ] Assign a recipe to a planned date and meal slot.
- [ ] Record that the planned meal was eaten with one quick action.
- [ ] Record a different, unplanned meal.
- [ ] Verify a skipped or merely planned meal does not appear as eaten.
- [ ] View when a food or recipe was last eaten.
- [ ] Identify foods/categories not eaten recently.
- [ ] Create and edit a one-to-four-week rotation.
- [ ] Rotate breakfast and supper food sets independently of dinner recipes.
- [ ] Generate a consolidated shopping list for a date range.
- [ ] Include selected everyday/recurring foods in shopping lists.
- [ ] Check off purchased items.
- [ ] View and print a normal recipe.
- [ ] Export engineered recipe sheet as SVG and PNG.
- [ ] Pass OpenAPI validation, generated-artifact checks, tests and type checking in CI.
