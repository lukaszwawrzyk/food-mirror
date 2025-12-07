from __future__ import annotations

from typing import Any, Optional

from foodapp.core.base_model import BaseModel
from foodapp.features.products.commands import (
    CreateProductCommand,
    UpdateProductCommand,
)
from foodapp.features.products.domain import (
    Nutrients,
    ProductCategoryId,
    ProductId,
    ProductUnits,
)
from foodapp.features.storage_locations.domain import StorageLocationId
from pydantic import Field, field_validator


def _strip_and_collapse(value: str) -> str:
    return " ".join(value.strip().split())


class CreateProductCategoryRequest(BaseModel):
    name: str = Field(min_length=1, max_length=140)
    default_storage_location_id: Optional[StorageLocationId] = None

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _strip_and_collapse(value)


class UpdateProductCategoryRequest(BaseModel):
    name: str = Field(min_length=1, max_length=140)
    default_storage_location_id: Optional[StorageLocationId] = None

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _strip_and_collapse(value)


class CreateProductRequest(BaseModel):
    name: str = Field(min_length=1, max_length=140)
    category_id: Optional[ProductCategoryId] = None
    nutrients: Nutrients
    units: ProductUnits = Field(default_factory=ProductUnits)
    storage_location_id_override: Optional[StorageLocationId] = None

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _strip_and_collapse(value)

    def to_command(self) -> CreateProductCommand:
        return CreateProductCommand(
            name=self.name,
            category_id=self.category_id if self.category_id else None,
            nutrients=self.nutrients,
            units=self.units,
            storage_location_id_override=self.storage_location_id_override,
        )


class UpdateProductRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=140)
    category_id: Optional[ProductCategoryId] = None
    nutrients: Optional[Nutrients] = None
    units: Optional[ProductUnits] = None
    storage_location_id_override: Optional[StorageLocationId] = None

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return _strip_and_collapse(value)

    def to_command(self, product_id: ProductId) -> UpdateProductCommand:
        # Only include fields that were explicitly set in the request
        fields: dict[str, Any] = {"id": product_id}
        if "name" in self.model_fields_set:
            fields["name"] = self.name
        if "category_id" in self.model_fields_set:
            fields["category_id"] = self.category_id
        if "nutrients" in self.model_fields_set:
            fields["nutrients"] = self.nutrients
        if "units" in self.model_fields_set:
            fields["units"] = self.units
        if "storage_location_id_override" in self.model_fields_set:
            fields["storage_location_id_override"] = self.storage_location_id_override
        return UpdateProductCommand(**fields)
