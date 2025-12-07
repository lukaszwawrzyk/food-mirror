from __future__ import annotations

from typing import Optional

from foodapp.features.products.repositories.products_repository import ProductsRepository
from foodapp.features.shopping.commands import (
    AddShoppingListItemCommand,
    ChangeShoppingListItemAmountCommand,
    ChangeShoppingListItemBoughtStatusCommand,
    ChangeUncataloguedItemNameCommand,
    CreateShoppingListCommand,
)
from foodapp.features.shopping.domain import (
    ProductShoppingListItem,
    ShoppingList,
    ShoppingListItem,
    ShoppingListItemId,
)
from foodapp.features.shopping.exceptions import (
    ProductNotFoundError,
    ShoppingListNotFoundError,
)
from foodapp.features.shopping.repository import ShoppingListModificationsRepository
from foodapp.features.shopping.service_calculator import ShoppingListCalculator


class ShoppingListService:
    def __init__(
        self,
        modifications_repo: ShoppingListModificationsRepository,
        calculator: ShoppingListCalculator,
        products_repo: ProductsRepository,
    ) -> None:
        self._modifications_repo = modifications_repo
        self._calculator = calculator
        self._products_repo = products_repo

    async def create_shopping_list(self, cmd: CreateShoppingListCommand) -> None:
        current_list = await self._find_latest_shopping_list()
        eating_plan_ingredients = await self._calculator.calculate(cmd.date_range)

        new_list = ShoppingList.create(
            date_range=cmd.date_range,
            eating_plan_ingredients=eating_plan_ingredients,
            current_list=current_list,
            carry_over_unpurchased=cmd.carry_over_unpurchased,
        )

        await self._modifications_repo.save(new_list.get_modifications())

    async def add_item(self, cmd: AddShoppingListItemCommand) -> None:
        await self._validate_product_exists(cmd.id)
        shopping_list = await self._get_current_shopping_list()
        shopping_list.add_item(cmd.id, cmd.amount)
        await self._modifications_repo.save(shopping_list.get_modifications())

    async def change_item_amount(self, cmd: ChangeShoppingListItemAmountCommand) -> None:
        shopping_list = await self._get_current_shopping_list()
        shopping_list.change_item_amount(cmd.id, cmd.amount)
        await self._modifications_repo.save(shopping_list.get_modifications())

    async def reset_item_amount(self, item_id: ShoppingListItemId) -> None:
        shopping_list = await self._get_current_shopping_list()
        shopping_list.reset_item_amount(item_id)
        await self._modifications_repo.save(shopping_list.get_modifications())

    async def remove_item(self, item_id: ShoppingListItemId) -> None:
        shopping_list = await self._get_current_shopping_list()
        shopping_list.remove_item(item_id)
        await self._modifications_repo.save(shopping_list.get_modifications())

    async def change_item_bought_status(self, cmd: ChangeShoppingListItemBoughtStatusCommand) -> None:
        shopping_list = await self._get_current_shopping_list()
        shopping_list.change_item_bought_status(cmd.id, cmd.is_bought)
        await self._modifications_repo.save(shopping_list.get_modifications())

    async def change_uncatalogued_item_name(self, cmd: ChangeUncataloguedItemNameCommand) -> None:
        shopping_list = await self._get_current_shopping_list()
        shopping_list.rename_uncatalogued_item(cmd.old_name, cmd.new_name)
        await self._modifications_repo.save(shopping_list.get_modifications())

    async def reset_shopping_list(self) -> None:
        shopping_list = await self._get_current_shopping_list()
        shopping_list.reset()
        await self._modifications_repo.save(shopping_list.get_modifications())

    async def delete_shopping_list(self) -> None:
        shopping_list = await self._get_current_shopping_list()
        await self._modifications_repo.delete(shopping_list.date_range)

    async def get_unpurchased_items(self) -> list[ShoppingListItem]:
        shopping_list = await self._find_latest_shopping_list()
        if shopping_list is None:
            return []
        return shopping_list.get_unpurchased_items()

    async def _get_current_shopping_list(self) -> ShoppingList:
        shopping_list = await self._find_latest_shopping_list()
        if shopping_list is None:
            raise ShoppingListNotFoundError()
        return shopping_list

    async def _find_latest_shopping_list(self) -> Optional[ShoppingList]:
        modifications = await self._modifications_repo.get_latest()
        if modifications is None:
            return None

        eating_plan_ingredients = await self._calculator.calculate(modifications.date_range)
        return ShoppingList(
            eating_plan_ingredients=eating_plan_ingredients,
            modifications=modifications,
        )

    async def _validate_product_exists(self, item_id: ShoppingListItemId) -> None:
        match item_id:
            case ProductShoppingListItem(product_id=product_id):
                product = await self._products_repo.get_product(product_id)
                if product is None:
                    raise ProductNotFoundError(str(product_id.uuid))


__all__ = ["ShoppingListService"]
