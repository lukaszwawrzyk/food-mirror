"""Unit tests for CookingPlanDomainService."""

from datetime import date, timedelta
from decimal import Decimal

from foodapp.features.cooking_plan.domain import CookingPlan
from foodapp.features.cooking_plan.domain_service import CookingPlanDomainService
from foodapp.features.eating_plan.domain import EatingPlanEntry, EatingPlanEntryId, Portion
from foodapp.features.meal_slots.domain import MealSlot, MealSlotId
from foodapp.features.products.domain import ProductId
from foodapp.features.recipes.domain import Recipe, RecipeId, RecipeIngredient
from foodapp.features.units.domain import ProductAmount, ProductUnit


def create_recipe(
    recipe_id: RecipeId | None = None,
    name: str = "Test Recipe",
    eat_fresh_only: bool = False,
    overnight_cook: bool = False,
) -> Recipe:
    return Recipe(
        id=recipe_id or RecipeId(),
        source_template_id=None,
        name=name,
        notes=None,
        ingredients=[
            RecipeIngredient(
                product_id=ProductId(),
                amount=ProductAmount(quantity=Decimal("100"), unit=ProductUnit.gram()),
            ),
        ],
        eat_fresh_only=eat_fresh_only,
        overnight_cook=overnight_cook,
    )


def create_entry(
    recipe_id: RecipeId,
    slot_id: MealSlotId,
    entry_date: date,
    portion: Decimal = Decimal("1"),
) -> EatingPlanEntry:
    from foodapp.features.users.domain import UserId

    return EatingPlanEntry(
        id=EatingPlanEntryId(),
        date=entry_date,
        slot_id=slot_id,
        user_id=UserId(),
        recipe_id=recipe_id,
        portion=Portion(value=portion),
    )


def create_meal_slot(name: str = "Lunch") -> MealSlot:
    from datetime import time

    return MealSlot(id=MealSlotId(), name=name, time_of_day=time(12, 0))


