# Eating Plan API Unification - Implementation Plan

## Goal
Unify meal addition endpoints to use a single `source: Union[RecipeTemplateId, AdHocRecipe]` pattern, simplifying the API and making ad-hoc recipes first-class citizens with proper slot assignment support.

## Current State Analysis

**Commands to unify:**
1. `AddMealFromTemplateCommand` - Single slot + multiple dates + custom portions + NO LinkInfo
2. `AddAdHocMealCommand` - Single slot + multiple dates + custom portions + NO LinkInfo
3. `BulkPutFromTemplateCommand` - Multiple cells + user list + LinkInfo

**Commands to update:**
4. `AutoPlaceFromTemplateCommand` - needs to support both sources and use `participants` instead of `user_ids`

**Key Insight:** `ParticipantPortion` already supports both use cases:
- `portion: Optional[Decimal]` - if None, uses `default_portion` from command
- This means we can ALWAYS use `participants: list[ParticipantPortion]` instead of `user_ids: list[UserId]`

## Unified Backend Design

### 1. Domain Layer (`domain.py`)

**Add new recipe source types:**
```python
class RecipeSourceFromTemplate(BaseModel):
    """Recipe created from a template."""
    template_id: RecipeTemplateId

class RecipeSourceAdHoc(BaseModel):
    """Recipe created ad-hoc (not from template)."""
    name: str = Field(min_length=1)
    notes: str | None = None
    ingredients: list[RecipeIngredient]
    allowed_slot_ids: list[MealSlotId] = Field(default_factory=list)
```

### 2. Commands Layer (`commands.py`)

**Add unified command (replaces 3 existing):**
```python
class AddMealsCommand(BaseModel):
    """
    Unified command for adding meals to the eating plan.
    Supports:
    - Template or ad-hoc recipes
    - Single or multiple cells
    - Participants with optional custom portions
    - Recipe linking strategies via LinkInfo
    """
    source: RecipeSourceFromTemplate | RecipeSourceAdHoc
    cells: list[CellCoord]
    participants: list[ParticipantPortion]
    default_portion: Decimal = Field(default=Decimal("1.00"))
    link_info: LinkInfo
```

**Update auto-place command:**
```python
class AutoPlaceCommand(BaseModel):  # renamed from AutoPlaceFromTemplateCommand
    """
    Auto-place meals in first free compatible slot.
    Gets allowed_slot_ids from source (template.allowed_slot_ids or ad_hoc.allowed_slot_ids).
    """
    source: RecipeSourceFromTemplate | RecipeSourceAdHoc
    participants: list[ParticipantPortion]  # CHANGED from user_ids
    default_portion: Decimal = Field(default=Decimal("1.00"))
    link_info: LinkInfo
    # REMOVED: allowed_slot_ids (get from source instead)
```

### 3. Service Layer (`service.py`)

**Add unified service method:**
```python
async def add_meals(self, cmd: AddMealsCommand) -> list[EatingPlanEntry]:
    """
    Unified method for adding meals from template or ad-hoc recipe.
    Handles recipe resolution, cell replacement, and entry creation.
    """
    # 1. Resolve recipe based on source type and LinkInfo
    recipe = await self._resolve_recipe_from_source(cmd.source, cmd.link_info)

    # 2. For each cell, replace existing entries and create new ones
    all_entries: list[EatingPlanEntry] = []
    user_ids = [p.user_id for p in cmd.participants]

    for cell in cmd.cells:
        # Delete existing entries in this cell for specified users (replace semantics)
        await self._eating_plan_repo.delete_entries_for_users_in_cell(
            cell, user_ids
        )

        # Create new entries for participants
        entries = await self._create_entries_for_participants(
            cmd.participants,
            cell.date,
            cell.slot_id,
            recipe.id,
            cmd.default_portion,
        )
        all_entries.extend(entries)

    return all_entries
```

