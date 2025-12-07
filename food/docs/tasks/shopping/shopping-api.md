# API Specification: Shopping

This document defines the REST API for the Shopping feature. The API is designed to support a dynamic, real-time shopping list that is calculated from the user's meal plan, while persisting only user-specific modifications.

---

## 1. Endpoints

### 1.1. Get the Latest Shopping List

-   **Endpoint:** `GET /shopping/latest`
-   **Description:** Retrieves the complete, calculated shopping list for the most recent period with planned meals. This is the primary endpoint for viewing the list.
-   **Input:** None
-   **Output:** `ShoppingListView` (returns `null` when no shopping list exists yet)

### 1.2. Create Shopping List for a New Period

-   **Endpoint:** `POST /shopping`
-   **Description:** Initializes a shopping list for a new date range, with an option to carry over unpurchased items from the previous list.
-   **Input:** `CreateShoppingListRequest`
-   **Output:** `204 No Content`

### 1.3. Add a New Item to the List

-   **Endpoint:** `POST /shopping/latest/items`
-   **Description:** Adds a new item to the latest shopping list. This can be an uncatalogued item (e.g., "Paper towels") or an existing product from the catalog. Quantity is required for catalogued products but optional for uncatalogued items.
-   **Input:** `AddItemRequest`
-   **Output:** `204 No Content`

### 1.4. Update Item Amount

-   **Endpoint:** `POST /shopping/latest/items/amount`
-   **Description:** Updates the quantity of an existing item on the latest list.
-   **Input:** `ChangeItemAmountRequest`
-   **Output:** `204 No Content`

### 1.5. Update Item Bought Status

-   **Endpoint:** `POST /shopping/latest/items/bought`
-   **Description:** Updates the "bought" status of an existing item on the latest list.
-   **Input:** `ChangeItemBoughtStatusRequest`
-   **Output:** `204 No Content`

### 1.6. Remove an Item from the List

-   **Endpoint:** `POST /shopping/latest/items/remove`
-   **Description:** Marks an item as "removed" from the latest shopping list. The item will be hidden from view unless the list is reset.
-   **Input:** `RemoveItemRequest`
-   **Output:** `204 No Content`

### 1.7. Reset Item Amount

-   **Endpoint:** `POST /shopping/latest/items/amount/reset`
-   **Description:** Reverts a manually overridden quantity for a plan-based item back to its original, calculated amount.
-   **Input:** `ResetItemAmountRequest`
-   **Output:** `204 No Content`

### 1.8. Reset the Shopping List

-   **Endpoint:** `POST /shopping/latest/reset`
-   **Description:** Deletes all user modifications for the latest shopping list, reverting it to its pure, calculated state based on the meal plan.
-   **Input:** None
-   **Output:** `204 No Content`

### 1.9. Delete the Latest Shopping List

-   **Endpoint:** `DELETE /shopping/latest`
-   **Description:** Permanently deletes the latest shopping list and all its modifications.
-   **Input:** None
-   **Output:** `204 No Content`

### 1.10. Update Uncatalogued Item Name

-   **Endpoint:** `PATCH /shopping/latest/items/uncatalogued-name`
-   **Description:** Updates the name (raw text) of an uncatalogued item on the latest shopping list. This is primarily used for correcting typos.
-   **Input:** `ChangeUncataloguedItemNameRequest`
-   **Output:** `204 No Content`

### 1.11. Get Unpurchased Items (for Carry-over)

-   **Endpoint:** `GET /shopping/latest/items/unpurchased`
-   **Description:** Retrieves all items from the latest shopping list that are not marked as bought. Used by the frontend to prompt the user to carry over unpurchased items to a new list.
-   **Input:** None
-   **Output:** `UnpurchasedItemsResponse`

---

## 2. Pydantic Types

These are the Data Transfer Objects (DTOs) used for API requests. Response objects are primarily the `View` models defined in `foodapp.features.shopping.views`.

### 2.1. Shared Types

These types are reused across multiple request objects.

```python
# foodapp/features/shopping/dtos.py

from foodapp.core.base_model import BaseModel
from foodapp.features.shopping.commands import (
    AddShoppingListItemCommand,
    ChangeShoppingListItemAmountCommand,
    ChangeShoppingListItemBoughtStatusCommand,
    ChangeUncataloguedItemNameCommand,
    CreateShoppingListCommand,
)
from foodapp.features.shopping.domain import (
    DateRange,
    ShoppingListItem,
    ShoppingListItemId,
)
from foodapp.features.units.domain import Mass

# Note: ShoppingListItemId is imported from the domain layer and has the
# following structure:
#
# class ProductShoppingListItem(BaseModel):
#     type: Literal['product'] = 'product'
#     product_id: ProductId
#
# class UncataloguedShoppingListItem(BaseModel):
#     type: Literal['uncatalogued'] = 'uncatalogued'
#     raw_text: str
#
# ShoppingListItemId = Annotated[
#     Union[ProductShoppingListItem, UncataloguedShoppingListItem],
#     Field(discriminator='type')
# ]
```

### 2.2. Request DTOs

