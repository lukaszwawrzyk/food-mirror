# gazelle:ignore all

from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.features.eating_plan.eating_plan_ingredients import EatingPlanIngredients
from foodapp.features.shopping.domain.date_range import DateRange
from foodapp.features.shopping.domain.modifications import ShoppingListItemChange, ShoppingListModifications
from foodapp.features.shopping.domain.shopping_list_item_id import (
    ProductShoppingListItem,
    ShoppingListItemId,
    UncataloguedShoppingListItem,
)
from foodapp.features.shopping.exceptions import (
    CannotRestoreAmountForUncataloguedItemError,
    DuplicateShoppingListItemError,
    DuplicateUncataloguedShoppingItemError,
    MoreRecentShoppingListExistsError,
    ShoppingListExistsError,
    ShoppingListItemNotFoundError,
    ShoppingListItemNotInEatingPlanError,
    ShoppingListItemQuantityRequiredError,
)
from foodapp.features.units.domain import ProductAmount


class ShoppingListItem(BaseModel):
    id: ShoppingListItemId
    amount: Optional[ProductAmount] = None
    is_bought: bool = False


class ShoppingList:
    def __init__(
        self, eating_plan_ingredients: EatingPlanIngredients, modifications: ShoppingListModifications
    ) -> None:
        self._eating_plan_ingredients = eating_plan_ingredients
        self._modifications = modifications

    @staticmethod
    def create(
        date_range: DateRange,
        eating_plan_ingredients: Optional[EatingPlanIngredients] = None,
        current_list: Optional["ShoppingList"] = None,
        carry_over_unpurchased: bool = False,
    ) -> "ShoppingList":
        if eating_plan_ingredients is None:
            eating_plan_ingredients = EatingPlanIngredients(items=[])
        if current_list is not None:
            if current_list.date_range == date_range:
                raise ShoppingListExistsError(date_range.start_date, date_range.end_date)
            if current_list.date_range.end_date >= date_range.end_date:
                raise MoreRecentShoppingListExistsError(
                    current_list.date_range.start_date, current_list.date_range.end_date
                )

        new_list = ShoppingList(
            eating_plan_ingredients=eating_plan_ingredients,
            modifications=ShoppingListModifications(
                date_range=date_range,
                items=set(),
            ),
        )

        if carry_over_unpurchased and current_list is not None:
            unpurchased_items = current_list.get_unpurchased_items()
            new_list._add_items(unpurchased_items)

        return new_list

    @property
    def date_range(self) -> DateRange:
        return self._modifications.date_range

    def get_modifications(self) -> ShoppingListModifications:
        return self._modifications

    def get_all_items(self) -> list[ShoppingListItem]:
        all_items: list[ShoppingListItem] = []

        mods_to_process = set(self._modifications.items)

        for ingredient in self._eating_plan_ingredients.items:
            item_id = ProductShoppingListItem(product_id=ingredient.product_id)
            mod = self._modifications.find_modification(item_id)

            amount = ingredient.amount
            is_bought = False

            if mod:
                mods_to_process.discard(mod)
                if mod.is_removed:
                    continue

                if mod.user_amount:
                    amount = mod.user_amount
                if mod.is_bought:
                    is_bought = True

            all_items.append(
                ShoppingListItem(
                    id=item_id,
                    amount=amount,
                    is_bought=is_bought,
                )
            )

        for mod in mods_to_process:  # ad-hoc items
            if mod.is_removed:
                continue

            all_items.append(
                ShoppingListItem(
                    id=mod.id,
                    amount=mod.user_amount,
                    is_bought=mod.is_bought,
                )
            )

        return all_items

    def _is_from_eating_plan(self, item_id: ShoppingListItemId) -> bool:
        if not isinstance(item_id, ProductShoppingListItem):
            return False
        return self._eating_plan_ingredients.find_ingredient(item_id.product_id) is not None

    def _has_item(self, item_id: ShoppingListItemId) -> bool:
        all_items = self.get_all_items()
        return any(item.id == item_id for item in all_items)

    def _add_items(self, items: list[ShoppingListItem]) -> None:
        for item in items:
            eating_plan_ingredient = None
            if isinstance(item.id, ProductShoppingListItem):
                eating_plan_ingredient = self._eating_plan_ingredients.find_ingredient(item.id.product_id)

            if eating_plan_ingredient:
                total_amount = eating_plan_ingredient.amount
                if total_amount is None:
                    total_amount = item.amount
                elif item.amount is not None:
                    total_amount = total_amount + item.amount
            else:
                total_amount = item.amount

            self._modifications.add_modification(
                ShoppingListItemChange(
                    id=item.id,
                    user_amount=total_amount,
                )
            )

    def change_item_bought_status(self, item_id: ShoppingListItemId, is_bought: bool) -> None:
        if not self._has_item(item_id):
            raise ShoppingListItemNotFoundError(str(item_id))
        existing = self._modifications.find_modification(item_id)
        if existing is not None:
            self._modifications.update_modification(item_id, is_bought=is_bought)
        else:
            self._modifications.add_modification(
                ShoppingListItemChange(
                    id=item_id,
                    is_bought=is_bought,
                )
            )

    def remove_item(self, item_id: ShoppingListItemId) -> None:
        if not self._has_item(item_id):
            raise ShoppingListItemNotFoundError(str(item_id))
        existing = self._modifications.find_modification(item_id)
        if existing is not None:
            if self._is_from_eating_plan(item_id):
                self._modifications.update_modification(item_id, is_removed=True)
            else:
                self._modifications.remove_modification(item_id)
        else:
            self._modifications.add_modification(
                ShoppingListItemChange(
                    id=item_id,
                    is_removed=True,
                )
            )

    def reset_item_amount(self, item_id: ShoppingListItemId) -> None:
        match item_id:
            case UncataloguedShoppingListItem(raw_text=raw_text):
                raise CannotRestoreAmountForUncataloguedItemError(raw_text)

        if not self._is_from_eating_plan(item_id):
            raise ShoppingListItemNotInEatingPlanError()
        item_change = self._modifications.find_modification(item_id)
        if item_change is not None:
            self._modifications.update_modification(item_id, user_amount=None)

    def rename_uncatalogued_item(
        self,
        old_name: str,
        new_name: str,
    ) -> None:
        old_item_id = UncataloguedShoppingListItem(raw_text=old_name)
        if not self._has_item(old_item_id):
            raise ShoppingListItemNotFoundError(str(old_item_id))

        new_item_id = UncataloguedShoppingListItem(raw_text=new_name)
        if self._has_item(new_item_id):
            raise DuplicateUncataloguedShoppingItemError(str(new_item_id), str(old_item_id))

        modification = self._modifications.find_modification(old_item_id)
        if modification is None:
            raise ShoppingListItemNotFoundError(str(old_item_id))

        updated_item_change = ShoppingListItemChange(
            id=new_item_id,
            user_amount=modification.user_amount,
            is_bought=modification.is_bought,
            is_removed=modification.is_removed,
        )

        self._modifications.remove_modification(old_item_id)
        self._modifications.add_modification(updated_item_change)

    def add_item(self, item_id: ShoppingListItemId, amount: Optional[ProductAmount]) -> None:
        if self._has_item(item_id):
            raise DuplicateShoppingListItemError(str(item_id))
        if isinstance(item_id, ProductShoppingListItem) and amount is None:
            raise ShoppingListItemQuantityRequiredError()

        # If item was removed from eating plan, remove the old modification first
        existing_modification = self._modifications.find_modification(item_id)
        if existing_modification and existing_modification.is_removed:
            self._modifications.remove_modification(item_id)

        self._modifications.add_modification(
            ShoppingListItemChange(
                id=item_id,
                user_amount=amount,
            )
        )

    def change_item_amount(self, item_id: ShoppingListItemId, amount: Optional[ProductAmount]) -> None:
        if not self._has_item(item_id):
            raise ShoppingListItemNotFoundError(str(item_id))
        if isinstance(item_id, ProductShoppingListItem) and amount is None:
            raise ShoppingListItemQuantityRequiredError()
        existing_modification = self._modifications.find_modification(item_id)
        if existing_modification is None:
            self._modifications.add_modification(
                ShoppingListItemChange(
                    id=item_id,
                    user_amount=amount,
                )
            )
        else:
            self._modifications.update_modification(item_id, user_amount=amount)

    def reset(self) -> None:
        self._modifications.clear()

    def get_unpurchased_items(self) -> list[ShoppingListItem]:
        return [item for item in self.get_all_items() if not item.is_bought]
