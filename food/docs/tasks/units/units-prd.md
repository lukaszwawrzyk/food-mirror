# Product Requirements Document (PRD) - Units System

## 1. Product Overview

The goal of this project is to implement a flexible unit system in Food Assistant, which will allow users to define custom units for products (e.g., piece, package, can) and use them within recipes and shopping lists. The system will be built step by step, starting with basic functionality (MVP) and evolving over time to support more advanced features such as intelligent shopping recommendations.

Key objectives:

- Allow custom units per product, defined by a type and gram conversion.
- Use units in recipe ingredients and shopping lists.
- Ensure smooth migration from existing units to the new system.
- Provide a simple, user-friendly interface for managing units and quantities.

## 2. User Problem

Currently, the system only supports grams as the unit for all calculations, which makes meal planning and shopping less intuitive for users who prefer more natural measures, such as pieces or packages. There is a need for a system that can handle custom units (e.g., "piece," "can") and allow for conversions between these units and grams, making it easier to manage recipes and shopping lists.

## 3. Functional Requirements

### 3.1. Domain Model

#### 3.1.1. UnitType

`UnitType` is a global, stable entity that represents an abstract category of a unit. For the MVP, these types will be predefined in the system and not editable by the user.

- **Attributes**: `id`, `name` (e.g., "piece", "can", "package", "gram").

#### 3.1.2. Product and the ProductUnits Aggregate

The `Product` entity is the aggregate root that encapsulates all logic related to product units. It contains a `ProductUnits` object that acts as a local aggregate, managing all unit-related rules and data for that specific product.

The **`ProductUnits`** aggregate contains:

- **`all_units`**: A list of `ProductUnit` value objects available for this product.
- **`defaults`**: A list of `DefaultUnitAssignment` value objects that specify the default units for different contexts.

#### 3.1.3. ProductUnit (Value Object)

This value object defines a specific, usable unit for a product. It lives within the `ProductUnits` aggregate and is defined by:

- **`unit_type_id`**: A reference to a global `UnitType`.
- **`grams_per_unit`**: The conversion factor for this specific unit in grams (e.g., for a "can" of corn, this could be `280.0`).

A product can have multiple `ProductUnit`s of the same `UnitType` as long as their `grams_per_unit` are different (e.g., a "can 200g" and a "can 400g").

#### 3.1.4. DefaultUnitAssignment (Value Object)

This value object assigns a default `ProductUnit` for a specific context.

- **`unit_default_scope`**: The context, represented as an enum (e.g., `cooking`, `shopping`).
- **A reference to a `ProductUnit`**: The reference must point to a `ProductUnit` that exists in the `all_units` list of the parent `ProductUnits` aggregate.

### 3.2. Using Units in Recipes (Snapshotting Principle)

To ensure historical data integrity, the system **must not** store a reference to a `ProductUnit` within a recipe ingredient. Instead, it creates a **snapshot** of the unit's properties at the moment the ingredient is added to a recipe. This prevents historical recipes from changing if a product's unit definition is updated.

A **`RecipeIngredient`** will store:

- **`product_id`**: Reference to the product.
- **`quantity`**: The amount in the chosen unit, stored as a `Decimal` (e.g., `1.5`).
- **`unit_type_id`**: A copied reference to the stable `UnitType` entity. This ensures we always know what "kind" of unit it was.
- **`grams_per_unit`**: A copied value of the conversion factor from the chosen `ProductUnit`.

**"Gram" as a Virtual Unit**:
The gram unit is handled implicitly. When an ingredient is measured in grams, the `RecipeIngredient` will store:

- `unit_type_id`: `null` (or a reference to a dedicated "gram" `UnitType`).
- `grams_per_unit`: `1.0`.
- `quantity`: The amount in grams.

### 3.3. Shopping List Conversion

- When generating the shopping list, the system first aggregates the total required grams for each product.
- For each product, it then checks if a default shopping unit is defined in its `ProductUnits` aggregate.
- If a default unit exists, the total grams are converted into that unit. The result is displayed as a precise, fractional value (e.g., **"1.6x can (480g)"**).
- If no default shopping unit is defined, the quantity is displayed in grams.

### 3.4. Compatibility with Existing Data

