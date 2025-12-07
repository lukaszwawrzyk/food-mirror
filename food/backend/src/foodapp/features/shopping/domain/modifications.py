# gazelle:ignore all

from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.features.shopping.domain.date_range import DateRange
from foodapp.features.shopping.domain.shopping_list_item_id import ShoppingListItemId
from foodapp.features.shopping.exceptions import (
    DuplicateShoppingListItemError,
    ShoppingListItemNotFoundError,
)
from foodapp.features.units.domain import ProductAmount
from pydantic import ConfigDict


class ShoppingListItemChange(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: ShoppingListItemId
    user_amount: Optional[ProductAmount] = None
    is_bought: bool = False
    is_removed: bool = False


class ShoppingListModifications:
    def __init__(self, date_range: DateRange, items: set[ShoppingListItemChange] = None) -> None:
        if items is None:
            items = set()
        self.date_range = date_range
        self._items = {item.id: item for item in items}

    @property
    def items(self) -> set[ShoppingListItemChange]:
        return set(self._items.values())

    def clear(self) -> None:
        self._items.clear()

    def find_modification(self, item_id: ShoppingListItemId) -> Optional[ShoppingListItemChange]:
        return self._items.get(item_id)

    def update_modification(self, item_id: ShoppingListItemId, **updates) -> None:
        if item_id not in self._items:
            raise ShoppingListItemNotFoundError(str(item_id))
        self._items[item_id] = self._items[item_id].model_copy(update=updates)

    def add_modification(self, item_change: ShoppingListItemChange) -> None:
        if item_change.id in self._items:
            raise DuplicateShoppingListItemError(str(item_change.id))
        self._items[item_change.id] = item_change

    def remove_modification(self, item_id: ShoppingListItemId) -> None:
        if item_id not in self._items:
            raise ShoppingListItemNotFoundError(str(item_id))
        del self._items[item_id]
