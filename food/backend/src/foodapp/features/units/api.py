from __future__ import annotations

from fastapi import APIRouter, Depends
from foodapp.core.db import get_session
from foodapp.core.query_models import Paginated, Pagination
from foodapp.features.units.domain import UnitType
from foodapp.features.units.wiring import UnitsApi
from foodapp.features.users.dependencies import get_current_user_context
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(dependencies=[Depends(get_current_user_context)])


def get_units_api(session: AsyncSession = Depends(get_session)) -> UnitsApi:
    return UnitsApi(session)


@router.get("/types", response_model=Paginated[UnitType])
async def list_unit_types(api: UnitsApi = Depends(get_units_api)) -> Paginated[UnitType]:
    unit_types = await api.unit_types_service.list_unit_types()
    pagination = Pagination(page=1, page_size=max(len(unit_types), 1), total=len(unit_types))
    return Paginated(items=unit_types, pagination=pagination)


__all__ = ["router"]