```python
class CreateShoppingListRequest(BaseModel):
    """Request to initialize a shopping list for a new period."""
    date_range: DateRange
    carry_over_unpurchased: bool = False

    def to_command(self) -> CreateShoppingListCommand:
        return CreateShoppingListCommand(
            date_range=self.date_range,
            carry_over_unpurchased=self.carry_over_unpurchased,
        )


class AddItemRequest(BaseModel):
    """Request to add a new item to the latest list.
    Quantity is required for product items, optional for uncatalogued items."""
    id: ShoppingListItemId
    quantity: Optional[Mass]

    def to_command(self) -> AddShoppingListItemCommand:
        return AddShoppingListItemCommand(id=self.id, quantity=self.quantity)


class ChangeItemAmountRequest(BaseModel):
    """Request to update an item's quantity."""
    id: ShoppingListItemId
    quantity: Mass

    def to_command(self) -> ChangeShoppingListItemAmountCommand:
        return ChangeShoppingListItemAmountCommand(id=self.id, quantity=self.quantity)


class ChangeItemBoughtStatusRequest(BaseModel):
    """Request to update an item's bought status."""
    id: ShoppingListItemId
    is_bought: bool

    def to_command(self) -> ChangeShoppingListItemBoughtStatusCommand:
        return ChangeShoppingListItemBoughtStatusCommand(id=self.id, is_bought=self.is_bought)


class RemoveItemRequest(BaseModel):
    """Request to remove an item from the list."""
    id: ShoppingListItemId


class ResetItemAmountRequest(BaseModel):
    """Request to restore the default amount for a plan-based item."""
    id: ShoppingListItemId


class ChangeUncataloguedItemNameRequest(BaseModel):
    """Request to update the name of an uncatalogued item."""
    old_name: str
    new_name: str


class UnpurchasedItemsResponse(BaseModel):
    """Response containing all unpurchased items from the latest shopping list."""
    items: list[ShoppingListItem]

```

`ShoppingListItem` is the domain view used across the shopping feature and contains `id`, `quantity` (optional for uncatalogued items), and `is_bought` fields. The service only returns items that are not marked as bought, so `is_bought` is always `False` in this response.

### 2.3. Response DTOs

The primary response object is the `ShoppingListView` from `views.py`, which provides a complete, structured model for the frontend.

```python
# foodapp/features/shopping/views.py

class ShoppingListView(BaseModel):
    """
    The top-level view model for the entire shopping list screen.
    """
    date_range: DateRange
    categories: list[ShoppingListCategoryView]

# Other view models like ShoppingListCategoryView, ShoppingListItemView,
# and ItemSourceView are nested within this structure.
```

---

## 3. Use Case Mapping

This section maps the user stories from the PRD to the API endpoints that fulfill them.

| ID          | User Story                                 | API Endpoint(s)                                    | How it's fulfilled                                                                                                                                                             |
| :---------- | :----------------------------------------- | :------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **SUS-001** | View the latest shopping list              | `GET /shopping/latest`                             | The frontend calls this endpoint to get the fully calculated and merged shopping list view, reflecting the latest meal plan and all user modifications.                          |
| **SUS-002** | Reset user modifications on a list         | `POST /shopping/latest/reset`                      | The user confirms a warning in the UI, which then triggers a call to this endpoint to delete all `ShoppingListUserChange` records for the current period.                         |
| **SUS-003** | Carry over unpurchased items to a new list | `POST /shopping`, `GET /shopping/latest/items/unpurchased` | When viewing a new list, frontend calls `/latest/items/unpurchased` to check for items to carry over. If items exist, frontend prompts the user and calls `POST /shopping` with `carry_over_unpurchased: true`. |
| **SUS-004** | View detailed source of an ingredient      | `GET /shopping/latest`                             | The `ShoppingListView` response contains a `sources` array for each item, which the frontend can display when an item is expanded.                                               |
| **SUS-005** | Mark an item as purchased                  | `POST /shopping/latest/items/bought` | The user checks an item, and the frontend sends a request with the `id` and `is_bought: true`.                                                                                |
| **SUS-006** | Manually edit the quantity of an item      | `POST /shopping/latest/items/amount`        | The user edits a quantity, and the frontend sends a request with the `id` and the new `quantity`.                                                                              |
| **SUS-007** | Add an ad-hoc item to the list             | `POST /shopping/latest/items`                      | The user adds a new item, and the frontend sends its details (`id` with `type: 'uncatalogued'` and `quantity`) to this endpoint.                                                |
| **SUS-008** | Remove an item from the list               | `POST /shopping/latest/items/remove`               | The user deletes an item, and the frontend sends a `RemoveItemRequest` with the item's `id`. The backend service sets the `is_removed` flag to true.                          |
| **SUS-009** | Restore default quantity of an item        | `POST /shopping/latest/items/amount/reset`       | For a plan-based item with an overridden quantity, the UI shows a "restore" button, which calls this endpoint with a `ResetItemAmountRequest` to clear the override.        |
| **SUS-010** | Delete the latest shopping list            | `DELETE /shopping/latest`                          | The user confirms deletion in the UI, which calls this endpoint to permanently remove the latest list and all its associated modifications.                                 |
| **SUS-011** | Correct a typo in an uncatalogued item     | `PATCH /shopping/latest/items/uncatalogued-name`   | The user edits the name of an uncatalogued item. The frontend sends the old and new name. The backend performs an atomic update.                                        |
