from __future__ import annotations

from datetime import date
from decimal import Decimal

from foodapp.core.base_model import BaseModel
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


class AdjustPortionCommand(BaseModel):
    entry_id: EatingPlanEntryId
    new_portion: Decimal


class MoveTileCommand(BaseModel):
    source_tile: TileIdentifier
    target_cell: CellCoord


class SwapTilesCommand(BaseModel):
    source_tile: TileIdentifier
    target_cell: CellCoord


class CopyTileCommand(BaseModel):
    source_tile: TileIdentifier
    target_cell: CellCoord
    link_info: LinkInfo


class DeleteMealInCellCommand(BaseModel):
    recipe_id: RecipeId
    date: date
    slot_id: MealSlotId


class AddMealsCommand(BaseModel):
    """
    Unified command for adding meals to the eating plan.
    Supports:
    - Template or ad-hoc recipes
    - Manual placement (cells) or automatic placement (auto)
    - Participants with optional custom portions
    - Recipe linking strategies via LinkInfo
    """

    source: RecipeSourceFromTemplate | RecipeSourceAdHoc
    participants: list[ParticipantPortion]
    placement: Placement
    default_portion: Decimal = Field(default=Decimal("1.00"))
    link_info: LinkInfo


__all__ = [
    "AddMealsCommand",
    "AdjustPortionCommand",
    "CopyTileCommand",
    "DeleteMealInCellCommand",
    "MoveTileCommand",
    "SwapTilesCommand",
]
