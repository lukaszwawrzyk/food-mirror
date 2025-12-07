# Domain Design: Shopping

## 1. Overview

This document outlines the domain design for the Shopping feature. The core concept is a dynamic shopping list calculated in real-time based on the user's latest meal plan. The system persists user-specific modifications ("delta") rather than the list itself, ensuring it's always up-to-date.

The design consists of a single feature (bounded context): `shopping`, which handles both the write-model (persisting modifications) and the read-model (calculating and presenting the final list view).

---

## Feature: `shopping`

### 2.1. Overview

The `shopping` feature manages all aspects of the user's shopping list. Its write-side concerns revolve around the `ShoppingListModifications` aggregate. Its read-side is handled by a dedicated view repository that aggregates data from other features to construct a frontend-optimized view model.

### 2.2. Contents for `domain.py`

```python
# foodapp/features/shopping/domain.py

from datetime import date
from typing import Literal, Union, Optional, Annotated
from pydantic import Field, model_validator

from foodapp.core.base_model import BaseModel
from foodapp.core.domain import TypedUUID
from foodapp.features.units import Mass
from foodapp.features.products.domain import ProductId
from foodapp.features.shopping.exceptions import InvalidDateRangeError


# --- Value Objects ---

class DateRange(BaseModel):
    """
    Represents a period of time with a start and end date.
    Used as the logical identifier for a shopping list period. VALUE OBJECT.
    """
    start_date: date
    end_date: date

    @model_validator(mode='after')
    def check_dates(self) -> 'DateRange':
        if self.start_date > self.end_date:
            raise InvalidDateRangeError()
        return self

    def to_key(self) -> str:
        """Creates a deterministic string key for persistence."""
        return f"{self.start_date.isoformat()}_{self.end_date.isoformat()}"


class ProductShoppingListItem(BaseModel):
    """Identifier for a shopping list item sourced from a known product."""
    type: Literal['product'] = 'product'
    product_id: ProductId


class UncataloguedShoppingListItem(BaseModel):
    """Identifier for a shopping list item that is not from the product catalog."""
    type: Literal['uncatalogued'] = 'uncatalogued'
    raw_text: str


ShoppingListItemId = Annotated[
    Union[ProductShoppingListItem, UncataloguedShoppingListItem],
    Field(discriminator='type')
]


# --- Entities ---

class ShoppingListItemChange(BaseModel):
    """
    Represents a single user modification ("delta") to a calculated shopping list. ENTITY.
    Its identity within the aggregate is defined by the `identifier`.
    """
    id: ShoppingListItemId
    overridden_quantity: Optional[Mass] = None
    is_bought: bool = False
    is_removed: bool = False

    # --- Business Rules/Invariants (enforced by Service) ---
    # - overridden_quantity being None means the calculated quantity is used (for plan-based items)
    #   or that no quantity was specified (for uncatalogued items).
    # - For uncatalogued items, overridden_quantity can be None to indicate no quantity.
    # - is_removed means a plan-generated item should be hidden from the list.


# --- Aggregates ---

class ShoppingListModifications(BaseModel):  # AGGREGATE ROOT
    """
    Represents all user modifications for a given shopping list period.
    The aggregate is identified by the DateRange.
    
    Conceptually, an "ad-hoc" item is one that exists within this aggregate's `items`
    but is not present in the transient `CalculatedShoppingList` for the same period.
    This distinction is made at the application/view layer, not persisted.
    """
    date_range: DateRange
    items: list[ShoppingListItemChange] = Field(default_factory=list)

    # --- Business Rules/Invariants (enforced by Service) ---
    # - Within the `items` list, each `identifier` must be unique.
    # - All operations on items for a date_range are transactionally consistent.
    # - A reset operation deletes all items for the date_range.
    # - Ensures that a user cannot modify an item that is no longer part of the
    #   underlying meal plan.


# --- Transient Domain Models (for business logic/validation) ---

class CalculatedShoppingListItem(BaseModel):
    """
    Represents a single item on the shopping list as calculated from the meal plan,
    before any user modifications are applied. TRANSIENT.
    """
    id: ShoppingListItemId
    quantity: Mass


class CalculatedShoppingList(BaseModel):
    """
    Represents the full, pure shopping list calculated from the meal plan.
    This is a transient object used by the service layer for validation. TRANSIENT.
    """
    date_range: DateRange
    items: list[CalculatedShoppingListItem]

```