**Add recipe resolution helper:**
```python
async def _resolve_recipe_from_source(
    self,
    source: RecipeSourceFromTemplate | RecipeSourceAdHoc,
    link_info: LinkInfo
) -> Recipe:
    """
    Resolve recipe from source based on LinkInfo strategy.
    - FROM_TEMPLATE: Use existing template logic (_find_or_create_recipe_for_template)
    - AD_HOC: Always create new recipe (ad-hoc recipes don't link)
    """
    if isinstance(source, RecipeSourceFromTemplate):
        # Use existing template resolution logic with LinkInfo
        return await self._find_or_create_recipe_for_template(
            source.template_id, link_info
        )
    else:  # RecipeSourceAdHoc
        # Ad-hoc recipes: always create new (LinkInfo ignored for ad-hoc)
        return await self._create_recipe_from_ad_hoc(source)

async def _create_recipe_from_ad_hoc(self, source: RecipeSourceAdHoc) -> Recipe:
    """Create a new recipe from ad-hoc source data."""
    recipe = Recipe(
        id=RecipeId(),
        source_template_id=None,  # ad-hoc = no template
        name=source.name,
        notes=source.notes,
        ingredients=[
            RecipeIngredient(
                product_id=ing.product_id,
                mass=Mass(grams=ing.mass.grams)
            )
            for ing in source.ingredients
        ],
    )
    return await self._recipes_service.create_recipe(recipe)
```

**Update auto-place method:**
```python
async def auto_place(self, cmd: AutoPlaceCommand) -> list[EatingPlanEntry]:
    """
    Find first free compatible cell and place meal there.
    Gets allowed_slot_ids from the source.
    """
    # 1. Get allowed_slot_ids from source
    allowed_slot_ids = await self._get_allowed_slot_ids_from_source(cmd.source)

    # 2. Find first free cell
    current_date = cmd.link_info.start
    while current_date <= cmd.link_info.end:
        for slot_id in allowed_slot_ids:
            cell = CellCoord(date=current_date, slot_id=slot_id)
            user_ids = [p.user_id for p in cmd.participants]

            is_occupied = await self._is_cell_occupied_by_users(cell, user_ids)
            if not is_occupied:
                # Found first free compatible cell - use unified add_meals
                return await self.add_meals(
                    AddMealsCommand(
                        source=cmd.source,
                        cells=[cell],
                        participants=cmd.participants,
                        default_portion=cmd.default_portion,
                        link_info=cmd.link_info,
                    )
                )

        current_date = date.fromordinal(current_date.toordinal() + 1)

    raise NoFreeSlotError()

async def _get_allowed_slot_ids_from_source(
    self,
    source: RecipeSourceFromTemplate | RecipeSourceAdHoc
) -> list[MealSlotId]:
    """Extract allowed_slot_ids from source."""
    if isinstance(source, RecipeSourceFromTemplate):
        template = await self._recipe_templates_repo.get_by_id(source.template_id)
        if template is None:
            raise RecipeTemplateNotFoundError()
        return template.allowed_slot_ids
    else:  # RecipeSourceAdHoc
        return source.allowed_slot_ids
```

