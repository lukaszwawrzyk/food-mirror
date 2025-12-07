from fastapi import APIRouter, Depends
from foodapp.core.db import get_session
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.meal_slots.domain import MealSlot, MealSlotId
from foodapp.features.meal_slots.dtos import CreateMealSlotRequest, UpdateMealSlotRequest
from foodapp.features.meal_slots.wiring import MealSlotsApi
from foodapp.features.users.dependencies import get_current_user_context
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(dependencies=[Depends(get_current_user_context)])


async def get_meal_slots_api(session: AsyncSession = Depends(get_session)) -> MealSlotsApi:
    return MealSlotsApi(session)


@router.get("", response_model=list[MealSlot])
async def list_meal_slots(api: MealSlotsApi = Depends(get_meal_slots_api)) -> list[MealSlot]:
    return await api.service.get_all()


@router.post("", response_model=MealSlot, status_code=HttpStatus.CREATED)
async def create_meal_slot(
    request: CreateMealSlotRequest,
    api: MealSlotsApi = Depends(get_meal_slots_api),
) -> MealSlot:
    return await api.service.create(request.to_command())


@router.patch("/{slot_id}", response_model=MealSlot)
async def update_meal_slot(
    slot_id: MealSlotId,
    request: UpdateMealSlotRequest,
    api: MealSlotsApi = Depends(get_meal_slots_api),
) -> MealSlot:
    return await api.service.update(request.to_command(slot_id))


@router.delete("/{slot_id}", status_code=HttpStatus.NO_CONTENT)
async def delete_meal_slot(
    slot_id: MealSlotId,
    api: MealSlotsApi = Depends(get_meal_slots_api),
) -> None:
    await api.service.delete(slot_id)


__all__ = ["router", "get_meal_slots_api"]
