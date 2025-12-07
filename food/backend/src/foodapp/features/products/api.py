from __future__ import annotations

from typing import Annotated, Optional

from fastapi import APIRouter, Depends, Query, Response
from foodapp.core.db import get_session
from foodapp.core.errors.http_status import HttpStatus
from foodapp.core.query_models import Paginated, PaginationQuery, SortingOrder, SortingQuery
from foodapp.features.product_categories.api import get_product_categories_api
from foodapp.features.product_categories.commands import CreateCategoryCommand, UpdateCategoryCommand
from foodapp.features.product_categories.domain import ProductCategoryId
from foodapp.features.product_categories.wiring import ProductCategoriesApi
from foodapp.features.products.domain import Product, ProductId
from foodapp.features.products.dtos import (
    CreateProductCategoryRequest,
    CreateProductRequest,
    UpdateProductCategoryRequest,
    UpdateProductRequest,
)
from foodapp.features.products.queries import (
    ListProductCategoriesQuery,
    ListProductsQuery,
    ProductCategorySortBy,
    ProductSortBy,
)
from foodapp.features.products.views import ProductCategoryView
from foodapp.features.products.wiring import ProductsApi, clean_name
from foodapp.features.storage_locations.api import get_storage_locations_api
from foodapp.features.storage_locations.wiring import StorageLocationsApi
from foodapp.features.users.dependencies import get_current_user_context
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(dependencies=[Depends(get_current_user_context)])


async def get_products_api(
    session: AsyncSession = Depends(get_session),
    product_categories_api: ProductCategoriesApi = Depends(get_product_categories_api),
    storage_locations_api: StorageLocationsApi = Depends(get_storage_locations_api),
) -> ProductsApi:
    return ProductsApi(session, product_categories_api, storage_locations_api)


@router.get("", response_model=Paginated[Product])
async def list_products(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    sort_by: ProductSortBy = Query(default=ProductSortBy.NAME),
    sort_order: SortingOrder = Query(default=SortingOrder.ASC),
    query: Optional[str] = Query(default=None),
    category_id: Annotated[Optional[list[ProductCategoryId]], Query()] = None,
    include_archived: bool = Query(default=False),
    api: ProductsApi = Depends(get_products_api),
) -> Paginated[Product]:
    if category_id is None:
        category_id = []
    query_obj = ListProductsQuery(
        pagination=PaginationQuery(page=page, page_size=page_size),
        sorting=SortingQuery(by=sort_by, order=sort_order),
        query=query,
        category_ids=category_id,
        include_archived=include_archived,
    )
    return await api.product_list_repo.list_products(query_obj)


@router.post("", response_model=Product, status_code=HttpStatus.CREATED)
async def create_product(
    request: CreateProductRequest,
    api: ProductsApi = Depends(get_products_api),
) -> Product:
    return await api.product_service.create_product(request.to_command())


@router.get("/categories", response_model=Paginated[ProductCategoryView])
async def list_categories(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=1000),
    query: Optional[str] = Query(default=None),
    with_counts: bool = Query(default=True),
    api: ProductsApi = Depends(get_products_api),
) -> Paginated[ProductCategoryView]:
    query_obj = ListProductCategoriesQuery(
        pagination=PaginationQuery(page=page, page_size=page_size),
        sorting=SortingQuery(by=ProductCategorySortBy.NAME, order=SortingOrder.ASC),
        query=query,
        with_counts=with_counts,
    )
    return await api.category_list_repo.list_categories(query_obj)


@router.post("/categories", response_model=ProductCategoryView, status_code=HttpStatus.CREATED)
async def create_category(
    request: CreateProductCategoryRequest,
    api: ProductsApi = Depends(get_products_api),
) -> ProductCategoryView:
    command = CreateCategoryCommand(
        name=clean_name(request.name),
        default_storage_location_id=request.default_storage_location_id,
    )
    category = await api.category_service.create_category(command)
    return ProductCategoryView.from_domain(category)


@router.get("/categories/{category_id}", response_model=ProductCategoryView)
async def get_category(
    category_id: ProductCategoryId,
    with_counts: bool = False,
    api: ProductsApi = Depends(get_products_api),
) -> ProductCategoryView:
    category = await api.category_service.get_category(category_id)
    product_count = None
    if with_counts:
        product_count = await api.product_service.category_product_count(category_id)
    return ProductCategoryView.from_domain(category, product_count=product_count)


@router.patch("/categories/{category_id}", response_model=ProductCategoryView)
async def update_category(
    category_id: ProductCategoryId,
    request: UpdateProductCategoryRequest,
    api: ProductsApi = Depends(get_products_api),
) -> ProductCategoryView:
    command = UpdateCategoryCommand(
        id=category_id,
        name=clean_name(request.name),
        default_storage_location_id=request.default_storage_location_id,
    )
    category = await api.category_service.update_category(command)
    return ProductCategoryView.from_domain(category)


@router.delete("/categories/{category_id}", status_code=HttpStatus.NO_CONTENT)
async def delete_category(
    category_id: ProductCategoryId,
    api: ProductsApi = Depends(get_products_api),
) -> Response:
    await api.category_service.delete_category(category_id)
    return Response(status_code=HttpStatus.NO_CONTENT)


@router.get("/{product_id}", response_model=Product)
async def get_product(
    product_id: ProductId,
    api: ProductsApi = Depends(get_products_api),
) -> Product:
    return await api.product_service.get_product(product_id)


@router.patch("/{product_id}", response_model=Product)
async def update_product(
    product_id: ProductId,
    request: UpdateProductRequest,
    api: ProductsApi = Depends(get_products_api),
) -> Product:
    return await api.product_service.update_product(request.to_command(product_id))


@router.delete("/{product_id}", status_code=HttpStatus.NO_CONTENT)
async def delete_product(
    product_id: ProductId,
    api: ProductsApi = Depends(get_products_api),
) -> None:
    await api.product_service.delete_product(product_id)


@router.post("/{product_id}/archive", response_model=Product)
async def archive_product(
    product_id: ProductId,
    api: ProductsApi = Depends(get_products_api),
) -> Product:
    return await api.product_service.archive_product(product_id)


@router.post("/{product_id}/unarchive", response_model=Product)
async def unarchive_product(
    product_id: ProductId,
    api: ProductsApi = Depends(get_products_api),
) -> Product:
    return await api.product_service.unarchive_product(product_id)
