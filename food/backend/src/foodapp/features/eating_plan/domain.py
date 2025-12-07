from __future__ import annotations

from datetime import date
from decimal import Decimal
from enum import Enum
from typing import Annotated, Literal, Optional, Union

from foodapp.core.base_model import BaseModel
from foodapp.core.typed_uuid import TypedUUID
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipes.domain import RecipeId, RecipeIngredient, RecipeTemplateId
from foodapp.features.users.domain import UserId
from pydantic import Field


class EatingPlanEntryId(TypedUUID):
    """Typed ID for eating plan entries."""


class Portion(BaseModel):
    value: Decimal = Field(..., gt=Decimal("0"))


class ParticipantPortion(BaseModel):
    """Represents a participant with optional custom portion."""

    user_id: UserId
    portion: Optional[Decimal] = Field(None, gt=Decimal("0"))


class EatingPlanEntry(BaseModel):
    id: EatingPlanEntryId
    date: date
    slot_id: MealSlotId
    user_id: UserId
    recipe_id: RecipeId
    portion: Portion


class LinkMode(str, Enum):
    AUTO = "auto"
    LINKED = "linked"
    INDEPENDENT = "independent"


class LinkInfo(BaseModel):
    """
    Encapsulates recipe linking strategy and scope.
    The date range defines where to search for existing recipes when mode=AUTO.
    For mode=LINKED/INDEPENDENT, the range is still required for consistency.
    """

    mode: LinkMode = LinkMode.AUTO
    start: date
    end: date


class CellCoord(BaseModel):
    """Identifies a specific cell in the planner grid."""

    date: date
    slot_id: MealSlotId


class CellPlacement(BaseModel):
    """Specifies manual placement in a list of cells."""

    type: Literal["cells"] = Field(default="cells")
    cells: list[CellCoord]


class AutoPlacement(BaseModel):
    """Specifies automatic placement."""

    type: Literal["auto"] = Field(default="auto")


Placement = Annotated[
    Union[CellPlacement, AutoPlacement],
    Field(discriminator="type"),
]


class TileIdentifier(BaseModel):
    """
    Uniquely identifies a tile (single recipe group) within a cell.
    If recipe_id is None and cell has multiple recipes, operation fails.
    """

    cell: CellCoord
    recipe_id: Optional[RecipeId] = None


class RecipeContent(BaseModel):
    """Recipe content data shared between templates and ad-hoc recipes."""

    name: str = Field(min_length=1)
    notes: Optional[str] = None
    ingredients: list[RecipeIngredient]
    allowed_slot_ids: list[MealSlotId] = Field(default_factory=list)
    eat_fresh_only: bool = False
    overnight_cook: bool = False


class RecipeSourceFromTemplate(BaseModel):
    """Recipe created from a template."""

    template_id: RecipeTemplateId
    recipe_content_override: Optional[RecipeContent] = None


class RecipeSourceAdHoc(BaseModel):
    """Recipe created ad-hoc (not from template)."""

    recipe_content: RecipeContent


__all__ = [
    "AutoPlacement",
    "CellCoord",
    "CellPlacement",
    "EatingPlanEntry",
    "EatingPlanEntryId",
    "LinkInfo",
    "LinkMode",
    "MealSlotId",
    "ParticipantPortion",
    "Placement",
    "Portion",
    "RecipeContent",
    "RecipeId",
    "RecipeSourceAdHoc",
    "RecipeSourceFromTemplate",
    "TileIdentifier",
    "UserId",
]
