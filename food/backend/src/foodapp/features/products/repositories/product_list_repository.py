from __future__ import annotations

from decimal import Decimal

from foodapp.core.query_models import Paginated, Pagination, SortingOrder
from foodapp.features.products.domain import (
    Nutrients,
    Product,
    ProductCategoryId,
    ProductId,
)
from foodapp.features.products.queries import ListProductsQuery, ProductSortBy
from foodapp.features.products.repositories.rows import ProductRow
from foodapp.features.products.repositories.unit_serialization import units_json_to_domain
from sqlalchemy import case, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

FUZZY_SIMILARITY_THRESHOLD = 0.15


class ProductListRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_products(self, query: ListProductsQuery) -> Paginated[Product]:
        filters = []
        normalized_column = func.lower(func.unaccent(ProductRow.name))
        like_pattern_expr = None
        similarity_expr = None

        if not query.include_archived:
            filters.append(ProductRow.is_archived.is_(False))  # type: ignore[attr-defined]

        if query.category_ids:
            filters.append(ProductRow.category_id.in_([category_id.uuid for category_id in query.category_ids]))  # type: ignore[attr-defined]

        if query.query:
            normalized_query = self._normalize_query(query.query)
            # Apply unaccent and lower to the query in SQL for consistent comparison
            normalized_query_expr = func.lower(func.unaccent(normalized_query))
            like_pattern_expr = func.concat("%", normalized_query_expr, "%")
            # Use word_similarity for better partial matching (query is the short string to find in column)
            similarity_expr = func.word_similarity(normalized_query_expr, normalized_column)
            filters.append(
                or_(normalized_column.like(like_pattern_expr), similarity_expr >= FUZZY_SIMILARITY_THRESHOLD)
            )

        total_stmt = select(func.count()).select_from(ProductRow).where(*filters)
        total = (await self._session.execute(total_stmt)).scalar_one()

        order_by = []
        if query.query:
            rank_expr = case((normalized_column.like(like_pattern_expr), 0), else_=1)
            order_by.append(rank_expr)
            if similarity_expr is not None:
                order_by.append(similarity_expr.desc())

        sort_column = self._sort_column(query.sorting.by)
        order_by.append(sort_column.asc() if query.sorting.order == SortingOrder.ASC else sort_column.desc())  # type: ignore[attr-defined]
        order_by.append(ProductRow.id.asc())  # type: ignore[attr-defined]

        stmt = (
            select(ProductRow)
            .where(*filters)
            .order_by(*order_by)
            .offset((query.pagination.page - 1) * query.pagination.page_size)
            .limit(query.pagination.page_size)
        )
        rows = (await self._session.execute(stmt)).scalars().all()
        products = [self._to_product(row) for row in rows]
        pagination = Pagination(page=query.pagination.page, page_size=query.pagination.page_size, total=total)
        return Paginated(items=products, pagination=pagination)

    @staticmethod
    def _normalize_query(query: str) -> str:
        return " ".join(query.lower().strip().split())

    @staticmethod
    def _sort_column(sort_by: ProductSortBy):
        if sort_by == ProductSortBy.NAME:
            return func.lower(ProductRow.name)
        if sort_by == ProductSortBy.KCAL:
            return ProductRow.kcal  # type: ignore[return-value]
        if sort_by == ProductSortBy.PROTEIN:
            return ProductRow.protein  # type: ignore[return-value]
        if sort_by == ProductSortBy.FAT:
            return ProductRow.fat  # type: ignore[return-value]
        if sort_by == ProductSortBy.CARBS:
            return ProductRow.carbs  # type: ignore[return-value]
        return func.lower(ProductRow.name)

    @staticmethod
    def _to_product(row: ProductRow) -> Product:
        return Product(
            id=ProductId(row.id),
            name=row.name,
            category_id=ProductCategoryId(row.category_id) if row.category_id else None,
            nutrients=Nutrients(
                kcal=row.kcal,
                protein=Decimal(row.protein),
                fat=Decimal(row.fat),
                carbs=Decimal(row.carbs),
            ),
            is_archived=row.is_archived,
            units=units_json_to_domain(row.units),
        )


__all__ = ["ProductListRepository"]
