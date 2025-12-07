from __future__ import annotations

from datetime import date
from decimal import Decimal

from foodapp.core.base_model import BaseModel
from foodapp.features.eating_plan.commands import (
    AddMealsCommand,
    AdjustPortionCommand,
    CopyTileCommand,
    DeleteMealInCellCommand,
    MoveTileCommand,
    SwapTilesCommand,
)
from foodapp.features.eating_plan.domain import (
    CellCoord,
    EatingPlanEntryId,
    LinkInfo,
    ParticipantPortion,
    Placement,
    RecipeSourceAdHoc,
    RecipeSourceFromTemplate,
    TileIdentifier,
)
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipes.domain import RecipeId
from pydantic import Field


class AdjustPortionRequest(BaseModel):
    new_portion: Decimal

    def to_command(self, entry_id: EatingPlanEntryId) -> AdjustPortionCommand:
        return AdjustPortionCommand(entry_id=entry_id, new_portion=self.new_portion)


class MoveTileRequest(BaseModel):
    source_tile: TileIdentifier
    target_cell: CellCoord

    def to_command(self) -> MoveTileCommand:
        return MoveTileCommand(**self.model_dump())


class SwapTilesRequest(BaseModel):
    source_tile: TileIdentifier
    target_cell: CellCoord

    def to_command(self) -> SwapTilesCommand:
        return SwapTilesCommand(**self.model_dump())


class CopyTileRequest(BaseModel):
    source_tile: TileIdentifier
    target_cell: CellCoord
    link_info: LinkInfo

    def to_command(self) -> CopyTileCommand:
        return CopyTileCommand(**self.model_dump())


class DeleteMealInCellRequest(BaseModel):
    recipe_id: RecipeId
    date: date
    slot_id: MealSlotId

    def to_command(self) -> DeleteMealInCellCommand:
        return DeleteMealInCellCommand(**self.model_dump())


class AddMealsRequest(BaseModel):
    """
    Fully unified request for adding meals to eating plan.
    Supports both manual and auto-placement.
    Replaces: AddMealFromTemplateRequest, AddAdHocMealRequest, BulkPutFromTemplateRequest, AutoPlaceRequest.
    """

    source: RecipeSourceFromTemplate | RecipeSourceAdHoc
    participants: list[ParticipantPortion]
    placement: Placement
    default_portion: Decimal = Field(default=Decimal("1.00"))
    link_info: LinkInfo

    def to_command(self) -> AddMealsCommand:
        return AddMealsCommand(**self.model_dump())


__all__ = [
    "AddMealsRequest",
    "AdjustPortionRequest",
    "CopyTileRequest",
    "DeleteMealInCellRequest",
    "MoveTileRequest",
    "SwapTilesRequest",
]