### 2.3. Contents for `exceptions.py`

```python
# foodapp/features/shopping/exceptions.py

from foodapp.core.domain.exceptions import DomainError


class InvalidDateRangeError(DomainError):
    """Raised when a DateRange is created with invalid dates."""
    pass # todo add mesage key and params


class CannotRestoreAmountForUncataloguedItemError(DomainError):
    """Raised when attempting to restore the default amount for an uncatalogued item."""
    pass

```

### 2.4. Contents for `commands.py`

```python
# foodapp/features/shopping/commands.py

from typing import Optional
from foodapp.core.base_model import BaseModel

from foodapp.features.units import Mass
from foodapp.features.shopping.domain import (
    DateRange,
    ShoppingListItemId,
)


class CreateShoppingListCommand(BaseModel):
    """Command to initialize a shopping list for a specific date range."""
    date_range: DateRange
    carry_over_unpurchased: bool


class AddShoppingListItemCommand(BaseModel):
    """Command to add a new item (product or uncatalogued) to the latest shopping list.
    Quantity is required for product items, but optional for uncatalogued items."""
    id: ShoppingListItemId
    quantity: Optional[Mass]


class ChangeShoppingListItemAmountCommand(BaseModel):
    """Command to update the quantity of an item on the latest shopping list."""
    id: ShoppingListItemId
    quantity: Mass


class RestoreShoppingListItemAmountCommand(BaseModel):
    """Command to restore the calculated quantity for a plan-based item on the latest list."""
    id: ShoppingListItemId


class RemoveShoppingListItemCommand(BaseModel):
    """Command to mark an item as removed from the latest shopping list."""
    id: ShoppingListItemId


class UpdateShoppingListItemBoughtStatusCommand(BaseModel):
    """Command to check or uncheck an item on the latest shopping list."""
    id: ShoppingListItemId
    is_bought: bool


class UpdateUncataloguedItemNameCommand(BaseModel):
    """Command to update the name of an uncatalogued item."""
    old_name: str
    new_name: str


class ResetShoppingListCommand(BaseModel):
    """Command to delete all user modifications for the latest shopping list."""
    pass

```

### 2.5. Contents for `queries.py`

```python
# foodapp/features/shopping/queries.py

from foodapp.core.base_model import BaseModel


class GetLatestShoppingListQuery(BaseModel):
    """Query to retrieve the latest calculated shopping list."""
    pass


class GetCurrentUnpurchasedItemsQuery(BaseModel):
    """
    Query to check for un-bought items on the most recent shopping list.
    Used to determine if the "carry over" prompt should be shown to the user.
    """
    pass

```

### 2.6. Contents for `views.py`

```python
# foodapp/features/shopping/views.py

from datetime import date
from typing import Optional
from pydantic import Field

from foodapp.core.base_model import BaseModel
from foodapp.features.units import Mass
from foodapp.features.shopping.domain import DateRange, ShoppingListItemId
from foodapp.features.product_categories.domain import ProductCategory


class ItemSourceView(BaseModel):
    """
    Provides a breakdown of which meal an ingredient is for.
    Used for the "show sources" feature in the UI.
    """
    recipe_name: str
    planned_date: date
    quantity: Mass


class ShoppingListItemView(BaseModel):
    """
    Represents a single, display-ready item on the shopping list.
    Quantity is optional for uncatalogued items without a specified amount.
    """
    id: ShoppingListItemId
    name: str
    quantity: Optional[Mass]
    is_bought: bool
    is_overridden: bool
    sources: list[ItemSourceView]


class ShoppingListCategoryView(BaseModel):
    """
    Represents a category (e.g., "Dairy", "Vegetables") containing a list of items.
    The `category` field is None for the special group of "Uncatalogued" items.
    """
    category: Optional[ProductCategory]
    items: list[ShoppingListItemView]


class ShoppingListView(BaseModel):
    """
    The top-level view model for the entire shopping list screen.
    """
    date_range: DateRange
    categories: list[ShoppingListCategoryView]

```

