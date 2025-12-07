from __future__ import annotations

# gazelle:include_dep //food/backend/tests:conftest
from datetime import date, timedelta
from decimal import Decimal

import pytest
from foodapp.core.errors.error_response import ErrorResponse
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.eating_plan.domain import (
    CellCoord,
    CellPlacement,
    EatingPlanEntry,
    LinkInfo,
    LinkMode,
    ParticipantPortion,
    RecipeContent,
    RecipeSourceAdHoc,
    RecipeSourceFromTemplate,
    TileIdentifier,
)
from foodapp.features.eating_plan_integration.dtos import (
    AddMealsRequest,
    CopyTileRequest,
    MoveTileRequest,
    SwapTilesRequest,
)
from foodapp.features.eating_plan_integration.views import EatingPlanView
from foodapp.features.meal_slots.domain import MealSlot
from foodapp.features.products.domain import Nutrients, Product
from foodapp.features.products.dtos import CreateProductRequest
from foodapp.features.recipe_template_integration.dtos import CreateRecipeTemplateRequest
from foodapp.features.recipe_template_integration.views import RecipeTemplateDetailView
from foodapp.features.recipe_templates.domain import RecipeTemplateIngredient
from foodapp.features.recipes.domain import RecipeIngredient
from foodapp.features.recipes.dtos import EditRecipeRequest
from foodapp.features.recipes.views import RecipeView
from foodapp.features.units.domain import ProductAmount
from foodapp.features.users.dtos import RegisterRequest, UserView
from framework.api_client import ApiClient


