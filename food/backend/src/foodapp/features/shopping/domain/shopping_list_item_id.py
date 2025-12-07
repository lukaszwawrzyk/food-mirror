# gazelle:ignore all

from typing import Annotated, Literal, Self, Union

from foodapp.core.base_model import BaseModel
from foodapp.features.products.domain import ProductId
from foodapp.features.shopping.exceptions import ShoppingListItemInvalidError
from pydantic import ConfigDict, Field, model_validator


class ProductShoppingListItem(BaseModel):
    model_config = ConfigDict(frozen=True)

    type: Literal["product"] = "product"
    product_id: ProductId

    def __eq__(self, other: object) -> bool:
        if not isinstance(other, ProductShoppingListItem):
            return False
        return self.product_id == other.product_id

    def __hash__(self) -> int:
        return hash(("product", self.product_id))

    def __str__(self) -> str:
        return str(self.product_id.uuid)


class UncataloguedShoppingListItem(BaseModel):
    model_config = ConfigDict(frozen=True)

    type: Literal["uncatalogued"] = "uncatalogued"
    raw_text: str

    @model_validator(mode="after")
    def validate_raw_text(self) -> Self:
        if not self.raw_text or not self.raw_text.strip():
            raise ShoppingListItemInvalidError()
        return self

    def __eq__(self, other: object) -> bool:
        if not isinstance(other, UncataloguedShoppingListItem):
            return False
        return self.raw_text.lower().strip() == other.raw_text.lower().strip()

    def __hash__(self) -> int:
        return hash(("uncatalogued", self.raw_text.lower().strip()))

    def __str__(self) -> str:
        return self.raw_text


ShoppingListItemId = Annotated[
    Union[ProductShoppingListItem, UncataloguedShoppingListItem], Field(discriminator="type")
]
