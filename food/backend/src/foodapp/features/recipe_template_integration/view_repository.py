from __future__ import annotations

# pyright: reportGeneralTypeIssues=false
# mypy: ignore-errors
from collections import defaultdict
from collections.abc import Iterable
from decimal import ROUND_HALF_UP, Decimal
from typing import Any, Optional, cast
from uuid import UUID

from foodapp.core.image_models import ImageView
from foodapp.core.query_models import Pagination, SortingOrder
from foodapp.features.cookidoo.repository import CookidooMappingRepository
from foodapp.features.cooking_sessions.rows import CookingSessionRow
from foodapp.features.eating_plan.rows import EatingPlanEntryRow
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.products.domain import Nutrients, ProductId
from foodapp.features.products.repositories.product_view_repository import ProductViewRepository
from foodapp.features.products.repositories.rows import ProductRow
from foodapp.features.recipe_template_integration.views import (
    RecipeTemplateDetailView,
    RecipeTemplateIngredientView,
    RecipeTemplateListItemView,
    RecipeTemplateSearchResult,
)
from foodapp.features.recipe_templates.domain import (
    RecipeTemplate,
    RecipeTemplateId,
    RecipeTemplateImage,
    RecipeTemplateIngredient,
)
from foodapp.features.recipe_templates.queries import (
    SearchRecipeTemplatesQuery,
    TemplateSortingField,
)
from foodapp.features.recipe_templates.rows import (
    RecipeTemplateAllowedSlotRow,
    RecipeTemplateIngredientRow,
    RecipeTemplateRow,
)
from foodapp.features.recipes.rows import RecipeRow
from foodapp.features.units.domain import ProductAmount, ProductUnit, UnitTypeId
from sqlalchemy import case, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

template_id_column: Any = RecipeTemplateRow.id
template_name_column: Any = RecipeTemplateRow.name
template_normalized_name_column: Any = RecipeTemplateRow.normalized_name
allowed_slot_template_id_column: Any = RecipeTemplateAllowedSlotRow.recipe_template_id
allowed_slot_slot_id_column: Any = RecipeTemplateAllowedSlotRow.slot_id
ingredient_template_id_column: Any = RecipeTemplateIngredientRow.recipe_template_id
ingredient_product_id_column: Any = RecipeTemplateIngredientRow.product_id
ingredient_position_column: Any = RecipeTemplateIngredientRow.position
recipe_source_template_id_column: Any = RecipeRow.source_recipe_template_id

FUZZY_SIMILARITY_THRESHOLD = 0.2


