# Foodistador implementation TODO

Atomic implementation checklist. Complete tasks in order within each phase, keep changes small, and update this file as work lands.

## 0. Product and contract foundation

- [ ] Identify the exact engineered-recipe format; obtain a reference example/specification.
- [ ] Decide initial tenancy: single user, one shared household, or multiple households.
- [ ] Decide initial authentication approach.
- [ ] Decide default locale, timezone and metric-unit behaviour.
- [ ] Decide default meal slots and household configurability.
- [ ] Review docs/plan.md and record resolved decisions.
- [ ] Validate openapi/openapi.yaml with an OpenAPI 3.1 validator.
- [ ] Fix all OpenAPI validation errors.
- [ ] Add reusable validation, conflict, unauthorised and forbidden error responses.
- [ ] Define consistent pagination conventions for collection endpoints.
- [ ] Define date/time semantics; require timezone-aware timestamps for eating events.
- [ ] Add OpenAPI security scheme after authentication is selected.
- [ ] Add household/tenant scoping to the contract if multi-household is selected.
- [ ] Review operationIds for uniqueness and stable naming.
- [ ] Add OpenAPI linting to CI.

## 1. Node.js workspace and developer tooling

- [ ] Create root npm workspace configuration.
- [ ] Add shared TypeScript configuration for Node.js packages.
- [ ] Add ESLint configuration.
- [ ] Add Prettier configuration.
- [ ] Add root scripts for lint, typecheck, test, build and OpenAPI validation.
- [ ] Add environment-variable schema and startup validation.
- [ ] Add .editorconfig.
- [ ] Add .gitignore for Node.js, Vite, test and local environment artifacts.
- [ ] Add .env.example with non-secret development settings.
- [ ] Add README local setup and common commands.
- [ ] Add CI workflow for install, lint, typecheck, tests and OpenAPI validation.

## 2. OpenAPI generation pipeline

- [ ] Select and pin the OpenAPI validator/linter.
- [ ] Add a script to validate openapi/openapi.yaml.
- [ ] Select openapi-typescript for generated TypeScript API types.
- [ ] Generate API types into packages/api-types.
- [ ] Add a reproducible type-generation script.
- [ ] Add a CI check that fails when generated artifacts are stale.
- [ ] Select an OpenAPI-aware client generation approach.
- [ ] Generate a typed client into packages/api-client.
- [ ] Add runtime request/response validation derived from OpenAPI schemas.
- [ ] Document that generated files must not be edited manually.

## 3. Domain package

- [ ] Create packages/domain.
- [ ] Define domain types for Food, Recipe, FoodSet, Rotation and RotationSlot.
- [ ] Define MealOccurrence and EatingEvent as separate domain types.
- [ ] Define ShoppingList, ShoppingItem and PantryItem domain types.
- [ ] Implement quantity and unit value objects.
- [ ] Implement safe unit conversion using explicit conversion definitions.
- [ ] Implement recipe serving scaling without mutating stored recipe quantities.
- [ ] Implement recipe ingredient aggregation for shopping.
- [ ] Reject aggregation when units are incompatible or conversion is unknown.
- [ ] Implement rotation length and slot validation.
- [ ] Implement meal-plan occurrence validation.
- [ ] Implement eating-event validation.
- [ ] Implement shopping-list aggregation with source provenance.
- [ ] Implement history frequency and last-eaten calculations.
- [ ] Exclude voided eating events from history calculations.
- [ ] Add unit tests for each domain rule.

## 4. Persistence and database

- [ ] Add PostgreSQL development service to compose.yaml.
- [ ] Ensure compose setup works with Podman.
- [ ] Add database connection configuration and health checks.
- [ ] Select a TypeScript-compatible migration tool.
- [ ] Add initial migration for the selected user/household ownership model.
- [ ] Add migration for foods and food names/synonyms.
- [ ] Add migration for unit conversions.
- [ ] Add migration for recipes.
- [ ] Add migration for recipe ingredients.
- [ ] Add migration for ordered recipe steps.
- [ ] Add migration for food sets and their items.
- [ ] Add migration for rotations and rotation slots.
- [ ] Add migration for dated meal-plan occurrences.
- [ ] Add migration for eating events and consumed items.
- [ ] Add migration for shopping lists and shopping items.
- [ ] Add migration for pantry items.
- [ ] Add indexes for food and recipe search.
- [ ] Add indexes for eating-event date and linked food/recipe.
- [ ] Add indexes for meal-plan date and meal type.
- [ ] Document database migration and rollback procedure.
- [ ] Add persistence integration tests.

## 5. Node.js REST API