class TestCookingPlanDomainService:
    def test_create_plan_empty_entries(self) -> None:
        service = CookingPlanDomainService()
        start_date = date(2024, 1, 1)
        end_date = date(2024, 1, 7)

        plan = service.create_plan(
            start_date=start_date,
            end_date=end_date,
            eating_plan_entries=[],
            recipes={},
        )

        assert isinstance(plan, CookingPlan)
        assert plan.start_date == start_date
        assert plan.end_date == end_date
        assert len(plan.tasks) == 0

    def test_create_plan_single_entry(self) -> None:
        service = CookingPlanDomainService()
        recipe = create_recipe()
        slot = create_meal_slot()
        entry_date = date(2024, 1, 3)
        entry = create_entry(recipe.id, slot.id, entry_date)

        plan = service.create_plan(
            start_date=date(2024, 1, 1),
            end_date=date(2024, 1, 7),
            eating_plan_entries=[entry],
            recipes={recipe.id: recipe},
        )

        assert len(plan.tasks) == 1
        session = plan.tasks[0]
        assert session.cook_date == entry_date
        assert session.slot_id == slot.id
        assert session.recipe.id == recipe.id
        assert session.portions == Decimal("1")

    def test_create_plan_overnight_cook_shifts_date(self) -> None:
        service = CookingPlanDomainService()
        recipe = create_recipe(overnight_cook=True)
        slot = create_meal_slot()
        eating_date = date(2024, 1, 5)  # When we eat
        expected_cook_date = eating_date - timedelta(days=1)  # Cook the day before

        entry = create_entry(recipe.id, slot.id, eating_date)

        plan = service.create_plan(
            start_date=date(2024, 1, 1),
            end_date=date(2024, 1, 7),
            eating_plan_entries=[entry],
            recipes={recipe.id: recipe},
        )

        assert len(plan.tasks) == 1
        session = plan.tasks[0]
        assert session.cook_date == expected_cook_date

    def test_create_plan_groups_by_recipe_slot_date(self) -> None:
        service = CookingPlanDomainService()
        recipe = create_recipe()
        slot = create_meal_slot()
        entry_date = date(2024, 1, 3)

        # Two entries for the same recipe/slot/date
        entry1 = create_entry(recipe.id, slot.id, entry_date, portion=Decimal("1"))
        entry2 = create_entry(recipe.id, slot.id, entry_date, portion=Decimal("0.5"))

        plan = service.create_plan(
            start_date=date(2024, 1, 1),
            end_date=date(2024, 1, 7),
            eating_plan_entries=[entry1, entry2],
            recipes={recipe.id: recipe},
        )

        # Should be grouped into a single session
        assert len(plan.tasks) == 1
        assert plan.tasks[0].portions == Decimal("1.5")

    def test_create_plan_filters_out_of_range_dates(self) -> None:
        service = CookingPlanDomainService()
        recipe = create_recipe()
        slot = create_meal_slot()

        in_range = create_entry(recipe.id, slot.id, date(2024, 1, 3))
        out_of_range = create_entry(recipe.id, slot.id, date(2024, 1, 20))

        plan = service.create_plan(
            start_date=date(2024, 1, 1),
            end_date=date(2024, 1, 7),
            eating_plan_entries=[in_range, out_of_range],
            recipes={recipe.id: recipe},
        )

        assert len(plan.tasks) == 1
        assert plan.tasks[0].cook_date == date(2024, 1, 3)

    def test_create_plan_sorts_sessions_by_date(self) -> None:
        service = CookingPlanDomainService()
        recipe = create_recipe()
        slot = create_meal_slot()

        entry1 = create_entry(recipe.id, slot.id, date(2024, 1, 5))
        entry2 = create_entry(recipe.id, slot.id, date(2024, 1, 2))
        entry3 = create_entry(recipe.id, slot.id, date(2024, 1, 4))

        # Note: different dates cause different sessions since we group by date too
        create_meal_slot("Dinner")
        create_meal_slot("Breakfast")

        plan = service.create_plan(
            start_date=date(2024, 1, 1),
            end_date=date(2024, 1, 7),
            eating_plan_entries=[entry1, entry2, entry3],
            recipes={recipe.id: recipe},
        )

        assert len(plan.tasks) == 3
        assert plan.tasks[0].cook_date == date(2024, 1, 2)
        assert plan.tasks[1].cook_date == date(2024, 1, 4)
        assert plan.tasks[2].cook_date == date(2024, 1, 5)

    def test_create_plan_skips_missing_recipe(self) -> None:
        service = CookingPlanDomainService()
        recipe = create_recipe()
        slot = create_meal_slot()
        missing_recipe_id = RecipeId()

        entry_valid = create_entry(recipe.id, slot.id, date(2024, 1, 3))
        entry_invalid = create_entry(missing_recipe_id, slot.id, date(2024, 1, 4))

        plan = service.create_plan(
            start_date=date(2024, 1, 1),
            end_date=date(2024, 1, 7),
            eating_plan_entries=[entry_valid, entry_invalid],
            recipes={recipe.id: recipe},  # missing_recipe_id not in dict
        )

        assert len(plan.tasks) == 1
        assert plan.tasks[0].recipe.id == recipe.id