@pytest.mark.asyncio
async def test_eating_plan_dnd_operations(rest: ApiClient, unauth_rest: ApiClient):
    """
    Comprehensive test covering drag-and-drop and grid manipulation operations including:
    - Move operations to empty cells and error handling for occupied cells
    - Swap operations between occupied cells and error handling for empty cells
    - Copy operations with linked and independent modes
    - Interactions with split meals (move, swap, copy on split cells)
    - Ambiguity errors when operating on cells with multiple meal groups
    - Recipe isolation verification after independent copies
    """
    # ==================== SETUP: Create test data ====================

    # Create products
    chicken_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Chicken",
            nutrients=Nutrients(kcal=165, protein=Decimal("31.0"), fat=Decimal("3.6"), carbs=Decimal("0.0")),
        ),
    )
    chicken_resp.assert_status_code(HttpStatus.CREATED)
    chicken = chicken_resp.entity(Product)

    salad_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Salad",
            nutrients=Nutrients(kcal=15, protein=Decimal("1.5"), fat=Decimal("0.2"), carbs=Decimal("2.9")),
        ),
    )
    salad_resp.assert_status_code(HttpStatus.CREATED)
    salad = salad_resp.entity(Product)

    # Fetch meal slots
    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    assert len(slots) > 0
    dinner_slot = next(s for s in slots if s.name.lower() == "dinner")

    # Create recipe templates
    t1_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Chicken Bowl",
            notes="Dinner template",
            allowed_slot_ids=[dinner_slot.id],
            ingredients=[
                RecipeTemplateIngredient(product_id=chicken.id, amount=ProductAmount.of_grams(200)),
            ],
        ),
    )
    t1_resp.assert_status_code(HttpStatus.CREATED)
    t1 = t1_resp.entity(RecipeTemplateDetailView)

    t2_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Salad Bowl",
            notes="Dinner template",
            allowed_slot_ids=[dinner_slot.id],
            ingredients=[
                RecipeTemplateIngredient(product_id=salad.id, amount=ProductAmount.of_grams(300)),
            ],
        ),
    )
    t2_resp.assert_status_code(HttpStatus.CREATED)
    t2 = t2_resp.entity(RecipeTemplateDetailView)

    # Register additional user
    user2_resp = await unauth_rest.post(
        "/auth/register",
        RegisterRequest(email="user2@example.com", password="TestPass123!", display_name="User Two"),
    )
    user2_resp.assert_status_code(HttpStatus.CREATED)

    # Get all users
    users_resp = await rest.get("/users")
    users_resp.assert_status_code(HttpStatus.OK)
    users = users_resp.entity_list(UserView)
    assert len(users) == 2
    user_ids = [u.id for u in users]

    # Define test week
    monday = date.today()
    tuesday = monday + timedelta(days=1)
    wednesday = monday + timedelta(days=2)
    thursday = monday + timedelta(days=3)
    friday = monday + timedelta(days=4)
    saturday = monday + timedelta(days=5)
    sunday = monday + timedelta(days=6)

    week_link_info = LinkInfo(mode=LinkMode.AUTO, start=monday, end=sunday)

    # Populate the grid: Add T1 to Monday/Dinner for both users (shared meal)
    monday_add_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=t1.template_id),
            placement=CellPlacement(cells=[CellCoord(date=monday, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=uid) for uid in user_ids],
            default_portion=Decimal("1.0"),
            link_info=week_link_info,
        ),
    )
    monday_add_resp.assert_status_code(HttpStatus.CREATED)
    monday_entries = monday_add_resp.entity_list(EatingPlanEntry)
    assert len(monday_entries) == 2
    r1 = monday_entries[0].recipe_id
    assert all(e.recipe_id == r1 for e in monday_entries)

    # Add T2 to Wednesday/Dinner for User1 only
    wednesday_add_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=t2.template_id),
            placement=CellPlacement(cells=[CellCoord(date=wednesday, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=user_ids[0])],
            default_portion=Decimal("1.0"),
            link_info=week_link_info,
        ),
    )
    wednesday_add_resp.assert_status_code(HttpStatus.CREATED)
    wednesday_entries = wednesday_add_resp.entity_list(EatingPlanEntry)
    assert len(wednesday_entries) == 1
    r2 = wednesday_entries[0].recipe_id

    # ==================== PHASE 1: Basic Move, Swap, and Copy Operations ====================

    # 1. Move to Empty Cell: Move R2 from Wednesday/Dinner to Thursday/Dinner
    move_resp = await rest.post(
        "/eating-plan/move",
        MoveTileRequest(
            source_tile=TileIdentifier(
                cell=CellCoord(date=wednesday, slot_id=dinner_slot.id),
                recipe_id=r2,
            ),
            target_cell=CellCoord(date=thursday, slot_id=dinner_slot.id),
        ),
    )
    move_resp.assert_status_code(HttpStatus.OK)
    move_entries = move_resp.entity_list(EatingPlanEntry)
    assert len(move_entries) == 1
    assert move_entries[0].date == thursday
    assert move_entries[0].recipe_id == r2

    # Verify Wednesday is now empty
    plan_after_move = await rest.get(f"/eating-plan?from_date={wednesday}&to_date={wednesday}")
    plan_after_move.assert_status_code(HttpStatus.OK)
    plan_move_data = plan_after_move.entity(EatingPlanView)
    wednesday_view = plan_move_data.days[0]
    wednesday_dinner = next((s for s in wednesday_view.slots if s.slot_id == dinner_slot.id), None)
    if wednesday_dinner:
        assert len(wednesday_dinner.meals) == 0

    # 2. Move to Occupied Cell (Error): Attempt to move R2 from Thursday to occupied Monday
    move_occupied_resp = await rest.post(
        "/eating-plan/move",
        MoveTileRequest(
            source_tile=TileIdentifier(
                cell=CellCoord(date=thursday, slot_id=dinner_slot.id),
                recipe_id=r2,
            ),
            target_cell=CellCoord(date=monday, slot_id=dinner_slot.id),
        ),
    )
    move_occupied_resp.assert_status_code(HttpStatus.CONFLICT)
    assert move_occupied_resp.entity(ErrorResponse).error.message_key == "eating_plan.cell_occupied"

    # 3. Swap Two Cells: Swap Monday/Dinner (R1) with Thursday/Dinner (R2)
    swap_resp = await rest.post(
        "/eating-plan/swap",
        SwapTilesRequest(
            source_tile=TileIdentifier(
                cell=CellCoord(date=monday, slot_id=dinner_slot.id),
                recipe_id=r1,
            ),
            target_cell=CellCoord(date=thursday, slot_id=dinner_slot.id),
        ),
    )
    swap_resp.assert_status_code(HttpStatus.OK)
    swap_result = swap_resp.json()
    assert "a" in swap_result and "b" in swap_result
    entries_a = [EatingPlanEntry(**e) for e in swap_result["a"]]
    entries_b = [EatingPlanEntry(**e) for e in swap_result["b"]]
    # Monday should now have R2, Thursday should have R1
    assert all(e.date == monday and e.recipe_id == r2 for e in entries_a)
    assert all(e.date == thursday and e.recipe_id == r1 for e in entries_b)

    # Verify swap in planner view
    plan_after_swap = await rest.get(f"/eating-plan?from_date={monday}&to_date={thursday}")
    plan_after_swap.assert_status_code(HttpStatus.OK)
    plan_swap_data = plan_after_swap.entity(EatingPlanView)
    monday_after_swap = next(d for d in plan_swap_data.days if d.date == monday)
    monday_dinner_swap = next(s for s in monday_after_swap.slots if s.slot_id == dinner_slot.id)
    assert len(monday_dinner_swap.meals) == 1
    assert monday_dinner_swap.meals[0].recipe.id == r2

    thursday_after_swap = next(d for d in plan_swap_data.days if d.date == thursday)
    thursday_dinner_swap = next(s for s in thursday_after_swap.slots if s.slot_id == dinner_slot.id)
    assert len(thursday_dinner_swap.meals) == 1
    assert thursday_dinner_swap.meals[0].recipe.id == r1

    # 4. Copy (Linked): Copy R1 from Thursday/Dinner to Friday/Dinner (emulating ALT key)
    copy_linked_resp = await rest.post(
        "/eating-plan/copy",
        CopyTileRequest(
            source_tile=TileIdentifier(
                cell=CellCoord(date=thursday, slot_id=dinner_slot.id),
                recipe_id=r1,
            ),
            target_cell=CellCoord(date=friday, slot_id=dinner_slot.id),
            link_info=LinkInfo(mode=LinkMode.LINKED, start=monday, end=sunday),
        ),
    )
    copy_linked_resp.assert_status_code(HttpStatus.CREATED)
    copy_linked_entries = copy_linked_resp.entity_list(EatingPlanEntry)
    assert len(copy_linked_entries) == 2  # Both users
    assert all(e.recipe_id == r1 for e in copy_linked_entries)  # Reused R1

    # 5. Copy (Independent): Copy R1 from Friday/Dinner to Saturday/Dinner (emulating CTRL key)
    copy_independent_resp = await rest.post(
        "/eating-plan/copy",
        CopyTileRequest(
            source_tile=TileIdentifier(
                cell=CellCoord(date=friday, slot_id=dinner_slot.id),
                recipe_id=r1,
            ),
            target_cell=CellCoord(date=saturday, slot_id=dinner_slot.id),
            link_info=LinkInfo(mode=LinkMode.INDEPENDENT, start=monday, end=sunday),
        ),
    )
    copy_independent_resp.assert_status_code(HttpStatus.CREATED)
    copy_independent_entries = copy_independent_resp.entity_list(EatingPlanEntry)
    assert len(copy_independent_entries) == 2  # Both users
    r3 = copy_independent_entries[0].recipe_id
    assert r3 != r1  # New independent recipe
    assert all(e.recipe_id == r3 for e in copy_independent_entries)

    # 6. Verify Isolation: Edit R1 and ensure R3 is not affected
    edit_r1_resp = await rest.patch(
        f"/recipes/{r1}",
        EditRecipeRequest(
            name="Updated Chicken Bowl",
            ingredients=[
                RecipeIngredient(product_id=chicken.id, amount=ProductAmount.of_grams(250)),  # Changed amount
            ],
        ),
    )
    edit_r1_resp.assert_status_code(HttpStatus.OK)
    edited_r1 = edit_r1_resp.entity(RecipeView)
    assert edited_r1.name == "Updated Chicken Bowl"

    # Verify R3 is unchanged
    get_r3_resp = await rest.get(f"/recipes/{r3}")
    get_r3_resp.assert_status_code(HttpStatus.OK)
    r3_recipe = get_r3_resp.entity(RecipeView)
    assert r3_recipe.name == "Chicken Bowl"  # Original name
    assert r3_recipe.ingredients[0].amount.to_grams() == Decimal("200")  # Original amount

    # Verify in planner view
    plan_after_edit = await rest.get(f"/eating-plan?from_date={thursday}&to_date={saturday}")
    plan_after_edit.assert_status_code(HttpStatus.OK)
    plan_edit_data = plan_after_edit.entity(EatingPlanView)

    thursday_edited = next(d for d in plan_edit_data.days if d.date == thursday)
    thursday_dinner_edited = next(s for s in thursday_edited.slots if s.slot_id == dinner_slot.id)
    assert thursday_dinner_edited.meals[0].recipe.name == "Updated Chicken Bowl"

    friday_edited = next(d for d in plan_edit_data.days if d.date == friday)
    friday_dinner_edited = next(s for s in friday_edited.slots if s.slot_id == dinner_slot.id)
    assert friday_dinner_edited.meals[0].recipe.name == "Updated Chicken Bowl"

    saturday_edited = next(d for d in plan_edit_data.days if d.date == saturday)
    saturday_dinner_edited = next(s for s in saturday_edited.slots if s.slot_id == dinner_slot.id)
    assert saturday_dinner_edited.meals[0].recipe.name == "Chicken Bowl"  # Independent copy

    # 7. Linked Copy with Ad-Hoc Recipe: Reuse existing recipe when no template source exists
    ad_hoc_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceAdHoc(
                recipe_content=RecipeContent(
                    name="Ad Hoc Dinner",
                    notes=None,
                    ingredients=[
                        RecipeIngredient(product_id=salad.id, amount=ProductAmount.of_grams(180)),
                    ],
                    allowed_slot_ids=[],
                )
            ),
            placement=CellPlacement(cells=[CellCoord(date=sunday, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=uid) for uid in user_ids],
            default_portion=Decimal("1.0"),
            link_info=LinkInfo(mode=LinkMode.INDEPENDENT, start=sunday, end=sunday),
        ),
    )
    ad_hoc_resp.assert_status_code(HttpStatus.CREATED)
    ad_hoc_entries = ad_hoc_resp.entity_list(EatingPlanEntry)
    assert len(ad_hoc_entries) == 2
    ad_hoc_recipe_id = ad_hoc_entries[0].recipe_id
    assert all(entry.recipe_id == ad_hoc_recipe_id for entry in ad_hoc_entries)

    ad_hoc_target_date = sunday + timedelta(days=7)
    ad_hoc_linked_copy_resp = await rest.post(
        "/eating-plan/copy",
        CopyTileRequest(
            source_tile=TileIdentifier(
                cell=CellCoord(date=sunday, slot_id=dinner_slot.id),
                recipe_id=ad_hoc_recipe_id,
            ),
            target_cell=CellCoord(date=ad_hoc_target_date, slot_id=dinner_slot.id),
            link_info=LinkInfo(mode=LinkMode.LINKED, start=ad_hoc_target_date, end=ad_hoc_target_date),
        ),
    )
    ad_hoc_linked_copy_resp.assert_status_code(HttpStatus.CREATED)
    ad_hoc_linked_entries = ad_hoc_linked_copy_resp.entity_list(EatingPlanEntry)
    assert len(ad_hoc_linked_entries) == 2
    assert all(entry.recipe_id == ad_hoc_recipe_id for entry in ad_hoc_linked_entries)

    # ==================== PHASE 2: Interactions with Split Meals ====================

    # 1. Setup Split Meal: Split the meal on Thursday/Dinner (R1) for User2
    # First, get the entry_id for User2 on Thursday
    plan_thursday = await rest.get(f"/eating-plan?from_date={thursday}&to_date={thursday}")
    plan_thursday.assert_status_code(HttpStatus.OK)
    thursday_plan = plan_thursday.entity(EatingPlanView)
    thursday_day = thursday_plan.days[0]
    thursday_dinner_meals = next(s for s in thursday_day.slots if s.slot_id == dinner_slot.id)
    thursday_meal = thursday_dinner_meals.meals[0]
    user2_participant = next(p for p in thursday_meal.participants if p.user_id == user_ids[1])
    entry_id_user2 = user2_participant.entry_id

    split_resp = await rest.post(f"/eating-plan/entries/{entry_id_user2}/split")
    split_resp.assert_status_code(HttpStatus.OK)
    split_entry = split_resp.entity(EatingPlanEntry)
    r4 = split_entry.recipe_id
    assert r4 != r1  # New recipe for split

    # Verify Thursday now has two meal groups
    plan_after_split = await rest.get(f"/eating-plan?from_date={thursday}&to_date={thursday}")
    plan_after_split.assert_status_code(HttpStatus.OK)
    thursday_split_plan = plan_after_split.entity(EatingPlanView)
    thursday_split_day = thursday_split_plan.days[0]
    thursday_split_dinner = next(s for s in thursday_split_day.slots if s.slot_id == dinner_slot.id)
    assert len(thursday_split_dinner.meals) == 2  # R1 and R4

    # 2. Ambiguous Swap (Error): Attempt to swap Thursday/Dinner without specifying recipe_id
    ambiguous_swap_resp = await rest.post(
        "/eating-plan/swap",
        SwapTilesRequest(
            source_tile=TileIdentifier(
                cell=CellCoord(date=thursday, slot_id=dinner_slot.id),
                recipe_id=None,  # Ambiguous
            ),
            target_cell=CellCoord(date=monday, slot_id=dinner_slot.id),
        ),
    )
    ambiguous_swap_resp.assert_status_code(HttpStatus.BAD_REQUEST)
    assert ambiguous_swap_resp.entity(ErrorResponse).error.message_key == "eating_plan.tile_ambiguous"

    # 3. Specific Swap with Split Meal: Swap only User1's meal (R1) from Thursday with Monday (R2)
    # Thursday has: R1 (User1) and R4 (User2)
    # Monday has: R2 (User1 only)
    # After swap: Thursday should have R2 (User1) and R4 (User2), Monday should have R1 (User1 only)
    specific_swap_resp = await rest.post(
        "/eating-plan/swap",
        SwapTilesRequest(
            source_tile=TileIdentifier(
                cell=CellCoord(date=thursday, slot_id=dinner_slot.id),
                recipe_id=r1,
            ),
            target_cell=CellCoord(date=monday, slot_id=dinner_slot.id),
        ),
    )
    specific_swap_resp.assert_status_code(HttpStatus.OK)
    specific_swap_result = specific_swap_resp.json()
    specific_entries_a = [EatingPlanEntry(**e) for e in specific_swap_result["a"]]
    specific_entries_b = [EatingPlanEntry(**e) for e in specific_swap_result["b"]]

    # Entries_a: what's now at Thursday (from Monday) - should be User1 with R2
    # Entries_b: what's now at Monday (from Thursday) - should be User1 with R1
    assert all(e.date == thursday and e.recipe_id == r2 for e in specific_entries_a)
    assert len(specific_entries_a) == 1  # Only User1
    assert all(e.date == monday and e.recipe_id == r1 for e in specific_entries_b)
    assert len(specific_entries_b) == 1  # Only User1

    # Verify Thursday still has R4 for User2
    plan_after_specific_swap = await rest.get(f"/eating-plan?from_date={thursday}&to_date={thursday}")
    plan_after_specific_swap.assert_status_code(HttpStatus.OK)
    thursday_specific_plan = plan_after_specific_swap.entity(EatingPlanView)
    thursday_specific_day = thursday_specific_plan.days[0]
    thursday_specific_dinner = next(s for s in thursday_specific_day.slots if s.slot_id == dinner_slot.id)
    assert len(thursday_specific_dinner.meals) == 2
    meal_r2 = next((m for m in thursday_specific_dinner.meals if m.recipe.id == r2), None)
    meal_r4 = next((m for m in thursday_specific_dinner.meals if m.recipe.id == r4), None)
    assert meal_r2 is not None
    assert meal_r4 is not None

    # 4. Specific Move of Split Meal: Move User2's split meal (R4) from Thursday to Tuesday
    move_split_resp = await rest.post(
        "/eating-plan/move",
        MoveTileRequest(
            source_tile=TileIdentifier(
                cell=CellCoord(date=thursday, slot_id=dinner_slot.id),
                recipe_id=r4,
            ),
            target_cell=CellCoord(date=wednesday, slot_id=dinner_slot.id),
        ),
    )
    move_split_resp.assert_status_code(HttpStatus.OK)
    move_split_entries = move_split_resp.entity_list(EatingPlanEntry)
    assert len(move_split_entries) == 1
    assert move_split_entries[0].date == wednesday
    assert move_split_entries[0].recipe_id == r4

    # Verify Thursday now has only one meal group (R2)
    plan_after_move_split = await rest.get(f"/eating-plan?from_date={thursday}&to_date={thursday}")
    plan_after_move_split.assert_status_code(HttpStatus.OK)
    thursday_move_split_plan = plan_after_move_split.entity(EatingPlanView)
    thursday_move_split_day = thursday_move_split_plan.days[0]
    thursday_move_split_dinner = next(s for s in thursday_move_split_day.slots if s.slot_id == dinner_slot.id)
    assert len(thursday_move_split_dinner.meals) == 1
    assert thursday_move_split_dinner.meals[0].recipe.id == r2

    # ==================== PHASE 3: Error Handling ====================

    # 1. Swap with Empty Cell (Error): Attempt to swap Monday with empty Tuesday
    swap_empty_resp = await rest.post(
        "/eating-plan/swap",
        SwapTilesRequest(
            source_tile=TileIdentifier(
                cell=CellCoord(date=monday, slot_id=dinner_slot.id),
                recipe_id=r1,
            ),
            target_cell=CellCoord(date=tuesday, slot_id=dinner_slot.id),
        ),
    )
    swap_empty_resp.assert_status_code(HttpStatus.NOT_FOUND)
    assert swap_empty_resp.entity(ErrorResponse).error.message_key == "eating_plan.tile_not_found"

    # 2. Copy from Ambiguous Source (Error): Thursday now has R2, but let's create another ambiguous cell
    # Add another meal to Thursday to make it ambiguous again
    thursday_add2_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=t1.template_id),
            placement=CellPlacement(cells=[CellCoord(date=thursday, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=user_ids[1])],  # User2 only
            default_portion=Decimal("1.0"),
            link_info=LinkInfo(mode=LinkMode.INDEPENDENT, start=monday, end=sunday),
        ),
    )
    thursday_add2_resp.assert_status_code(HttpStatus.CREATED)
    thursday_add2_resp.entity_list(EatingPlanEntry)

    # Now Thursday has R2 (User1) and a new recipe (User2) - two groups
    # Try to copy from Thursday without specifying recipe_id
    copy_ambiguous_resp = await rest.post(
        "/eating-plan/copy",
        CopyTileRequest(
            source_tile=TileIdentifier(
                cell=CellCoord(date=thursday, slot_id=dinner_slot.id),
                recipe_id=None,  # Ambiguous
            ),
            target_cell=CellCoord(date=tuesday, slot_id=dinner_slot.id),
            link_info=LinkInfo(mode=LinkMode.INDEPENDENT, start=monday, end=sunday),
        ),
    )
    copy_ambiguous_resp.assert_status_code(HttpStatus.BAD_REQUEST)
    assert copy_ambiguous_resp.entity(ErrorResponse).error.message_key == "eating_plan.tile_ambiguous"

    # 3. Linked Copy without Source: Try to copy to next week with linked mode
    next_monday = sunday + timedelta(days=1)
    next_sunday = next_monday + timedelta(days=6)

    linked_copy_no_source_resp = await rest.post(
        "/eating-plan/copy",
        CopyTileRequest(
            source_tile=TileIdentifier(
                cell=CellCoord(date=saturday, slot_id=dinner_slot.id),
                recipe_id=r3,
            ),
            target_cell=CellCoord(date=next_monday, slot_id=dinner_slot.id),
            link_info=LinkInfo(mode=LinkMode.LINKED, start=next_monday, end=next_sunday),
        ),
    )
    linked_copy_no_source_resp.assert_status_code(HttpStatus.NOT_FOUND)
    assert linked_copy_no_source_resp.entity(ErrorResponse).error.message_key == "recipes.not_found"

    # ==================== FINAL VALIDATION ====================

    # Verify final eating plan state for the week
    final_plan_resp = await rest.get(f"/eating-plan?from_date={monday}&to_date={sunday}")
    final_plan_resp.assert_status_code(HttpStatus.OK)
    final_plan = final_plan_resp.entity(EatingPlanView)
    assert len(final_plan.days) == 7

    # Verify key cells
    # Monday: R1 (both users)
    final_monday = next(d for d in final_plan.days if d.date == monday)
    final_monday_dinner = next(s for s in final_monday.slots if s.slot_id == dinner_slot.id)
    assert len(final_monday_dinner.meals) == 1
    assert final_monday_dinner.meals[0].recipe.id == r1

    # Wednesday: R4 (User2 only)
    final_wednesday = next(d for d in final_plan.days if d.date == wednesday)
    final_wednesday_dinner = next(s for s in final_wednesday.slots if s.slot_id == dinner_slot.id)
    assert len(final_wednesday_dinner.meals) == 1
    assert final_wednesday_dinner.meals[0].recipe.id == r4

    # Saturday: R3 (both users, independent copy)
    final_saturday = next(d for d in final_plan.days if d.date == saturday)
    final_saturday_dinner = next(s for s in final_saturday.slots if s.slot_id == dinner_slot.id)
    assert len(final_saturday_dinner.meals) == 1
    assert final_saturday_dinner.meals[0].recipe.id == r3