- [ ] Create services/api.
- [ ] Select and configure Fastify.
- [ ] Add structured request logging with sensitive data redaction.
- [ ] Add centralized application/problem+json error handling.
- [ ] Add database lifecycle and graceful shutdown.
- [ ] Add health and readiness endpoints.
- [ ] Implement routes from OpenAPI; do not create parallel DTO definitions.
- [ ] Implement food search and retrieval.
- [ ] Implement food create and update.
- [ ] Implement recipe search and retrieval.
- [ ] Implement recipe create and update.
- [ ] Implement recipe archive.
- [ ] Implement food-set search, retrieval, create and update.
- [ ] Implement rotation list, create, retrieve and update.
- [ ] Implement rotation generation as an editable proposal.
- [ ] Implement dated meal-plan retrieval.
- [ ] Implement meal assignment, update, removal and skip.
- [ ] Implement eating-event recording.
- [ ] Implement eating-event idempotency.
- [ ] Implement eating-event retrieval and search.
- [ ] Implement eating-event correction and voiding.
- [ ] Ensure an event can link to a planned occurrence but does not require one.
- [ ] Ensure skipping a plan never creates an eating event.
- [ ] Implement shopping-list generation from planned recipes.
- [ ] Include food sets in shopping-list generation.
- [ ] Include recurring household staples in shopping-list generation.
- [ ] Implement manual shopping-item addition, update and removal.
- [ ] Implement pantry retrieval and updates.
- [ ] Implement eating-frequency analytics.
- [ ] Implement underused-food/category analytics.
- [ ] Implement meal suggestions using preferences, history and pantry.
- [ ] Add API integration tests against the OpenAPI contract.
- [ ] Verify implemented response bodies match declared schemas.

## 6. Food catalogue and recipe data

- [ ] Define initial food category taxonomy.
- [ ] Define shopping category taxonomy.
- [ ] Create a small Finnish-language seed dataset of common foods.
- [ ] Include common synonyms and alternate spellings in seed data.
- [ ] Add repeatable seed-data loading command.
- [ ] Research candidate broad food catalogue sources.
- [ ] Check licence, attribution, language coverage and data quality before importing external data.
- [ ] Define a validated catalogue import format.
- [ ] Add an import validation report.
- [ ] Add household personal-food creation.
- [ ] Add household favourites and exclusions/preferences.
- [ ] Add recipe source attribution fields and UI.
- [ ] Add sample recipes for development and acceptance testing.

## 7. React + Vite web application

- [ ] Create apps/web using React, Vite and TypeScript.
- [ ] Configure the generated API client.
- [ ] Add client-side routing.
- [ ] Add a small shared application shell and navigation.
- [ ] Add responsive phone-first layout.
- [ ] Add accessible controls, labels, focus states and keyboard navigation.
- [ ] Add loading, empty and error states.
- [ ] Implement Today/Plan screen.
- [ ] Implement week view of planned meals.
- [ ] Implement quick "We ate this" action on a planned meal.
- [ ] Implement quick recording of an unplanned meal.
- [ ] Implement replacement/deviation recording without overwriting the original plan.
- [ ] Implement skip and edit planned-meal actions.
- [ ] Implement food search and detail view.
- [ ] Implement recipe search and detail view.
- [ ] Implement recipe create/edit form.
- [ ] Implement food-set create/edit form.
- [ ] Implement one-to-four-week rotation overview.
- [ ] Implement rotation slot editing.
- [ ] Implement shopping-list view with purchase check-off.
- [ ] Implement manual shopping-list item entry.
- [ ] Implement pantry view and basic editing.
- [ ] Implement eating-history view.
- [ ] Implement last-eaten and frequency indicators.
- [ ] Implement "not eaten in a while" view.
- [ ] Distinguish no history from never eaten in analytics UI.
- [ ] Add browser tests for core user journeys.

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
- [ ] Define a renderer-independent recipe presentation model.
- [ ] Implement normal HTML recipe rendering.
- [ ] Implement print stylesheet for normal recipes.
- [ ] Implement engineered SVG rendering from structured recipe data.
- [ ] Add deterministic SVG dimensions, typography and layout.
- [ ] Add long-recipe and overflow handling.
- [ ] Add locale-aware quantity and unit formatting.
- [ ] Implement PNG export from the SVG renderer.
- [ ] Add visual regression fixtures for both recipe formats.
- [ ] Verify rendering does not change stored recipe data or invent missing details.
- [ ] Add UI controls to preview and export HTML, SVG and PNG.

## 10. MCP adapter generated from OpenAPI

- [ ] Create openapi/mcp/tools.yaml with explicit curated tool groups.
- [ ] Define MCP groups for search, get, manage, plan, record, shopping and suggestions.
- [ ] Decide which API operations should be MCP resources instead of tools.
- [ ] Define operation-to-tool parameter mapping for grouped tools.
- [ ] Define MCP-specific descriptions and safe defaults in the mapping file.
- [ ] Implement generator that reads OpenAPI plus the MCP mapping.
- [ ] Generate tool input schemas from OpenAPI schemas.
- [ ] Generate operation dispatch bindings from operationId.
- [ ] Reject mappings that reference unknown operationIds.
- [ ] Reject ambiguous or unsupported parameter mappings at generation time.
- [ ] Implement MCP server over local STDIO.
- [ ] Route MCP calls through the application API/domain services.
- [ ] Define read/write separation and confirmation policy for destructive actions.
- [ ] Add MCP schema and dispatch tests.
- [ ] Verify generated MCP schemas stay in sync with OpenAPI in CI.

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