**Keep old methods as deprecated wrappers:**
```python
async def add_meal_from_recipe_template(
    self, cmd: AddMealFromTemplateCommand
) -> list[EatingPlanEntry]:
    """DEPRECATED: Use add_meals() instead."""
    cells = [CellCoord(date=d, slot_id=cmd.slot_id) for d in cmd.dates]
    return await self.add_meals(
        AddMealsCommand(
            source=RecipeSourceFromTemplate(template_id=cmd.template_id),
            cells=cells,
            participants=cmd.participants,
            default_portion=cmd.default_portion,
            link_info=LinkInfo(
                mode=LinkMode.INDEPENDENT,
                start=min(cmd.dates),
                end=max(cmd.dates),
            ),
        )
    )

async def add_meal_with_ad_hoc_recipe(
    self, cmd: AddAdHocMealCommand
) -> list[EatingPlanEntry]:
    """DEPRECATED: Use add_meals() instead."""
    cells = [CellCoord(date=d, slot_id=cmd.slot_id) for d in cmd.dates]
    return await self.add_meals(
        AddMealsCommand(
            source=RecipeSourceAdHoc(
                name=cmd.name,
                notes=cmd.notes,
                ingredients=cmd.ingredients,
                allowed_slot_ids=[],
            ),
            cells=cells,
            participants=cmd.participants,
            default_portion=cmd.default_portion,
            link_info=LinkInfo(
                mode=LinkMode.INDEPENDENT,
                start=min(cmd.dates),
                end=max(cmd.dates),
            ),
        )
    )

async def bulk_put_from_template(
    self, cmd: BulkPutFromTemplateCommand
) -> list[EatingPlanEntry]:
    """DEPRECATED: Use add_meals() instead."""
    participants = [ParticipantPortion(user_id=uid) for uid in cmd.user_ids]
    return await self.add_meals(
        AddMealsCommand(
            source=RecipeSourceFromTemplate(template_id=cmd.template_id),
            cells=cmd.cells,
            participants=participants,
            default_portion=cmd.default_portion,
            link_info=cmd.link_info,
        )
    )
```

### 4. DTOs Layer (`dtos.py`)

**Add unified request DTOs:**
```python
class AddMealsRequest(BaseModel):
    """
    Unified request for adding meals to eating plan.
    Replaces: AddMealFromTemplateRequest, AddAdHocMealRequest, BulkPutFromTemplateRequest.
    """
    source: RecipeSourceFromTemplate | RecipeSourceAdHoc
    cells: list[CellCoord]
    participants: list[ParticipantPortion]
    default_portion: Decimal = Field(default=Decimal("1.00"))
    link_info: LinkInfo

    def to_command(self) -> AddMealsCommand:
        return AddMealsCommand(**self.model_dump())

class AutoPlaceRequest(BaseModel):
    """
    Request for auto-placing meals.
    Replaces: AutoPlaceFromTemplateRequest.
    """
    source: RecipeSourceFromTemplate | RecipeSourceAdHoc
    participants: list[ParticipantPortion]
    default_portion: Decimal = Field(default=Decimal("1.00"))
    link_info: LinkInfo

    def to_command(self) -> AutoPlaceCommand:
        return AutoPlaceCommand(**self.model_dump())
```

### 5. API Layer (`api.py`)

**Add new unified endpoints:**
```python
@router.post("/meals", response_model=list[EatingPlanEntry], status_code=HttpStatus.CREATED)
async def add_meals(
    request: AddMealsRequest,
    api: EatingPlanApi = Depends(get_eating_plan_api),
) -> list[EatingPlanEntry]:
    """
    Unified endpoint for adding meals from template or ad-hoc recipe.

    Supports:
    - Single or multiple cells
    - Custom portions per participant
    - Recipe linking strategies (AUTO/LINKED/INDEPENDENT)

    Replaces: /from-template, /ad-hoc, /bulk-put-from-template
    """
    return await api.service.add_meals(request.to_command())

@router.post("/auto-place", response_model=list[EatingPlanEntry], status_code=HttpStatus.CREATED)
async def auto_place(
    request: AutoPlaceRequest,
    api: EatingPlanApi = Depends(get_eating_plan_api),
) -> list[EatingPlanEntry]:
    """
    Auto-place meals in first free compatible slot.

    Uses allowed_slot_ids from:
    - Template (for RecipeSourceFromTemplate)
    - Ad-hoc recipe definition (for RecipeSourceAdHoc)

    Replaces: /auto-place-from-template
    """
    return await api.service.auto_place(request.to_command())
```

