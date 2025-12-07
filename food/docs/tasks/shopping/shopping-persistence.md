# Persistence Layer: Shopping

## 1. Overview

This document outlines the persistence strategy for the `shopping` feature. The design follows a CQRS-like pattern, separating the write model (user modifications) from the read model (the final, calculated shopping list view).

The core of the persistence layer is a two-table schema. A parent table, `shopping_lists`, explicitly marks the existence of a shopping list for a given date range. A child table, `shopping_list_item_changes`, stores only the "delta" of user actions relative to the dynamically calculated shopping list. This approach ensures a list can exist even without any modifications, solving ambiguity around which list is the "latest".

A dedicated `ShoppingListModificationsRepository` manages the lifecycle of the `ShoppingListModifications` aggregate for write operations. A separate, performance-optimized `ShoppingListViewRepository` is responsible for assembling the complete, frontend-ready `ShoppingListView` by directly querying across multiple database tables.

---

## Feature: `shopping`

### 2.1. Overview

Persistence for the `shopping` feature revolves around storing and retrieving user modifications (`ShoppingListModifications`). The schema uses a parent `shopping_lists` table to anchor the aggregate in a specific date range, and a child `shopping_list_item_changes` table to store all individual item modifications. This normalized structure is efficient for both creating new lists and querying modifications for a given period. The read-model repository is optimized for performance, using a single, comprehensive SQL query to build the final view, minimizing database roundtrips.

**Note on null quantities**: The `overridden_quantity` field in `shopping_list_item_changes` can be `NULL` for two distinct reasons:
1. For plan-based items (those with `product_id` from the meal plan): `NULL` means "use the calculated quantity from the plan"
2. For uncatalogued items (those with `raw_text`): `NULL` means "no quantity was specified by the user"

### 2.2. Contents for `rows.py`

```python
# foodapp/features/shopping/rows.py

from datetime import date, datetime
from typing import Optional
from uuid import UUID, uuid4

from sqlalchemy import (
    CheckConstraint,
    Column,
    Date,
    DateTime,
    DECIMAL,
    ForeignKey,
    Index,
    TEXT,
    UniqueConstraint,
)
from sqlmodel import Field, SQLModel


class ShoppingListRow(SQLModel, table=True):
    """
    Represents the existence of a shopping list for a specific date range.
    Acts as the parent entity for all modifications.
    """
    __tablename__ = "shopping_lists"

    id: UUID = Field(default_factory=uuid4, primary_key=True)

    # --- DateRange Value Object Mapping ---
    start_date: date = Field(sa_column=Column(Date, nullable=False))
    end_date: date = Field(sa_column=Column(Date, nullable=False))

    created_at: datetime = Field(
        sa_column=Column(DateTime, default=datetime.utcnow, nullable=False)
    )

    __table_args__ = (
        # Ensures that only one list can exist for a given date range.
        UniqueConstraint("start_date", "end_date", name="uq_shopping_list_date_range"),
        # Optimizes finding the latest list.
        Index("ix_shopping_lists_end_date", "end_date"),
    )


class ShoppingListItemChangeRow(SQLModel, table=True):
    """
    Represents a single persisted user modification to a shopping list item.
    Each row is linked to a parent ShoppingListRow.
    """
    __tablename__ = "shopping_list_item_changes"

    # Surrogate primary key for the row itself.
    id: UUID = Field(default_factory=uuid4, primary_key=True)

    # Foreign key to the parent list.
    shopping_list_id: UUID = Field(
        sa_column=Column(
            UUID, ForeignKey("shopping_lists.id"), nullable=False, index=True
        )
    )

    # --- ShoppingListItemId Discriminated Union Mapping ---
    # The type of item is implicitly determined by which of these two columns
    # is non-NULL. A CHECK constraint ensures exactly one is set.
    product_id: Optional[UUID] = Field(
        default=None, sa_column=Column(UUID, ForeignKey("products.id"), nullable=True)
    )
    raw_text: Optional[str] = Field(sa_column=Column(TEXT, nullable=True))

    # --- Mass Value Object Mapping ---
    # The overridden quantity, stored in grams.
    # For plan-based items: None means use calculated quantity.
    # For uncatalogued items: None means no quantity was specified.
    overridden_quantity: Optional[float] = Field(
        default=None, sa_column=Column(DECIMAL, nullable=True)
    )

    # --- Entity State ---
    is_bought: bool = Field(default=False, nullable=False)
    is_removed: bool = Field(default=False, nullable=False)

    __table_args__ = (
        # Enforces that a product can only appear once per list.
        UniqueConstraint(
            "shopping_list_id",
            "product_id",
            name="uq_shopping_list_item_product",
        ),
        # Enforces that a raw text item can only appear once per list.
        UniqueConstraint(
            "shopping_list_id",
            "raw_text",
            name="uq_shopping_list_item_raw_text",
        ),
        # Enforces that an item is either a product or an uncatalogued item, but not both.
        # (product_id IS NULL) != (raw_text IS NULL) is a concise way to say XOR.
        CheckConstraint(
            "(product_id IS NULL) != (raw_text IS NULL)",
            name="ck_shopping_list_item_changes_identifier_type",
        ),
    )
```

### 2.3. Contents for `repository.py`

```python
# foodapp/features/shopping/repository.py

from typing import Optional

from foodapp.features.shopping.domain import DateRange, ShoppingListModifications


class ShoppingListModificationsRepository:
    """
    Manages the persistence of the ShoppingListModifications aggregate.
    """
    async def save(self, aggregate: ShoppingListModifications) -> None:
        """
        Persists the entire state of the aggregate for its date range.
        Implements a 'delete-all-then-insert-all' strategy within a transaction
        to ensure consistency.
        """
        ...

    async def get_by_date_range(self, date_range: DateRange) -> Optional[ShoppingListModifications]:
        """
        Retrieves an aggregate by its DateRange.
        This is the primary method for loading a specific list for modification
        or checking for its existence before creation.
        Returns None if no list is found for the given range.
        """
        ...

    async def get_latest(self) -> Optional[ShoppingListModifications]:
        """
        Retrieves the most recent shopping list modifications aggregate based on
        the latest end_date found in the persistence layer.
        Returns None if no modifications exist at all.
        """
        ...

    async def delete_by_date_range(self, date_range: DateRange) -> None:
        """
        Deletes all modifications for a specific date range. This is primarily
        used by the 'Reset Shopping List' use case for efficient removal
        of all user changes for a period.
        """
        ...

    async def delete(self, date_range: DateRange) -> None:
        """
        Deletes the entire shopping list aggregate for a specific date range.
        This removes the parent ShoppingListRow and all associated
        ShoppingListItemChangeRow children.
        """
        ...
```

### 2.4. Contents for `view_repository.py`

```python
# foodapp/features/shopping/view_repository.py

from typing import Optional

from foodapp.features.shopping.views import ShoppingListView


class ShoppingListViewRepository:
    """
    Responsible for assembling the frontend-optimized ShoppingListView.
    """
    async def get_latest_shopping_list(self) -> Optional[ShoppingListView]:
        """
        Constructs the complete shopping list view for the most recent meal plan.

        This is a read-only operation that bypasses domain repositories for
        performance. It executes a single, optimized SQL query to:
        1. Find the latest date range with planned meals.
        2. Calculate the required quantities of all ingredients from the plan.
        3. Fetch all user modifications for that same date range.
        4. Gather product details (name, category).
        5. Merge all data into a fully-formed, nested ShoppingListView.

        Returns None if there is no current meal plan to base a list on.
        """
        ...
```