class RecipeTemplateViewRepository:
    def __init__(
        self,
        session: AsyncSession,
        cookidoo_mapping_repo: CookidooMappingRepository,
        product_view_repo: ProductViewRepository,
    ) -> None:
        self._session = session
        self._cookidoo_mapping_repo = cookidoo_mapping_repo
        self._product_view_repo = product_view_repo

    async def search(self, query: SearchRecipeTemplatesQuery) -> RecipeTemplateSearchResult:
        base_stmt = self._build_filter_statement(query)
        count_stmt = select(func.count()).select_from(base_stmt.subquery())
        total = (await self._session.execute(count_stmt)).scalar_one()

        ordered_stmt = self._apply_ordering(base_stmt, query)
        paginated_stmt = ordered_stmt.offset((query.pagination.page - 1) * query.pagination.page_size).limit(
            query.pagination.page_size
        )

        template_ids = [row[0] for row in (await self._session.execute(paginated_stmt)).all()]
        templates = await self._fetch_templates_by_ids(template_ids)

        nutrients_map = await self._compute_nutrients(templates)
        cookidoo_mappings = await self._cookidoo_mapping_repo.get_by_template_ids([t.id for t in templates])
        avg_duration_map = await self._fetch_average_durations([t.id for t in templates])

        items = [
            RecipeTemplateListItemView(
                template_id=template.id,
                name=template.name,
                notes=template.notes,
                nutrients_per_portion=nutrients_map.get(
                    template.id,
                    Nutrients(kcal=0, protein=Decimal("0"), fat=Decimal("0"), carbs=Decimal("0")),
                ),
                allowed_slot_ids=template.allowed_slot_ids,
                thumbnail=ImageView(
                    base64=template.image.thumbnail_base64, mime_type=template.image.thumbnail_mime_type
                )
                if template.image
                else None,
                cookidoo_name=cookidoo_mappings[template.id].cookidoo_name
                if template.id in cookidoo_mappings
                else None,
                overnight_cook=template.overnight_cook,
                average_cook_duration_sec=avg_duration_map.get(template.id),
            )
            for template in templates
        ]

        pagination = Pagination(page=query.pagination.page, page_size=query.pagination.page_size, total=total)
        return RecipeTemplateSearchResult(items=items, pagination=pagination)

    async def get_detail(self, template_id: RecipeTemplateId) -> Optional[RecipeTemplateDetailView]:
        templates = await self._fetch_templates_by_ids([template_id.uuid])
        template = next((item for item in templates if item.id == template_id), None)
        if template is None:
            return None

        cookidoo_mapping = await self._cookidoo_mapping_repo.get_by_template_id(template_id)
        ingredient_views = await self._build_ingredient_views(template.ingredients)
        avg_duration_map = await self._fetch_average_durations([template_id])

        return RecipeTemplateDetailView(
            template_id=template.id,
            name=template.name,
            notes=template.notes,
            allowed_slot_ids=template.allowed_slot_ids,
            ingredients=ingredient_views,
            thumbnail=ImageView(base64=template.image.thumbnail_base64, mime_type=template.image.thumbnail_mime_type)
            if template.image
            else None,
            full=ImageView(base64=template.image.full_base64, mime_type=template.image.full_mime_type)
            if template.image
            else None,
            cookidoo_name=cookidoo_mapping.cookidoo_name if cookidoo_mapping else None,
            eat_fresh_only=template.eat_fresh_only,
            overnight_cook=template.overnight_cook,
            average_cook_duration_sec=avg_duration_map.get(template_id),
        )

    def _build_filter_statement(self, query: SearchRecipeTemplatesQuery):
        stmt = select(template_id_column).select_from(RecipeTemplateRow)  # type: ignore[arg-type]

        normalized_column = func.lower(func.unaccent(template_name_column))
        filters = []

        similarity_expr = None
        if query.name:
            normalized_query = self._normalize_query(query.name)
            like_pattern = f"%{normalized_query}%"
            similarity_expr = func.similarity(normalized_column, normalized_query)
            filters.append(
                or_(
                    normalized_column.like(like_pattern),
                    similarity_expr >= FUZZY_SIMILARITY_THRESHOLD,
                )
            )

        if query.allowed_slot_id is not None:
            stmt = stmt.join(
                RecipeTemplateAllowedSlotRow,
                allowed_slot_template_id_column == template_id_column,
            ).where(allowed_slot_slot_id_column == query.allowed_slot_id.uuid)

        ingredient_ids: list[UUID] = []
        if query.ingredient_product_ids:
            ingredient_ids = [product_id.uuid for product_id in query.ingredient_product_ids]
            stmt = stmt.join(
                RecipeTemplateIngredientRow,
                ingredient_template_id_column == template_id_column,
            ).where(ingredient_product_id_column.in_(ingredient_ids))  # type: ignore[arg-type]
            stmt = stmt.group_by(template_id_column, template_normalized_name_column)
            stmt = stmt.having(func.count(func.distinct(ingredient_product_id_column)) == len(set(ingredient_ids)))
        else:
            stmt = stmt.group_by(template_id_column, template_normalized_name_column)

        if filters:
            stmt = stmt.where(*filters)

        return stmt

    def _apply_ordering(self, stmt, query: SearchRecipeTemplatesQuery):
        normalized_column = func.lower(func.unaccent(template_name_column))
        order_by = []

        if query.name:
            normalized_query = self._normalize_query(query.name)
            like_pattern = f"%{normalized_query}%"
            similarity_expr = func.similarity(normalized_column, normalized_query)
            rank_expr = case((normalized_column.like(like_pattern), 0), else_=1)
            order_by.extend([rank_expr, similarity_expr.desc()])

        sort_field = TemplateSortingField.NAME
        sort_order = SortingOrder.ASC
        if query.sorting is not None:
            sort_field = query.sorting.by
            sort_order = query.sorting.order

        if sort_field == TemplateSortingField.LAST_EATEN:
            last_eaten_subquery = (
                select(
                    recipe_source_template_id_column.label("template_id"),  # type: ignore[arg-type]
                    func.max(EatingPlanEntryRow.date).label("last_eaten_at"),
                )
                .select_from(RecipeRow)
                .join(EatingPlanEntryRow, EatingPlanEntryRow.recipe_id == RecipeRow.id)  # type: ignore[arg-type]
                .group_by(recipe_source_template_id_column)
                .subquery()
            )

            stmt = cast(Any, stmt).outerjoin(
                last_eaten_subquery,
                last_eaten_subquery.c.template_id == template_id_column,
            )  # type: ignore[misc]
            last_eaten_column = last_eaten_subquery.c.last_eaten_at
            # Include last_eaten_column in the select list so ORDER BY is allowed with GROUP BY
            stmt = stmt.add_columns(last_eaten_column)
            stmt = stmt.group_by(template_id_column, template_normalized_name_column, last_eaten_column)  # type: ignore[misc]

            if sort_order == SortingOrder.ASC:
                order_by.append(last_eaten_column.asc().nullsfirst())
            else:
                order_by.append(last_eaten_column.desc().nullslast())

            order_by.append(normalized_column.asc())
        elif sort_field == TemplateSortingField.NAME:
            order_by.append(normalized_column.asc() if sort_order == SortingOrder.ASC else normalized_column.desc())

        order_by.append(template_id_column.asc())  # type: ignore[operator]

        return stmt.order_by(*order_by)

    async def _fetch_templates_by_ids(self, template_ids: list[UUID]) -> list[RecipeTemplate]:
        if not template_ids:
            return []

        rows_stmt = select(RecipeTemplateRow).where(template_id_column.in_(template_ids))  # type: ignore[arg-type]
        rows = {row.id: row for row in (await self._session.execute(rows_stmt)).scalars().all()}

        allowed_stmt = select(RecipeTemplateAllowedSlotRow).where(
            allowed_slot_template_id_column.in_(template_ids)  # type: ignore[arg-type]
        )
        allowed_rows = (await self._session.execute(allowed_stmt)).scalars().all()
        allowed_map: dict[UUID, list[MealSlotId]] = defaultdict(list)
        for allowed in allowed_rows:
            allowed_map[allowed.recipe_template_id].append(MealSlotId(allowed.slot_id))

        ingredients_stmt = (
            select(RecipeTemplateIngredientRow)
            .where(ingredient_template_id_column.in_(template_ids))  # type: ignore[arg-type]
            .order_by(  # type: ignore[misc]
                ingredient_template_id_column.asc(),
                ingredient_position_column.asc(),
            )
        )
        ingredient_rows = (await self._session.execute(ingredients_stmt)).scalars().all()
        ingredients_map: dict[UUID, list[RecipeTemplateIngredient]] = defaultdict(list)
        for ingredient in ingredient_rows:
            ingredients_map[ingredient.recipe_template_id].append(
                RecipeTemplateIngredient(
                    product_id=ProductId(ingredient.product_id),
                    amount=ProductAmount(
                        quantity=Decimal(ingredient.quantity),
                        unit=ProductUnit(
                            unit_type_id=UnitTypeId(ingredient.unit_type_id) if ingredient.unit_type_id else None,
                            grams_per_unit=Decimal(ingredient.grams_per_unit),
                        ),
                    ),
                )
            )

        result: list[RecipeTemplate] = []
        for template_id in template_ids:
            row = rows.get(template_id)
            if row is None:
                continue
            image = None
            if row.thumbnail_base64 and row.thumbnail_mime_type and row.full_base64 and row.full_mime_type:
                image = RecipeTemplateImage(
                    thumbnail_base64=row.thumbnail_base64,
                    thumbnail_mime_type=row.thumbnail_mime_type,
                    full_base64=row.full_base64,
                    full_mime_type=row.full_mime_type,
                )
            template = RecipeTemplate(
                id=RecipeTemplateId(row.id),
                name=row.name,
                notes=row.notes,
                allowed_slot_ids=allowed_map.get(row.id, []),
                ingredients=ingredients_map.get(row.id, []),
                image=image,
                eat_fresh_only=row.eat_fresh_only,
                overnight_cook=row.overnight_cook,
            )
            result.append(template)

        return result

    async def _build_ingredient_views(
        self, ingredients: list[RecipeTemplateIngredient]
    ) -> list[RecipeTemplateIngredientView]:
        if not ingredients:
            return []

        product_ids = [ingredient.product_id for ingredient in ingredients]
        product_views = await self._product_view_repo.get_by_ids(product_ids)

        views: list[RecipeTemplateIngredientView] = []
        for ingredient in ingredients:
            product_view = product_views.get(ingredient.product_id)
            if product_view is None:
                raise ValueError(f"Product {ingredient.product_id} not found")
            views.append(
                RecipeTemplateIngredientView(
                    product=product_view,
                    amount=ingredient.amount,
                )
            )

        return views

    async def _compute_nutrients(self, templates: Iterable[RecipeTemplate]) -> dict[RecipeTemplateId, Nutrients]:
        product_ids: set[UUID] = set()
        for template in templates:
            for ingredient in template.ingredients:
                product_ids.add(ingredient.product_id.uuid)

        if not product_ids:
            return {}

        product_stmt = select(ProductRow).where(ProductRow.id.in_(product_ids))  # type: ignore[arg-type]
        product_rows = {row.id: row for row in (await self._session.execute(product_stmt)).scalars().all()}

        nutrients_map: dict[RecipeTemplateId, Nutrients] = {}
        for template in templates:
            total = self._sum_nutrients(template.ingredients, product_rows)
            nutrients_map[template.id] = total
        return nutrients_map

    @staticmethod
    def _sum_nutrients(
        ingredients: Iterable[RecipeTemplateIngredient],
        product_rows: dict[UUID, ProductRow],
    ) -> Nutrients:
        protein = Decimal("0")
        fat = Decimal("0")
        carbs = Decimal("0")
        kcal = 0

        for ingredient in ingredients:
            product = product_rows.get(ingredient.product_id.uuid)
            if product is None:
                continue
            grams = ingredient.amount.to_grams()
            factor = grams / Decimal("100")
            protein += Decimal(product.protein) * factor
            fat += Decimal(product.fat) * factor
            carbs += Decimal(product.carbs) * factor
            kcal_value = (Decimal(product.kcal) * factor).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
            kcal += int(kcal_value)

        return Nutrients(
            protein=protein,
            fat=fat,
            carbs=carbs,
            kcal=kcal,
        )

    async def _fetch_average_durations(
        self, template_ids: list[RecipeTemplateId]
    ) -> dict[RecipeTemplateId, int | None]:
        """Compute average effective duration per recipe template (ended sessions only)."""
        if not template_ids:
            return {}

        # Prefer denormalized recipe_template_id; fallback to recipe.source_recipe_template_id
        template_uuid_list = [tid.uuid for tid in template_ids]
        duration_expr = func.coalesce(
            CookingSessionRow.duration_override_sec,
            func.extract("epoch", func.age(CookingSessionRow.ended_at, CookingSessionRow.started_at)),
        )
        template_expr = func.coalesce(CookingSessionRow.recipe_template_id, RecipeRow.source_recipe_template_id)

        stmt = (
            select(template_expr.label("template_id"), func.avg(duration_expr).label("avg_duration"))
            .select_from(CookingSessionRow)
            .join(RecipeRow, CookingSessionRow.recipe_id == RecipeRow.id)  # type: ignore[arg-type]
            .where(
                template_expr.in_(template_uuid_list),  # type: ignore[arg-type]
                CookingSessionRow.ended_at.isnot(None),  # type: ignore[union-attr]
                CookingSessionRow.started_at.isnot(None),  # type: ignore[union-attr]
            )
            .group_by(template_expr)
        )

        rows = (await self._session.execute(stmt)).all()
        return {
            RecipeTemplateId(row.template_id): int(row.avg_duration) if row.avg_duration is not None else None
            for row in rows
            if row.template_id is not None
        }

    @staticmethod
    def _normalize_query(value: str) -> str:
        return " ".join(value.lower().strip().split())


__all__ = ["RecipeTemplateViewRepository"]
