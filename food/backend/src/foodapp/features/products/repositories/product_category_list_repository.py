from __future__ import annotations

from typing import Optional

from foodapp.core.query_models import Paginated, Pagination, SortingOrder
from foodapp.features.product_categories.domain import ProductCategory, ProductCategoryId
from foodapp.features.product_categories.rows import ProductCategoryRow
from foodapp.features.products.queries import ListProductCategoriesQuery
from foodapp.features.products.repositories.rows import ProductRow
from foodapp.features.products.views import ProductCategoryView
from foodapp.features.storage_locations.domain import StorageLocationId
from sqlalchemy import case, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

FUZZY_SIMILARITY_THRESHOLD = 0.15


class ProductCategoryListRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_categories(self, query: ListProductCategoriesQuery) -> Paginated[ProductCategoryView]:
        filters = []
        normalized_column = func.lower(func.unaccent(ProductCategoryRow.name))
        like_pattern_expr = None
        similarity_expr = None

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

        total_stmt = select(func.count()).select_from(ProductCategoryRow).where(*filters)
        total = (await self._session.execute(total_stmt)).scalar_one()

        order_by = []
        if query.query:
            rank_expr = case((normalized_column.like(like_pattern_expr), 0), else_=1)
            order_by.append(rank_expr)
            if similarity_expr is not None:
                order_by.append(similarity_expr.desc())

        order_by.append(
            normalized_column.asc() if query.sorting.order == SortingOrder.ASC else normalized_column.desc()
        )
        order_by.append(ProductCategoryRow.id.asc())  # type: ignore[attr-defined]

        stmt = (
            select(ProductCategoryRow)
            .where(*filters)
            .order_by(*order_by)
            .offset((query.pagination.page - 1) * query.pagination.page_size)
            .limit(query.pagination.page_size)
        )
        rows = (await self._session.execute(stmt)).scalars().all()

        counts: dict[ProductCategoryId, int] = {}
        if query.with_counts and rows:
            category_ids = [row.id for row in rows]
            counts_stmt = (
                select(ProductRow.category_id, func.count())  # type: ignore[arg-type]
                .where(ProductRow.category_id.in_(category_ids))  # type: ignore[attr-defined]
                .group_by(ProductRow.category_id)
            )
            counts = {
                ProductCategoryId(category_id): count
                for category_id, count in (await self._session.execute(counts_stmt)).all()
                if category_id is not None
            }

        categories = [self._to_view(row, counts.get(ProductCategoryId(row.id))) for row in rows]
        pagination = Pagination(page=query.pagination.page, page_size=query.pagination.page_size, total=total)
        return Paginated(items=categories, pagination=pagination)

    @staticmethod
    def _normalize_query(query: str) -> str:
        return " ".join(query.lower().strip().split())

    @staticmethod
    def _to_view(row: ProductCategoryRow, product_count: Optional[int] = None) -> ProductCategoryView:
        category = ProductCategory(
            id=ProductCategoryId(row.id),
            name=row.name,
            default_storage_location_id=(
                StorageLocationId(row.default_storage_location_id) if row.default_storage_location_id else None
            ),
        )
        return ProductCategoryView.from_domain(category, product_count=product_count)


__all__ = ["ProductCategoryListRepository"]