**Keep old endpoints (deprecated):**
```python
@router.post("/from-template", response_model=list[EatingPlanEntry], status_code=HttpStatus.CREATED, deprecated=True)
@router.post("/ad-hoc", response_model=list[EatingPlanEntry], status_code=HttpStatus.CREATED, deprecated=True)
@router.post("/bulk-put-from-template", response_model=list[EatingPlanEntry], status_code=HttpStatus.CREATED, deprecated=True)
@router.post("/auto-place-from-template", response_model=list[EatingPlanEntry], status_code=HttpStatus.CREATED, deprecated=True)
```

### 6. Tests

Update and add comprehensive tests for:
- Unified `/meals` endpoint with template source
- Unified `/meals` endpoint with ad-hoc source (including allowed_slot_ids)
- `/auto-place` with template source
- `/auto-place` with ad-hoc source respecting allowed_slot_ids
- Custom portions with unified endpoint
- LinkInfo modes (AUTO/LINKED/INDEPENDENT)

## Frontend Refactoring

### 1. Regenerate OpenAPI Client
```bash
./frontend/update_openapi_client.sh
```

### 2. Create Unified Service Layer
File: `frontend/src/features/planner/services/meals.api.ts`

### 3. Create New Hooks
- `hooks/useAddMeals.ts`
- `hooks/useAutoPlace.ts`

### 4. Update Components
- `UnifiedMealEditor.tsx` - Add `allowedSlotIds` field for ad-hoc recipes
- `PlannerPage.tsx` - Use new unified mutations
- `RecipeTemplateLibraryPanel.tsx` - Update callbacks
- `AdHocTile.tsx` - Add auto-place support

## Migration Strategy

### Phase 1: Backend (Non-breaking) ✅ COMPLETED
1. ✅ Add new domain types: `RecipeSourceFromTemplate`, `RecipeSourceAdHoc`
2. ✅ Add new commands: `AddMealsCommand`, `AutoPlaceCommand`
3. ✅ Add new service methods: `add_meals()`, `auto_place()` with helpers
4. ✅ Add new DTOs: `AddMealsRequest`, `AutoPlaceRequest`
5. ✅ Add new API endpoints: `POST /meals`, `POST /auto-place`
6. ✅ Keep old endpoints (deprecated wrappers)
7. ✅ All existing tests pass (backward compatibility confirmed)
8. ✅ Validation: `bazel test //food/backend/...` and `./check.sh --no-docker`

### Phase 2: Frontend (TODO)
1. Regenerate OpenAPI client
2. Create new service functions
3. Create new hooks
4. Update components
5. Test in UI
6. Mark old code as deprecated

### Phase 3: Validation (TODO)
Run: `./check.sh --detailed`

### Phase 4: Cleanup (Optional - Breaking)
1. Remove deprecated backend endpoints
2. Remove deprecated frontend code
3. Update documentation

## Files to Modify

### Backend
- `backend/src/foodapp/features/eating_plan/domain.py`
- `backend/src/foodapp/features/eating_plan/commands.py`
- `backend/src/foodapp/features/eating_plan/service.py`
- `backend/src/foodapp/features/eating_plan/dtos.py`
- `backend/src/foodapp/features/eating_plan/api.py`
- `backend/tests/api/eating_plan/test_eating_plan_collaborative_workflows.py`
- `backend/tests/api/eating_plan/test_eating_plan_dnd_operations.py`

### Frontend
- `frontend/src/features/planner/services/meals.api.ts` (NEW)
- `frontend/src/features/planner/hooks/useAddMeals.ts` (NEW)
- `frontend/src/features/planner/hooks/useAutoPlace.ts` (NEW)
- `frontend/src/features/planner/view/components/UnifiedMealEditor.tsx`
- `frontend/src/features/planner/view/PlannerPage.tsx`
- `frontend/src/features/planner/view/components/RecipeTemplateLibraryPanel.tsx`
- `frontend/src/features/planner/view/components/AdHocTile.tsx`
