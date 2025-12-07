from __future__ import annotations

from decimal import Decimal
from typing import Optional
from uuid import UUID, uuid4

from foodapp.features.products.domain import ProductId
from foodapp.features.shopping.domain import (
    DateRange,
    ProductShoppingListItem,
    ShoppingListItemChange,
    ShoppingListModifications,
    UncataloguedShoppingListItem,
)
from foodapp.features.shopping.rows import (
    ShoppingListItemChangeRow,
    ShoppingListRow,
)
from foodapp.features.units.domain import ProductAmount, ProductUnit, UnitTypeId
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession


class ShoppingListModificationsRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def save(self, aggregate: ShoppingListModifications) -> None:
        list_row = await self._get_or_create_list_row(aggregate.date_range)

        await self._session.execute(
            delete(ShoppingListItemChangeRow).where(ShoppingListItemChangeRow.shopping_list_id == list_row.id)
        )

        for item in aggregate.items:
            self._session.add(self._to_row_item(item, list_row.id))

        await self._session.flush()

    async def get_latest(self) -> Optional[ShoppingListModifications]:
        stmt = select(ShoppingListRow).order_by(ShoppingListRow.end_date.desc()).limit(1)
        list_row = (await self._session.execute(stmt)).scalar_one_or_none()
        if list_row is None:
            return None

        return await self._load_aggregate(list_row)

    async def delete(self, date_range: DateRange) -> None:
        list_row = await self._get_list_row(date_range)
        if list_row is None:
            return

        await self._session.execute(
            delete(ShoppingListItemChangeRow).where(ShoppingListItemChangeRow.shopping_list_id == list_row.id)
        )
        await self._session.execute(delete(ShoppingListRow).where(ShoppingListRow.id == list_row.id))
        await self._session.flush()

    async def find_uncatalogued_item(self, raw_text: str) -> Optional[UncataloguedShoppingListItem]:
        stmt = (
            select(ShoppingListItemChangeRow)
            .where(
                func.lower(ShoppingListItemChangeRow.raw_text) == raw_text.lower().strip(),
                ShoppingListItemChangeRow.raw_text.isnot(None),
            )
            .limit(1)
        )

        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None

        return UncataloguedShoppingListItem(raw_text=row.raw_text)

    async def _get_list_row(self, date_range: DateRange) -> Optional[ShoppingListRow]:
        stmt = select(ShoppingListRow).where(
            ShoppingListRow.start_date == date_range.start_date,
            ShoppingListRow.end_date == date_range.end_date,
        )
        return (await self._session.execute(stmt)).scalar_one_or_none()

    async def _get_or_create_list_row(self, date_range: DateRange) -> ShoppingListRow:
        list_row = await self._get_list_row(date_range)
        if list_row is None:
            list_row = ShoppingListRow(
                id=uuid4(),
                start_date=date_range.start_date,
                end_date=date_range.end_date,
            )
            self._session.add(list_row)
            await self._session.flush()
        return list_row

    async def _load_aggregate(self, list_row: ShoppingListRow) -> ShoppingListModifications:
        stmt = select(ShoppingListItemChangeRow).where(ShoppingListItemChangeRow.shopping_list_id == list_row.id)
        item_rows = (await self._session.execute(stmt)).scalars().all()

        date_range = DateRange(
            start_date=list_row.start_date,
            end_date=list_row.end_date,
        )

        items = {self._to_domain_item(item_row) for item_row in item_rows}

        return ShoppingListModifications(
            date_range=date_range,
            items=items,
        )

    def _to_row_item(self, item: ShoppingListItemChange, shopping_list_id: UUID) -> ShoppingListItemChangeRow:
        product_id = None
        raw_text = None

        match item.id:
            case ProductShoppingListItem():
                product_id = item.id.product_id.uuid
            case UncataloguedShoppingListItem():
                raw_text = item.id.raw_text

        user_quantity = None
        unit_type_id_value = None
        grams_per_unit_value = None
        if item.user_amount is not None:
            user_quantity = item.user_amount.quantity.quantize(Decimal("0.01"))
            grams_per_unit_value = item.user_amount.unit.grams_per_unit.quantize(Decimal("0.01"))
            if item.user_amount.unit.unit_type_id:
                unit_type_id_value = item.user_amount.unit.unit_type_id.uuid

        return ShoppingListItemChangeRow(
            id=uuid4(),
            shopping_list_id=shopping_list_id,
            product_id=product_id,
            raw_text=raw_text,
            user_quantity=user_quantity,
            unit_type_id=unit_type_id_value,
            grams_per_unit=grams_per_unit_value,
            is_bought=item.is_bought,
            is_removed=item.is_removed,
        )

    def _to_domain_item(self, row: ShoppingListItemChangeRow) -> ShoppingListItemChange:
        if row.product_id is not None:
            item_id = ProductShoppingListItem(product_id=ProductId(row.product_id))
        else:
            item_id = UncataloguedShoppingListItem(raw_text=row.raw_text or "")

        # Convert user quantity
        user_amount = None
        if row.user_quantity is not None:
            grams_per_unit = Decimal(str(row.grams_per_unit)) if row.grams_per_unit is not None else Decimal("1")
            unit_type = UnitTypeId(row.unit_type_id) if row.unit_type_id else None
            user_amount = ProductAmount(
                quantity=Decimal(str(row.user_quantity)),
                unit=ProductUnit(unit_type_id=unit_type, grams_per_unit=grams_per_unit),
            )

        return ShoppingListItemChange(
            id=item_id,
            user_amount=user_amount,
            is_bought=row.is_bought,
            is_removed=row.is_removed,
        )


__all__ = ["ShoppingListModificationsRepository"]
