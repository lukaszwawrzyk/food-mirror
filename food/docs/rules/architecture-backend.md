# Backend Architecture

## 1) Core Principles

- **Clean Architecture + DDD + feature-based modules.**
- **Single direction of dependencies:** UI (API) → Services → Repositories → DB/Core.
- **Dependency Injection:** use FastAPI `Depends()` for services/repositories.
- **Domain purity:** business logic operates on _domain models_ (Pydantic), not DB rows.
- **Typed identifiers:** use **TypedUUID** in all layers except DB row classes.

---

## 2) Source Layout

```
backend/
└─ src/
   └─ foodapp/
      ├─ app/                 # FastAPI app factory, lifespan
      ├─ core/                # Shared config, db engine/session, settings
      └─ features/
         └─ <feature>/
            ├─ domain.py      # Domain models (Pydantic) + value objects (TypedUUID, etc.)
            ├─ commands.py    # Command types (e.g., CreateUserCommand)
            ├─ queries.py     # Query types (e.g., ListProductsQuery)
            ├─ rows.py        # Optional: SQLModel row classes if complex or shared
            ├─ repository.py  # Repo interface & mapping. Rows can be here or in `rows.py`.
            ├─ service.py     # Business logic & validation (operates on domain/command/query)
            ├─ dtos.py        # API Request/Response DTOs
            ├─ api.py         # FastAPI routers (HTTP ↔ DTO mapping)
            ├─ exceptions.py  # Feature exceptions (inherit from DomainError)
            ├─ views.py       # Frontend-optimized view classes
            └─ view_repository.py # Data assembly for views. For complex features, may be split into multiple `*_view_repository.py` files.
└─ tests/
   └─ api/
      └─ <feature>/  # rest api tests
   └─ unit/
      └─ <feature>/  # unit tests
```

---

## 3) Layer Responsibilities & Allowed Dependencies

### 3.1 Domain (`domain.py`)

- **What:** Business entities & value objects (Pydantic). No HTTP/DB concerns.
- **Depends on:** nothing app-specific.
- **Exports:** public.

### 3.2 Commands & Queries (`commands.py`, `queries.py`)

- **What:** Immutable input types for service operations, especially for those with many fields (e.g., `CreateUserCommand`, `ListProductsQuery`).
- **Rule:** Avoid creating Command/Query objects for operations with only one or two simple parameters. In such cases, pass the parameters directly to the service method. They are best used for operations with three or more parameters, or where parameter complexity warrants a dedicated structure.
- **Used by:** `service.py`.
- **Exports:** public.
- **Note:** For list operations, Query types often compose generic models from `foodapp.core.query_models` (e.g., `PaginationQuery`, `SortingQuery`) to handle pagination and sorting consistently.

### 3.3 Repository (`repository.py`) & Rows (`rows.py`)

- **Interface:** speaks **domain models** in and out.
- **Repository Interface Design**: Repository interfaces should be **generic and aggregate-focused** (e.g., `get_by_id`, `create`, `update`, `delete`). Complex multi-step operations (like 'Split' or 'Group Delete') are orchestrated by the **Service** layer, which _uses_ these generic repository methods. Do not create repository methods named after specific service operations (e.g., `split_for_user` or `group_delete_recipe`).
- **Internals:** defines SQLModel **Row** classes and maps domain ⇆ row.
- **File Structure:**
  - For simple, self-contained features, the SQLModel row classes, repository interface, and implementation can all reside in `repository.py`.
  - For more complex features, or if row models are shared, it is recommended to define all SQLModel **Row** classes in a separate `rows.py` file.
  - For features with multiple aggregates, the repository logic may be split into multiple, granular files (e.g., `feature_x_repository.py`).
- **DB detail:** only here; no DB details leak above.
- **Depends on:** `core` (DB), domain types, and `rows.py` if it exists.
- **Exports:** public.

### 3.4 Service (`service.py`)

- **What:** Business rules, orchestration, validation.
- **Input/Output:** domain models; may accept **Command/Query** types.
- **Depends on:** repositories, domain, commands/queries.
- **Exports:** public.

### 3.5 API (`api.py`)

- **What:** FastAPI routes; maps HTTP ↔ **Request/Response DTOs**.
- **Flow (CUD):** `RequestDTO` → `to_command()`/`to_domain()` → Service → Domain → `ResponseDTO` via `from_domain(...)`.
- **Flow (Read/List):** API endpoint combines query params into a **Query object** → **ViewRepository** → `Paginated[View]` returned directly.
- **Depends on:** services, view repositories, `dtos.py`.
- **Scope:** **internal** to the feature (not imported by other features).

### 3.6 DTOs (`dtos.py`)