- Existing recipe ingredients, which are stored in grams, will be migrated to the new `RecipeIngredient` structure.
- For each migrated ingredient, the fields will be set as follows:
  - `quantity` will hold the original gram value.
  - `unit_type_id` will be set to `null`, and `grams_per_unit` is set to `1.0`.
- This ensures that all existing recipes remain fully functional without any loss of data.

### 3.5. User Interface Changes

- In the recipe editor, when adding an ingredient, users will first select a product. The UI will then present a dropdown with all available `ProductUnit`s for that product (e.g., "can 200g", "can 400g", "piece") plus the default option "gram".
- The shopping list interface will display units in their native form (e.g., "piece", "can") and convert to grams for totals where applicable.

## 4. Product Boundaries

**Out of Scope for MVP:**

- Units other than grams and custom weight-based units (e.g., volume units like "ml", "cup").
- Complex unit conversions or flexible unit displays in the UI.
- Advanced recommendations or optimizations for shopping list generation (e.g., packaging optimization).
- User interface for managing global `UnitType`s.

**Included in MVP:**

- Basic unit conversion for shopping lists and recipe ingredients.
- Definition of custom units per product, with the ability to select them in recipes.
- Simple UI components for unit management integrated into the existing product, recipe, and shopping list features.

## 5. User Stories

### US-001: Define Custom Units for a Product

**Title**: Define custom units for a product
**Description**: As a user, I want to define custom units for my products (e.g., a "piece" of chicken is 150g, a "can" of corn is 280g) so I can use them in recipes.
**Acceptance Criteria**:

- The user can select a product and define a new unit for it by selecting a `UnitType` (e.g., "piece") and providing its weight in grams.
- The system prevents creating two identical units for the same product (same `UnitType` and `grams_per_unit`).
- The user can set one unit as the default for "cooking" and another as the default for "shopping".
- The custom unit appears in the unit selection dropdown for that product in the recipe editor.

### US-002: Add Product with Custom Unit in Recipes

**Title**: Use custom units in recipes
**Description**: As a user, I want to use the custom units I've defined when adding ingredients to my recipes, so that I can measure them more naturally.
**Acceptance Criteria**:

- In the recipe editor, after selecting a product, the user can choose from a list of its defined units or grams.
- The user can define the quantity in the selected unit, including fractional values (e.g., "1.5 pieces").
- The system correctly calculates the total gram weight of the ingredient based on the quantity and the unit's conversion factor.

### US-003: See Custom Units on the Shopping List

**Title**: Use custom units in the shopping list
**Description**: As a user, I want to see products on my shopping list in their default shopping units (e.g., "cans", "pieces") because it's more intuitive for shopping.
**Acceptance Criteria**:

- The shopping list displays products using their default shopping unit if one is defined.
- The quantity is shown as a fractional value if the total gram amount is not a perfect multiple of the unit's weight (e.g., "2.5 pieces").
- The shopping list also shows the equivalent total weight in grams in parentheses (e.g., "2.5 pieces (375g)").

### US-004: Handle Missing Default Shopping Unit

**Title**: Handle missing default shopping unit
**Description**: As a user, if no custom shopping unit is defined for a product, I want the shopping list to default to grams so that the product is still usable.
**Acceptance Criteria**:

- If a product does not have a default shopping unit defined, the shopping list displays the product's total required quantity in grams.

### US-005: Migrate Existing Data to New System

**Title**: Migrate existing recipe data
**Description**: As a system, I want to migrate existing recipe data to the new unit system without data loss.
**Acceptance Criteria**:

- Existing recipe ingredients that were previously stored in grams are migrated to the new `RecipeIngredient` structure.
- The `unit_type_id` field for these ingredients is set to `null`, and `grams_per_unit` is set to `1.0`.
- The recipes remain fully functional, and the ingredient quantities are still accurate in grams.

## 6. Success Metrics

**Outcome Metrics:**

- Adoption rate of custom units: Percentage of new ingredients added to recipes using units other than grams.
- User satisfaction with unit flexibility (to be measured via user feedback).

**Operational Metrics:**

- Time to add a product with a custom unit in the system.
- Time taken to generate a shopping list with custom units.