class TestEatFreshOnlyBehavior:
    """Tests for eat_fresh_only flag behavior in cooking plan generation."""

    def test_eat_fresh_only_creates_separate_sessions(self) -> None:
        """When eat_fresh_only=True, each entry becomes its own session (no aggregation)."""
        service = CookingPlanDomainService()
        recipe = create_recipe(eat_fresh_only=True)
        slot = create_meal_slot()
        entry_date = date(2024, 1, 3)

        entry1 = create_entry(recipe.id, slot.id, entry_date, portion=Decimal("1"))
        entry2 = create_entry(recipe.id, slot.id, entry_date, portion=Decimal("0.5"))

        plan = service.create_plan(
            start_date=date(2024, 1, 1),
            end_date=date(2024, 1, 7),
            eating_plan_entries=[entry1, entry2],
            recipes={recipe.id: recipe},
        )

        # Should create 2 separate sessions, not aggregated
        assert len(plan.tasks) == 2
        portions = sorted([s.portions for s in plan.tasks])
        assert portions == [Decimal("0.5"), Decimal("1")]

    def test_eat_fresh_only_false_aggregates_portions(self) -> None:
        """When eat_fresh_only=False, portions are aggregated into a single session."""
        service = CookingPlanDomainService()
        recipe = create_recipe(eat_fresh_only=False)
        slot = create_meal_slot()
        entry_date = date(2024, 1, 3)

        entry1 = create_entry(recipe.id, slot.id, entry_date, portion=Decimal("1"))
        entry2 = create_entry(recipe.id, slot.id, entry_date, portion=Decimal("0.5"))

        plan = service.create_plan(
            start_date=date(2024, 1, 1),
            end_date=date(2024, 1, 7),
            eating_plan_entries=[entry1, entry2],
            recipes={recipe.id: recipe},
        )

        # Should aggregate into single session
        assert len(plan.tasks) == 1
        assert plan.tasks[0].portions == Decimal("1.5")

    def test_mixed_eat_fresh_and_normal_recipes(self) -> None:
        """Mixed eat_fresh_only recipes: fresh ones get separate sessions, others aggregate."""
        service = CookingPlanDomainService()
        slot = create_meal_slot()
        entry_date = date(2024, 1, 3)

        # Fresh recipe - should NOT aggregate
        fresh_recipe = create_recipe(name="Salad", eat_fresh_only=True)
        fresh_entry1 = create_entry(fresh_recipe.id, slot.id, entry_date, portion=Decimal("1"))
        fresh_entry2 = create_entry(fresh_recipe.id, slot.id, entry_date, portion=Decimal("0.5"))

        # Normal recipe - should aggregate
        normal_recipe = create_recipe(name="Soup", eat_fresh_only=False)
        normal_entry1 = create_entry(normal_recipe.id, slot.id, entry_date, portion=Decimal("1"))
        normal_entry2 = create_entry(normal_recipe.id, slot.id, entry_date, portion=Decimal("0.5"))

        plan = service.create_plan(
            start_date=date(2024, 1, 1),
            end_date=date(2024, 1, 7),
            eating_plan_entries=[fresh_entry1, fresh_entry2, normal_entry1, normal_entry2],
            recipes={fresh_recipe.id: fresh_recipe, normal_recipe.id: normal_recipe},
        )

        # 2 fresh sessions + 1 aggregated normal session = 3 total
        assert len(plan.tasks) == 3

        # Verify fresh recipe has 2 separate sessions
        fresh_sessions = [s for s in plan.tasks if s.recipe.id == fresh_recipe.id]
        assert len(fresh_sessions) == 2
        fresh_portions = sorted([s.portions for s in fresh_sessions])
        assert fresh_portions == [Decimal("0.5"), Decimal("1")]

        # Verify normal recipe has 1 aggregated session
        normal_sessions = [s for s in plan.tasks if s.recipe.id == normal_recipe.id]
        assert len(normal_sessions) == 1
        assert normal_sessions[0].portions == Decimal("1.5")

    def test_eat_fresh_only_with_overnight_cook(self) -> None:
        """eat_fresh_only combined with overnight_cook shifts cook date but keeps separate sessions."""
        service = CookingPlanDomainService()
        recipe = create_recipe(eat_fresh_only=True, overnight_cook=True)
        slot = create_meal_slot()
        eating_date = date(2024, 1, 5)
        expected_cook_date = date(2024, 1, 4)  # Day before eating

        entry1 = create_entry(recipe.id, slot.id, eating_date, portion=Decimal("1"))
        entry2 = create_entry(recipe.id, slot.id, eating_date, portion=Decimal("0.5"))

        plan = service.create_plan(
            start_date=date(2024, 1, 1),
            end_date=date(2024, 1, 7),
            eating_plan_entries=[entry1, entry2],
            recipes={recipe.id: recipe},
        )

        # Should still create 2 separate sessions (not aggregated)
        assert len(plan.tasks) == 2
        # Both should have cook_date shifted by 1 day
        for session in plan.tasks:
            assert session.cook_date == expected_cook_date
