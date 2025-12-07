# Domain Design: Cooking Sessions & Cooking Plan Execution

## 1. Overview

This scope covers the flow from planned cooking tasks to recorded cooking sessions. `CookingPlan` produces computed `CookingTask` projections (not persisted). `CookingSession` persists the factual act of cooking (start/end, portions, durations) and remains editable. Future pantry deduction will use confirmed sessions in the same transaction (no events needed now). Ad-hoc/template-less cooking is disallowed.

---

## Feature: `cooking_plan` (computed tasks)

### 2.1. Overview

`CookingPlan` already defines a computed `CookingSession` (no id, no storage) that should be **renamed to `CookingTask`** while keeping the same shape. It is derived from plan entries/materialized recipes and used by UI/API to select what to start. No queries or views are needed for tasks.

### 2.2. Contents for `domain.py`

Existing shape to be renamed:

```python
# backend/src/foodapp/features/cooking_plan/domain.py
from datetime import date
from decimal import Decimal
from foodapp.core.base_model import BaseModel
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipes.domain import Recipe

class CookingTask(BaseModel):
    """Computed task derived from plan. VIEW MODEL (not persisted)."""
    cook_date: date
    slot_id: MealSlotId
    recipe: Recipe          # materialized recipe instance
    portions: Decimal

class CookingPlan(BaseModel):
    start_date: date
    end_date: date
    tasks: list[CookingTask]  # rename sessions -> tasks
```

Notes:

- No `CookingTaskId`.
- No `eating_plan_entry` link.
- Keep absolute imports per architecture rules.

---

## Feature: `cooking_sessions` (persisted execution facts)

### 2.1. Overview

`CookingSession` records the factual act of cooking a planned recipe. It keeps start/end, optional duration override, and portions. Sessions are retained and editable after confirmation. Abort deletes the in-progress session (no audit). Concurrency: only one in-progress session per (`date`, `meal_slot_id`, `recipe_id`) where `ended_at IS NULL`. Identification for start uses coordinates; confirm/abort accept coordinates or id. Ad-hoc/template-less sessions are not allowed. `recipe_template_id` may be denormalized for performance but commands do not accept it; service resolves via `recipe_id`.

### 2.2. Contents for `domain.py`

```python
# backend/src/foodapp/features/cooking_sessions/domain.py
from datetime import date, datetime
from decimal import Decimal
from pydantic import BaseModel, Field
from foodapp.features.recipes.domain import RecipeId, RecipeTemplateId
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.core.domain.value_objects import TypedUUID

class CookingSessionId(TypedUUID):
    """Identifier for CookingSession. VALUE OBJECT."""

class CookingSession(BaseModel):  # AGGREGATE ROOT
    id: CookingSessionId
    recipe_id: RecipeId                       # materialized recipe
    cook_date: date
    meal_slot_id: MealSlotId
    portions: Decimal | None = Field(default=None, max_digits=3, decimal_places=1)
    started_at: datetime | None = None
    ended_at: datetime | None = None
    duration_override_sec: int | None = None

    # --- Business Rules / Invariants ---
    # - No ad-hoc/template-less sessions: recipe_id required; template resolved internally.
    # - Only one in-progress session (ended_at IS NULL) per (cook_date, meal_slot_id, recipe_id).
    # - Derived state: in-progress if started and no end; confirmed if ended (even with override).
    # - Abort deletes the in-progress row (no audit trail kept).
    # - Effective duration = duration_override_sec or (ended_at - started_at).
    # - Portions can be provided at start; if missing, derived from plan defaults; may be adjusted on confirm.
```

### 2.3. Contents for `commands.py`

Introduce coordinates helper for disambiguation:

```python
# backend/src/foodapp/features/cooking_sessions/commands.py
from datetime import date, datetime
from decimal import Decimal
from pydantic import BaseModel, Field
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipes.domain import RecipeId
from foodapp.features.cooking_sessions.domain import CookingSessionId
from foodapp.core.domain.value_objects import TypedUUID

class CookingSessionCoords(BaseModel):
    """Coordinates to locate a session when id is not provided."""
    cook_date: date
    meal_slot_id: MealSlotId
    recipe_id: RecipeId | None = None  # optional disambiguation; service fails if ambiguous

class StartCookingSessionCommand(BaseModel):
    """Start cooking for a specific plan slot/template (coords only)."""
    coords: CookingSessionCoords
    portions: Decimal | None = Field(default=None, max_digits=3, decimal_places=1)
    started_at: datetime

class ConfirmCookingSessionCommand(BaseModel):
    """Stop and confirm cooking; set end time and optional duration override."""
    target: CookingSessionId | CookingSessionCoords
    ended_at: datetime
    duration_override_sec: int | None = None
    portions: Decimal | None = Field(default=None, max_digits=3, decimal_places=1)
    # Service must resolve recipe_template_id internally; commands never take it.

class AbortCookingSessionCommand(BaseModel):
    """Abort an in-progress cooking session (delete it)."""
    target: CookingSessionId | CookingSessionCoords
    # API/Request DTOs may expose separate fields (id or coords) for simplicity;
    # mapping layer composes the union `target` here.
```

### 2.4. Contents for `queries.py`

```python
# backend/src/foodapp/features/cooking_sessions/queries.py
from datetime import date
from pydantic import BaseModel
from foodapp.core.query_models import PaginationQuery
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipes.domain import RecipeTemplateId
from foodapp.features.cooking_sessions.commands import CookingSessionCoords

class GetCookingSessionByCoordsQuery(BaseModel):
    coords: CookingSessionCoords

class ListCookingSessionsQuery(BaseModel):
    recipe_template_id: RecipeTemplateId | None = None
    date_from: date | None = None
    date_to: date | None = None
    meal_slot_id: MealSlotId | None = None
    pagination: PaginationQuery | None = None
```

### 2.5. Contents for `views.py`

```python
# backend/src/foodapp/features/cooking_sessions/views.py
from datetime import datetime, date
from decimal import Decimal
from pydantic import BaseModel, Field
from foodapp.core.query_models import Paginated
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipes.views import RecipeView  # absolute import per rules
from foodapp.core.domain.value_objects import TypedUUID

class CookingSessionView(BaseModel):
    """Frontend-optimized view for sessions."""
    id: TypedUUID
    recipe: RecipeView
    cook_date: date
    meal_slot_id: MealSlotId
    portions: Decimal | None = Field(default=None, max_digits=3, decimal_places=1)
    started_at: datetime | None = None
    ended_at: datetime | None = None
    duration_override_sec: int | None = None
    effective_duration_sec: int | None = None  # computed in view layer
    in_progress: bool  # derived: started and no end

class PaginatedCookingSessions(Paginated[CookingSessionView]):
    """Paginated wrapper for sessions list."""
```

---

## Future Considerations / Pantry Integration

- Pantry deduction will occur in the same transaction on confirm, using `CookingSession` (portions + recipe linkage). No event bus needed now; can emit events later if desired.
- Sessions are retained and editable; stats recompute after edits/deletes. For performance, extend the `RecipeTemplateView` repository to include average duration (projection at SQL level).
- Concurrency enforced via unique active constraint (ended_at IS NULL) on (`cook_date`, `meal_slot_id`, `recipe_id`); UI/API must handle conflict errors.
- Ad-hoc/template-less cooking stays unsupported.
- If ever needed to mark “cooked without timing,” a future `is_confirmed` flag could be added; not required now.
- Abort deletes the in-progress session—no audit history kept by design.