---

## 3. Service Layer Design

### 3.1. Overview

This section outlines the design of the service layer, including the application service, domain repositories, and view repositories. The design adheres to the Clean Architecture principles defined in `architecture-backend.md`, ensuring a clear separation of concerns between business logic, data persistence, and data presentation.

### 3.2. Refactoring of Commands & Queries

As per the guidelines, all command and query objects with a single argument or no arguments are removed. Their purpose is fulfilled by passing parameters directly to the service and repository methods. This simplifies the domain model and reduces boilerplate.

#### 3.2.1. Updated `commands.py`

The command list is simplified. `Restore...`, `Remove...`, and `Reset...` commands are no longer needed as dedicated classes.

```python
# foodapp/features/shopping/commands.py

from foodapp.core.base_model import BaseModel
from foodapp.features.units import Mass
from foodapp.features.shopping.domain import (
    DateRange,
    ShoppingListItemId,
)


class CreateShoppingListCommand(BaseModel):
    """Command to initialize a shopping list for a specific date range."""
    date_range: DateRange
    carry_over_unpurchased: bool


class AddShoppingListItemCommand(BaseModel):
    """Command to add a new item (product or uncatalogued) to the latest shopping list.
    Quantity is required for product items, but optional for uncatalogued items."""
    id: ShoppingListItemId
    quantity: Optional[Mass]


class ChangeShoppingListItemAmountCommand(BaseModel):
    """Command to update the quantity of an item on the latest shopping list."""
    id: ShoppingListItemId
    quantity: Mass


class UpdateShoppingListItemBoughtStatusCommand(BaseModel):
    """Command to check or uncheck an item on the latest shopping list."""
    id: ShoppingListItemId
    is_bought: bool

```

#### 3.2.2. Updated `queries.py`

All query objects have been removed as their corresponding repository methods now accept direct parameters or none at all. The `queries.py` file is no longer needed for this feature.

### 3.3. Contents for `repository.py`

This file defines the interface for persisting the `ShoppingListModifications` aggregate.

```python
# foodapp/features/shopping/repository.py

from typing import Optional

from foodapp.features.shopping.domain import DateRange, ShoppingListModifications


class ShoppingListModificationsRepository:
    def get_by_date_range(self, date_range: DateRange) -> Optional[ShoppingListModifications]:
        ...

    def get_latest(self) -> Optional[ShoppingListModifications]:
        ...

    def save(self, aggregate: ShoppingListModifications) -> None:
        ...
```

### 3.4. Contents for `service.py`

The service orchestrates the business logic for all write operations.

```python
# foodapp/features/shopping/service.py

class ShoppingListService:
    def create_shopping_list(self, cmd: CreateShoppingListCommand) -> None:
        ...

    def add_item(self, cmd: AddShoppingListItemCommand) -> None:
        """
        Adds a new item to the latest shopping list.
        Validates that:
        - Product items (type='product') must have a quantity
        - Uncatalogued items (type='uncatalogued') can have optional quantity
        """
        ...

    def change_item_amount(self, cmd: ChangeShoppingListItemAmountCommand) -> None:
        ...

    def restore_item_amount(self, item_id: ShoppingListItemId) -> None:
        ...

    def remove_item(self, item_id: ShoppingListItemId) -> None:
        ...

    def update_item_bought_status(self, cmd: UpdateShoppingListItemBoughtStatusCommand) -> None:
        ...

    def reset_shopping_list(self) -> None:
        ...

    def delete_latest_list(self) -> None:
        ...

    def update_uncatalogued_item_name(self, cmd: UpdateUncataloguedItemNameCommand) -> None:
        ...
```

### 3.5. Contents for `view_repository.py`

This repository is responsible for all read operations, assembling the final `ShoppingListView` for the frontend.