- **What:** Request/Response models for HTTP.
- **Mapping methods:** implement `to_command()`, `to_query()`, `to_domain()` and `from_domain(...)`.
- **TypedUUID:** use **TypedUUID** in DTOs.
- **Scope:** **internal** to the feature.

### 3.7 Views & View Repositories (`views.py`, `view_repository.py`)

- **Purpose:** frontend-optimized representations (can denormalize/expand relations, include pagination, aggregate multiple entities).
- **Usage:** returned directly from API or embedded in Response DTOs.
- **Delivery:** produced by **ViewRepository** (read-model/data assembly). For paginated lists, a ViewRepository typically accepts a feature-specific **Query** object and returns a `Paginated[View]` response from `core.query_models`.
- **File Structure:** Similar to repositories, simple features use a single `view_repository.py`. Complex features may define multiple view repositories in separate files (e.g., `planner_view_repository.py`, `search_view_repository.py`).
- **Note:** this layer sits _above_ domain for convenience/shape; keep business rules in services.
- **Scope:** views & view repositories are **internal** to the feature.

### 3.8 Exceptions (`exceptions.py`)

- **Base:** all feature exceptions **must inherit** from `DomainError`.
- **Rule:** **never** use `DomainError` directly; define specific, well-named subclasses (e.g., `ProductNotFound`).

### 3.9 Public vs. Internal (per feature)

- **Public:** `domain`, `commands`, `queries`, `service`, `repository`, `rows`.
- **Internal:** `api`, `dtos`, `views`, `view_repository`.

---

## 4) Data Flow (end-to-end)

### 4.1) Command Flow (Create/Update/Delete)

1. **HTTP** → `api.py` parses **RequestDTO**.
2. **DTO → Command/Domain:** via `to_command()` / `to_domain()` in `dtos.py`.
3. **Service** executes business logic; calls **Repository**.
4. **Repository** maps **domain ⇆ SQLModel Row** (from `rows.py` or local); persists/loads.
5. **Service** returns **domain** (or view).
6. **Domain/View → ResponseDTO:** `ResponseDTO.from_domain(...)` (or return view directly).
7. **HTTP response** returned by FastAPI.

### 4.2) Query Flow (Read/List)

1. **HTTP** → `api.py` receives query parameters (e.g., for pagination, sorting, filtering).
2. **API** assembles parameters into a feature-specific **Query** object (from `queries.py`).
3. **Query object** is passed to a **ViewRepository**.
4. **ViewRepository** executes a read-only query against the DB, applying filters, sorting, and pagination.
5. **ViewRepository** returns a `Paginated[View]` object (or a simple `View`).
6. **`Paginated[View]`** is returned as the HTTP response.

---

## 5) Dependency Injection

- Use FastAPI `Depends()` to inject services and repositories in `api.py`.
- Provide constructors/factories in repositories/services to wire DB/session via `core`.

---

## 6) Import & Build Conventions

- **Source roots:** `backend/src/` and `backend/tests/`.
- **Absolute imports** from the top-level package (no relative `..` and never `backend.src...`):

  ```python
  from foodapp.features.products.domain import Product
  ```

- **Tests** also import from `foodapp...`.
- **Top-level imports only:** avoid local (inside-function) imports.

---

## 7) TypedUUID Rule (Identifiers)

- Define **TypedUUID** value objects in **domain**.
- **Use TypedUUID everywhere** (domain, commands/queries, services, repositories _interfaces_, DTOs).
- **Exception:** SQLModel **Row** classes (DB tables) store raw `uuid.UUID`.
- **Repository mapping:**
  - **Save:** use `typed_id.uuid` when writing rows.
  - **Load:** wrap row UUIDs back to `TypedUUID` when returning domain objects.

---

## 8) Quick Do/Dont Checklist

- ✅ Domain/service/repo interfaces speak **domain models** and **TypedUUID**.
- ✅ DTOs own all HTTP mapping (`to_*` / `from_domain`).
- ✅ Repositories own all **DB** concerns and mapping to/from rows.
- ✅ Exceptions subclass `DomainError` (never use it directly).
- ✅ Views are for **frontend convenience** and produced by **ViewRepository**.
- ✅ Keep repository methods generic and aggregate-focused (e.g., `get_by_id`, `create`).
- ✅ Use `core.query_models` (`Paginated`, `PaginationQuery`, `SortingQuery`) for all list endpoints to ensure consistency.
- ❌ Do not create single-field Commands/Queries; pass simple parameters directly.
- ❌ No relative imports (`..`), no `backend.src...` imports.
- ❌ No DB types (rows/sessions) outside repositories.
- ❌ No business logic in API, DTOs, or view repositories.
- ❌ No service-specific methods in repositories (e.g., `split_recipe`); orchestrate complex logic in services.
