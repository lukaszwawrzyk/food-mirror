from __future__ import annotations

# gazelle:include_dep //food/backend/tests:conftest
from datetime import time

import pytest
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.meal_slots.domain import MealSlot
from foodapp.features.meal_slots.dtos import CreateMealSlotRequest, UpdateMealSlotRequest
from framework.api_client import ApiClient


@pytest.mark.asyncio
async def test_meal_slots_crud(rest: ApiClient):
    list_response = await rest.get("/meal-slots")
    list_response.assert_status_code(HttpStatus.OK)
    initial_slots = list_response.entity_list(MealSlot)

    assert len(initial_slots) == 3
    names = {slot.name for slot in initial_slots}
    assert {"Breakfast", "Dinner", "Supper"} == names

    create_response = await rest.post(
        "/meal-slots",
        CreateMealSlotRequest(name="Brunch", time_of_day=time(10, 30)),
    )
    create_response.assert_status_code(HttpStatus.CREATED)
    created_slot = create_response.entity(MealSlot)

    update_response = await rest.patch(
        f"/meal-slots/{created_slot.id}",
        UpdateMealSlotRequest(name="Late Brunch", time_of_day=time(11, 0)),
    )
    update_response.assert_status_code(HttpStatus.OK)
    updated_slot = update_response.entity(MealSlot)
    assert updated_slot.name == "Late Brunch"
    assert updated_slot.time_of_day.hour == 11

    duplicate_name = await rest.post(
        "/meal-slots",
        CreateMealSlotRequest(name="Breakfast", time_of_day=time(6, 45)),
    )
    duplicate_name.assert_status_code(HttpStatus.CONFLICT)

    duplicate_time = await rest.post(
        "/meal-slots",
        CreateMealSlotRequest(name="Night Snack", time_of_day=time(13, 0)),
    )
    duplicate_time.assert_status_code(HttpStatus.CONFLICT)

    delete_response = await rest.delete(f"/meal-slots/{created_slot.id}")
    delete_response.assert_status_code(HttpStatus.NO_CONTENT)