```python
# foodapp/features/shopping/view_repository.py

from typing import Optional

from foodapp.features.shopping.views import ShoppingListItemView, ShoppingListView


class ShoppingListViewRepository:
    def get_latest_shopping_list(self) -> Optional[ShoppingListView]:
        ...
```

---

## 4. Use Case Fulfillment

This section maps the user stories from the PRD to the designed service and repository methods, ensuring all requirements are covered.

- **SUS-001: View the latest shopping list**
  - **Flow:** The API endpoint calls `ShoppingListViewRepository.get_latest_shopping_list()`.
  - **Details:** This method will orchestrate fetching the latest `ShoppingListModifications`, calculating the `CalculatedShoppingList` from the `EatingPlan`, merging them, enriching with product/category data, and returning the final `ShoppingListView`.

- **SUS-002: Reset user modifications on a list**
  - **Flow:** The API endpoint calls `ShoppingListService.reset_shopping_list()`.
  - **Details:** The service will find the latest `ShoppingListModifications` aggregate, clear its `items` collection, and save it.

- **SUS-003: Carry over unpurchased items to a new list**
  - **Flow:** The API endpoint calls `ShoppingListService.create_shopping_list(cmd)` with `carry_over_unpurchased=True`.
  - **Details:** The `ShoppingListService` will first call `ShoppingListModificationsRepository.get_latest()` to find the previous list's modifications. It will then calculate the `CalculatedShoppingList` for that same previous period. By merging these two, it will determine which items were not bought and add them as new `ShoppingListItemChange` entries to the newly created aggregate.

- **SUS-004: View detailed source of an ingredient**
  - **Flow:** Fulfilled by `ShoppingListViewRepository.get_latest_shopping_list()`.
  - **Details:** The `sources` field within each `ShoppingListItemView` will be calculated and populated by this method during the view assembly process.

- **SUS-005: Mark an item as purchased**
  - **Flow:** The API endpoint calls `ShoppingListService.update_item_bought_status(cmd)`.
  - **Details:** The service finds the latest aggregate, locates the specific `ShoppingListItemChange` by its ID, and updates the `is_bought` flag.

- **SUS-006: Manually edit the quantity of an item**
  - **Flow:** The API endpoint calls `ShoppingListService.change_item_amount(cmd)`.
  - **Details:** The service validates that the item exists in the `CalculatedShoppingList`, finds the aggregate, and updates or creates a `ShoppingListItemChange` with the `overridden_quantity`.

- **SUS-007: Add an ad-hoc item to the list**
  - **Flow:** The API endpoint calls `ShoppingListService.add_item(cmd)`.
  - **Details:** The service handles the addition of both `ProductShoppingListItem` (for catalogued products) and `UncataloguedShoppingListItem` (for free-text entries). It finds the latest aggregate and adds a new `ShoppingListItemChange` to its `items` list, ensuring the ID is unique. If this item was not on the original calculated list, it is considered an ad-hoc addition.

- **SUS-008: Remove an item from the list**
  - **Flow:** The API endpoint calls `ShoppingListService.remove_item(item_id)`.
  - **Details:** The service finds the latest aggregate and updates the corresponding `ShoppingListItemChange`, setting its `is_removed` flag to `true`.

- **SUS-009: Restore default quantity of an item**
  - **Flow:** The API endpoint calls `ShoppingListService.restore_item_amount(item_id)`.
  - **Details:** The service validates that the item is not an `UncataloguedShoppingListItem`, finds the aggregate, and sets `overridden_quantity` to `None` for the corresponding `ShoppingListItemChange`.

- **SUS-010: Delete the latest shopping list**
  - **Flow:** The API endpoint calls `ShoppingListService.delete_latest_list()`.
  - **Details:** The service finds the latest `ShoppingListModifications` aggregate and instructs the repository to delete it, effectively removing the list and all its associated changes.

- **SUS-011: Correct a typo in an uncatalogued item**
  - **Flow:** The API endpoint calls `ShoppingListService.update_uncatalogued_item_name(cmd)`.
  - **Details:** The service finds the latest aggregate, locates the `UncataloguedShoppingListItem` by its `old_name`, validates that an item with `new_name` does not already exist, and updates its `raw_text`.
