from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.features.shopping.domain import (
    DateRange,
    ShoppingListItemId,
)
from foodapp.features.units.domain import ProductAmount


class CreateShoppingListCommand(BaseModel):
    date_range: DateRange
    carry_over_unpurchased: bool


class AddShoppingListItemCommand(BaseModel):
    id: ShoppingListItemId
    amount: Optional[ProductAmount] = None


class ChangeShoppingListItemAmountCommand(BaseModel):
    id: ShoppingListItemId
    amount: Optional[ProductAmount] = None


class ChangeShoppingListItemBoughtStatusCommand(BaseModel):
    id: ShoppingListItemId
    is_bought: bool


class ChangeUncataloguedItemNameCommand(BaseModel):
    old_name: str
    new_name: str


__all__ = [
    "AddShoppingListItemCommand",
    "ChangeShoppingListItemAmountCommand",
    "CreateShoppingListCommand",
    "ChangeShoppingListItemBoughtStatusCommand",
    "ChangeUncataloguedItemNameCommand",
]
