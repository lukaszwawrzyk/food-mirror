from __future__ import annotations

from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.features.shopping.commands import (
    AddShoppingListItemCommand,
    ChangeShoppingListItemAmountCommand,
    ChangeShoppingListItemBoughtStatusCommand,
    ChangeUncataloguedItemNameCommand,
    CreateShoppingListCommand,
)
from foodapp.features.shopping.domain import (
    DateRange,
    ShoppingListItem,
    ShoppingListItemId,
)
from foodapp.features.units.domain import ProductAmount


class CreateShoppingListRequest(BaseModel):
    date_range: DateRange
    carry_over_unpurchased: bool = False

    def to_command(self) -> CreateShoppingListCommand:
        return CreateShoppingListCommand(
            date_range=self.date_range,
            carry_over_unpurchased=self.carry_over_unpurchased,
        )


class AddItemRequest(BaseModel):
    id: ShoppingListItemId
    amount: Optional[ProductAmount] = None

    def to_command(self) -> AddShoppingListItemCommand:
        return AddShoppingListItemCommand(id=self.id, amount=self.amount)


class ChangeItemAmountRequest(BaseModel):
    id: ShoppingListItemId
    amount: Optional[ProductAmount] = None

    def to_command(self) -> ChangeShoppingListItemAmountCommand:
        return ChangeShoppingListItemAmountCommand(id=self.id, amount=self.amount)


class ChangeItemBoughtStatusRequest(BaseModel):
    id: ShoppingListItemId
    is_bought: bool

    def to_command(self) -> ChangeShoppingListItemBoughtStatusCommand:
        return ChangeShoppingListItemBoughtStatusCommand(id=self.id, is_bought=self.is_bought)


class RemoveItemRequest(BaseModel):
    id: ShoppingListItemId


class ResetItemAmountRequest(BaseModel):
    id: ShoppingListItemId


class ChangeUncataloguedItemNameRequest(BaseModel):
    old_name: str
    new_name: str

    def to_command(self) -> ChangeUncataloguedItemNameCommand:
        return ChangeUncataloguedItemNameCommand(old_name=self.old_name, new_name=self.new_name)


class UnpurchasedItemsResponse(BaseModel):
    items: list[ShoppingListItem]

    @staticmethod
    def from_domain(items: list[ShoppingListItem]) -> UnpurchasedItemsResponse:
        return UnpurchasedItemsResponse(items=[ShoppingListItem(id=item.id, amount=item.amount) for item in items])


__all__ = [
    "AddItemRequest",
    "ChangeItemAmountRequest",
    "CreateShoppingListRequest",
    "RemoveItemRequest",
    "ResetItemAmountRequest",
    "UnpurchasedItemsResponse",
    "ChangeItemBoughtStatusRequest",
    "ChangeUncataloguedItemNameRequest",
]
