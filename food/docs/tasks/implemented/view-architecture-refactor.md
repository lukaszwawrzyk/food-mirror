# Refactor CookingSessionView Architecture

Refactor `CookingSessionView` and its data fetching logic to align with the Clean Architecture principles.
We will separate the data fetching, domain logic (pure), and view assembly.

## User Review Required

> [!IMPORTANT]
> This refactor introduces a **Pure Domain Service** (`CookingPlanDomainService`) separate from the Application Service.
> Please review the proposed structure and snippets below.

## Proposed Changes

### foodapp/features/cooking_plan

#### [NEW] [domain.py](file:///home/lukasz/code/monorepo/food/backend/src/foodapp/features/cooking_plan/domain.py)

Define the domain model for the cooking plan.

```python
from datetime import date
from decimal import Decimal
from typing import Optional
from foodapp.core.base_model import BaseModel
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipes.domain import Recipe, RecipeId

class CookingSession(BaseModel):
    date: date
    slot_id: MealSlotId
    recipe: Recipe
    portions: Decimal
    # Scaling logic is FRONTEND ONLY. Backend provides raw recipe and planned portions.
    
class CookingPlan(BaseModel):
    start_date: date
    end_date: date
    sessions: list[CookingSession]
```

#### [NEW] [domain_service.py](file:///home/lukasz/code/monorepo/food/backend/src/foodapp/features/cooking_plan/domain_service.py)

**Pure Domain Service**. No repositories, no side effects. Just logic.

```python
class CookingPlanDomainService:
    """
    Pure domain service for assembling the Cooking Plan.
    """
    def create_plan(
        self, 
        start_date: date, 
        end_date: date,
        eating_plan_entries: list[EatingPlanEntry],
        recipes: dict[RecipeId, Recipe],
        meal_slots: list[MealSlot]
    ) -> CookingPlan:
        # PURE LOGIC HERE:
        # 1. Filter entries by date range
        # 2. Group by recipe/date/slot
        # 3. Calculate portions
        # 4. Instantiate CookingSession objects
        # 5. Return CookingPlan
        pass
```

#### [NEW] [service.py](file:///home/lukasz/code/monorepo/food/backend/src/foodapp/features/cooking_plan/service.py)

**Application Service**. Orchestrates data fetching and calls the Domain Service.

```python
class CookingPlanService:
    def __init__(
        self, 
        eating_plan_repo: EatingPlanRepository,
        recipe_repo: RecipeRepository,
        meal_slot_repo: MealSlotRepository,
        domain_service: CookingPlanDomainService # Injected
    ):
        ...

    async def get_plan(self, start_date: date, end_date: date) -> CookingPlan:
        # 1. Fetch raw data from repositories
        entries = await self.eating_plan_repo.get_entries(...)
        recipes = await self.recipe_repo.get_recipes(...)
        slots = await self.meal_slot_repo.get_all()
        
        # 2. Delegate logic to Pure Domain Service
        return self.domain_service.create_plan(
            start_date=start_date,
            end_date=end_date,
            eating_plan_entries=entries,
            recipes=recipes,
            meal_slots=slots
        )
```

#### [NEW] [view_service.py](file:///home/lukasz/code/monorepo/food/backend/src/foodapp/features/cooking_plan/view_service.py)

View service to assemble `CookingSessionView`.

```python
class CookingPlanViewService:
    def __init__(
        self,
        service: CookingPlanService, # Uses Application Service
        recipe_view_service: RecipeViewService 
    ):
        ...

    async def get_cooking_plan_view(self, start_date: date, end_date: date) -> list[CookingSessionView]:
        # 1. Get domain plan
        plan = await self.service.get_plan(start_date, end_date)
        
        # 2. Extract RecipeIds from plan
        recipe_ids = [session.recipe.id for session in plan.sessions]
        
        # 3. Fetch RecipeViews
        recipe_views_map = await self.recipe_view_service.get_recipe_views(recipe_ids)
        
        # 4. Assemble CookingSessionView
        #    - Map domain session -> CookingSessionView
        #    - Attach RecipeView
        pass
```

#### [MODIFY] [views.py](file:///home/lukasz/code/monorepo/food/backend/src/foodapp/features/cooking_plan/views.py)

Update `CookingSessionView` to use structured views.

```python
from foodapp.features.recipes.views import RecipeView

class CookingSessionView(BaseModel):
    cook_date: date
    slot_id: MealSlotId | None
    total_portions: Decimal
    recipe: RecipeView # Nested RecipeView
```

### foodapp/features/recipes

#### [MODIFY] [views.py](file:///home/lukasz/code/monorepo/food/backend/src/foodapp/features/recipes/views.py)

Define `RecipeView` and `RecipeIngredientView`.

```python
class RecipeIngredientView(BaseModel):
    product: ProductView
    amount: ProductAmount

class RecipeView(BaseModel):
    id: RecipeId
    name: str
    ingredients: list[RecipeIngredientView]
    eat_fresh_only: bool
    overnight_cook: bool
    # ... other fields
```

#### [NEW] [view_service.py](file:///home/lukasz/code/monorepo/food/backend/src/foodapp/features/recipes/view_service.py)

Service to assemble `RecipeView`.

```python
class RecipeViewService:
    def __init__(self, recipe_repo: RecipeRepository, product_view_service: ProductViewService):
        ...
        
    async def get_recipe_views(self, recipe_ids: list[RecipeId]) -> dict[RecipeId, RecipeView]:
        # Fetch recipes, fetch products, assemble views
        pass
```

### frontend

#### [MODIFY] [CookingPlanPage.tsx](file:///home/lukasz/code/monorepo/food/frontend/src/features/cooking/CookingPlanPage.tsx)

-   Remove `useProductsByIds` call (products are now embedded in `RecipeView`).
-   Remove manual product mapping logic.
-   Pass `session` directly to `CookingSessionCard` (it will contain everything).

#### [MODIFY] [CookingSessionCard.tsx](file:///home/lukasz/code/monorepo/food/frontend/src/features/cooking/components/CookingSessionCard.tsx)

-   Update `CookingSessionCardProps` to remove `productsMap`.
-   Update data access to use nested `session.recipe` fields:
    -   `session.recipeName` -> `session.recipe.name`
    -   `session.ingredients` -> `session.recipe.ingredients`
    -   `session.eatFreshOnly` -> `session.recipe.eatFreshOnly`
    -   `session.overnightCook` -> `session.recipe.overnightCook`
-   Ingredient mapping: `ingredient.product` is now available directly, no need for lookup.

## Verification Plan

### Automated Tests
-   **Unit Tests**: Create unit tests for `CookingPlanDomainService` (pure logic, no mocks needed!).
-   **Integration Tests**: Update existing tests for `CookingSessionView` to use the new service stack.

### Manual Verification
-   Run the app and check the Cooking Plan page to ensure it still loads correctly.
