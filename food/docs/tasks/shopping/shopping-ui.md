# UI Architecture for Food Assistant — Shopping

## 1. UI Structure Overview

The Shopping module provides a dynamic, always-current shopping list calculated from the latest meal plan and overlaid with user-specific changes. The experience is mobile-first with a single-column layout, grouped by product category, and uses route-scoped overlays for creation and item details. Inline list interaction is limited to toggling "bought"; all other edits open the Item Detail overlay. Purchased items collapse into a separate section at the bottom.

- Live data model: No static list is stored; UI renders GET /shopping/latest merged with persisted user deltas.
- Overlays: Drawer on mobile, Dialog on desktop; route-scoped for deep linking and back-stack consistency.
- Offline behavior: Persist shopping queries to IndexedDB and queue all shopping mutations (add, amount edit/reset, bought toggle, remove, rename, reset/delete list). Flush on reconnect, then background refetch.
- Accessibility: ARIA-compliant combobox for Add Item, focus traps in overlays, keyboard support (Enter/Esc), and descriptive labels.
- Security: Uses existing authenticated API; no additional client-side security storage beyond current mechanisms.

## 1.5. Routing Strategy

The Shopping module uses a **hybrid approach** that balances shallow URLs with deep linkability:

- **Search params for context-preserving overlays** (`/shopping?item=<id>` and `/shopping?add=1`):
  - Item Detail and Add Item overlays are rendered inside `ShoppingLatestListPage` and controlled via query params.
  - This preserves the list context, allows quick toggling between overlays and list without navigation, and supports shallow permalinks.
  - Closing an overlay removes the query param and returns to the list.

- **Dedicated route for the Create List flow** (`/shopping/new?from=...&to=...`):
  - The Create Shopping List overlay is a separate route because it represents a distinct, independent workflow.
  - It works even when no list exists (not tied to list context).
  - The dedicated route provides a shareable, deep-linkable entry point.
  - Optional date params allow pre-filling from external sources (e.g., Planner).

## 2. View List

- View name: Shopping — Latest List
  - View path: /shopping
  - Main purpose: Present the latest calculated shopping list with user deltas applied; enable quick “bought” toggles and access to create/add/detail flows.
  - Key information to display:
    - Current date range (start/end) of the latest list
    - Categorized items with sticky headers (category name or “Other”)
    - For each item: name, quantity (grams), overridden indicator (if applicable), bought status
    - Collapsed “Purchased” section containing items marked as bought
  - Key view components:
    - Header: date range display; contextual actions (Reset List, Delete List) in kebab menu
    - Add Item control: combobox-with-create entry point
    - CategoryGroup list with sticky headers
    - ItemRow with BoughtToggle (checkbox) and “open detail” affordance
    - PurchasedSection (collapsible)
    - Empty/zero-state for “no latest list” with CTA to create
  - UX, accessibility, and security considerations:
    - Toggle bought inline; items sink to PurchasedSection immediately; section collapsed by default
    - Visual “Edited” badge/style on overridden quantities; no reset control inline
    - Keyboard: Up/Down navigation across items; Enter opens detail; Space toggles bought
    - Screen reader: Announce “overridden” and “bought” states
    - API integration:
      - Data: GET /shopping/latest
      - Mutations: POST /shopping/latest/items/bought, POST /shopping/latest/items/remove (via detail), POST /shopping/latest/items/amount and /amount/reset (via detail)

- View name: Create Shopping List (Overlay)
  - View path: /shopping/new?from=<YYYY-MM-DD>&to=<YYYY-MM-DD>
  - Main purpose: Create a new shopping list for a chosen date range and decide up front whether to carry over unpurchased items.
  - Key information to display:
    - Prefilled date range (when launched from Planner); editable via date pickers
    - Carry-over switch with a preview of unpurchased items from the latest list
    - Validation/confirmation summary
  - Key view components:
    - Overlay container (Drawer/Dialog) with title and close/back
    - DateRangePicker
    - UnpurchasedPreview list (pageless, small)
    - CarryOverSwitch (single source of truth for inclusion)
    - Submit and Cancel buttons
  - UX, accessibility, and security considerations:
    - Preload unpurchased preview on overlay open; single submission path
    - Keyboard: Enter submits; Esc closes
    - Focus management: focus first actionable input on open; return focus to opener on close
    - API integration:
      - Preview: GET /shopping/latest/items/unpurchased
      - Create: POST /shopping with { date_range, carry_over_unpurchased }

- View name: Item Detail (Overlay)
  - View path: /shopping?item=<opaque-id>
  - Main purpose: Provide a focused space to edit an item’s amount, rename uncatalogued items, reset to calculated amount, or remove item; also show sources.
  - Key information to display:
    - Item identity (name; read-only for catalogued, editable for uncatalogued)
    - Current quantity (may be empty for uncatalogued items) and whether it's overridden
    - Bought status (mirrors list toggle)
    - Sources (Recipe Name, Planned Date, Quantity) in a secondary tab/accordion
  - Key view components:
    - Overlay container (Drawer/Dialog)
    - ItemHeader with contextual type (catalogued/uncatalogued)
    - AmountEditor (numeric input with +/-)
    - BoughtToggle (same underlying model as list)
    - ResetToCalculated button (visible only when overridden and item is plan-based)
    - RenameUncatalogued input (only for uncatalogued)
    - RemoveItem action (destructive; confirmation)
    - Tab/Accordion: Details | Sources
    - Save and Cancel buttons (Enter commits Save; Esc cancels)
  - UX, accessibility, and security considerations:
    - Disable/omit Reset for uncatalogued items
    - Confirm remove with explicit destructive dialog; no undo
    - Keyboard and screen reader labels reflect state changes
    - API integration:
      - Amount: POST /shopping/latest/items/amount, POST /shopping/latest/items/amount/reset
      - Bought: POST /shopping/latest/items/bought
      - Remove: POST /shopping/latest/items/remove
      - Rename uncatalogued: PATCH /shopping/latest/items/uncatalogued-name

- View name: Add Item (Inline Control / Overlay on desktop)
  - View path: /shopping (no dedicated route; optional query like add=1 if needed)
  - Main purpose: Add either a catalogued product or an uncatalogued text item with quantity.
  - Key information to display:
    - Search field with product results and an explicit “Add as uncatalogued” option
    - Quantity input (grams)
  - Key view components:
    - ComboboxWithCreate (ARIA combobox)
    - QuantityInput (grams, optional for uncatalogued items)
    - On desktop, opens focused modal; on mobile, remains inline in header/footer
  - UX, accessibility, and security considerations:
    - Keyboard: Enter selects highlighted; Enter with no highlight creates uncatalogued; Shift+Enter forces uncatalogued
    - Screen reader: Announce result count and creation option
    - API integration:
      - Create: POST /shopping/latest/items
      - Product search: GET /api/products?query=&page_size=10

## 3. User Journey Map

- Primary flow: View → Create → Shop → Update
  1. User opens /shopping.
     - If no list exists, show empty state with “Create shopping list” CTA.
     - If a list exists, show categorized items and PurchasedSection (collapsed).
  2. Creating a new list.
     - From Planner CTA (outside scope) or empty state CTA → /shopping/new?from=&to=
     - Overlay preloads unpurchased items; user toggles carry-over and confirms → POST /shopping
     - Navigate to /shopping; invalidate and refetch latest; render new list
  3. Add items.
     - Use ComboboxWithCreate to select a product or add uncatalogued → POST /shopping/latest/items; refetch latest
  4. Mark items while shopping.
     - Toggle bought inline; moved to PurchasedSection; offline toggles queued and synced later → POST /shopping/latest/items/bought
  5. Edit items.
     - Open Item Detail from row → edit amount, reset to calculated (if applicable), rename uncatalogued, or remove; Save (Enter) → mutations → refetch latest

- User stories mapping (PRD SUS-001…SUS-011):
  - SUS-001 View latest list: /shopping (GET /shopping/latest)
  - SUS-002 Reset list: Kebab menu → Reset List (POST /shopping/latest/reset)
  - SUS-003 Carry over: /shopping/new with preview and switch → POST /shopping
  - SUS-004 View sources: Item Detail → Sources tab (from GET /shopping/latest)
  - SUS-005 Mark purchased: ItemRow toggle (POST /shopping/latest/items/bought)
  - SUS-006 Edit quantity: Item Detail → AmountEditor (POST /shopping/latest/items/amount)
  - SUS-007 Add ad-hoc item: Add Item control (POST /shopping/latest/items with uncatalogued id)
  - SUS-008 Remove item: Item Detail → Remove (POST /shopping/latest/items/remove)
  - SUS-009 Restore default amount: Item Detail → Reset (POST /shopping/latest/items/amount/reset)
  - SUS-010 Delete latest list: Kebab menu → Delete List (DELETE /shopping/latest)
  - SUS-011 Correct uncatalogued name: Item Detail → Rename (PATCH /shopping/latest/items/uncatalogued-name)

## 4. Layout and Navigation Structure

- Navigation paradigm:
  - Root route /shopping renders the list; overlays are route-scoped to preserve back navigation and deep-linking.
  - Overlays:
    - Create List: /shopping/new?from=&to=
    - Item Detail: /shopping?item=<opaque-id>
  - Planner integration: Planner week view (outside this module) displays a CTA when the viewed week is newer than the latest list; clicking opens /shopping/new with dates prefilled.

- Layout:
  - Single-column list with sticky category headers; PurchasedSection at bottom (collapsed by default)
  - Mobile: full-height Drawer for overlays; Add Item inline in header/footer
  - Desktop: center Dialog for overlays; Add Item opens a focused modal
  - No search box in the list; list sizes are small and categorized

- State refresh:
  - Refetch on window focus/visibility; no persistent refresh button; optional pull-to-refresh on mobile

## 5. Key Components

- CategoryGroup
  - Renders a category header (sticky) and its ItemRows.

- ItemRow
  - Displays name, quantity (or "—" if not specified for uncatalogued items), overridden indicator, and BoughtToggle; tap/click opens Item Detail.

- PurchasedSection
  - Collapsible group for bought items; default collapsed; retains same ItemRow layout.

- BoughtToggle
  - Accessible checkbox; updates bought state inline; queues offline when needed.

- ComboboxWithCreate (Add Item)
  - ARIA combobox with async product search and explicit “Add as uncatalogued” option; includes QuantityInput.

- CreateListOverlay
  - DateRangePicker, UnpurchasedPreview, CarryOverSwitch, Submit/Cancel; Drawer/Dialog container with focus trap.

- ItemDetailOverlay
  - ItemHeader (type-aware), AmountEditor (supports empty quantity for uncatalogued items), BoughtToggle, ResetToCalculated (conditional), RenameUncatalogued (conditional), RemoveItem (destructive confirm), Tabs/Accordion for Details|Sources.

- DestructiveConfirmDialog
  - Reusable confirmation for reset and delete actions; keyboard and focus-safe.

- EmptyState
  - Communicates “No shopping list yet” with CTA to create; handles error/edge messages when needed.

- Status & Error UI
  - Inline toasts or banners for mutation success/failure; clear copy for offline queueing and sync completion.

- Compatibility with API plan
  - All listed interactions map 1:1 to documented endpoints and DTOs; list rendering consumes ShoppingListView; item identifiers follow the API’s discriminated union (product/uncatalogued) encoded as an opaque id in the URL when needed.

- Edge cases & error states
  - No latest list: EmptyState with create CTA
  - Carry-over preview empty: show zero-state within Create overlay; keep switch enabled (no-op)
  - Rename uncatalogued to existing name: allow; duplicates permitted (list is name-based for uncatalogued)
  - Reset amount on uncatalogued: action hidden/disabled
  - Offline toggles: queued; show “Will sync when online” message; on reconnect, sync then refetch
  - Delete latest list: navigate to /shopping and show EmptyState
  - Authorization failures: redirect to sign-in per existing app auth flow

## 7. Offline-first Architecture (IndexedDB + Mutation Queue)

- Query persistence
  - Use TanStack Query persist client with IndexedDB persister. Persist only Shopping keys initially:
    - Key: `['shopping', 'latest']` → GET /shopping/latest
    - Key: `['shopping', 'unpurchasedPreview']` → GET /shopping/latest/items/unpurchased
  - Stale times: 15–30s; background refetch on focus/online to reconcile.

- Mutation queue (shared utility registered by feature)
  - Operations (kolejkujemy w trybie offline; lista tworzona/resetowana/usuwana wyłącznie online):
    - POST /shopping/latest/items (dodanie pozycji)
    - POST /shopping/latest/items/amount (zmiana ilości)
    - POST /shopping/latest/items/amount/reset (resetowanie ilości)
    - POST /shopping/latest/items/bought (zmiana statusu kupione)
    - POST /shopping/latest/items/remove (usunięcie pozycji)
    - PATCH /shopping/latest/items/uncatalogued-name (zmiana nazwy pozycji bez produktu)
  - Coalescing & dedupe (last-intent-wins):
    - Coalesce successive amount edits for same item to the last value; drop prior resets when replaced by explicit amount.
    - For bought toggles, keep only the final state per item.
    - For remove vs amount/bought, removal wins; clear conflicting queued ops.
    - For uncatalogued rename, keep last rename before send.
  - Replay
    - Trigger on `online` and `visibilitychange` to visible; exponential backoff on transient errors.
    - After successful flush, invalidate `shopping.latest` and refetch.
  - Conflicts & errors
    - On 409/422, show toast, refetch `shopping.latest`, and reflect server truth.
    - Keep failed op in queue with capped retries; allow user to discard from an error center (future enhancement).
  - Security & privacy
    - Do not persist auth tokens; rely on global auth fetch. Persist only minimal payloads (productId/rawText, grams, flags, date_range).
    - Encrypt-at-rest not required for non-sensitive payloads; follow app policy if added later.

## 6. Consistency with Existing App (Audit & Adjustments)

- Header and actions
  - Use `Page` + `PageHeader` consistently. Title: “Shopping list”. Show the date range as `badge` (or `description`) on the header.
  - Actions via `PageHeaderActions`:
    - Primary: “Add item”.
    - Menu: “Reset list” (destructive), “Delete list” (destructive). Both use `ConfirmDialog`.
  - Pattern mirrors `ProductsListHeader` and shared `PageHeaderActions` mobile behavior (primary visible, others in menu).

- Overlays: Drawer on mobile, Dialog on desktop
  - Reuse `Dialog` + `ModalSurface` for route overlays, as in planner modals:
    - Create List overlay → `Dialog` + `ModalSurface` (mobile drawer, desktop dialog).
    - Item Detail overlay → same wrapper; use `Tabs` for Details | Sources.
  - Keep small confirmations on `ConfirmDialog` (no drawer needed).

- Add Item combobox
  - Reuse Popover + Command pattern from `CategorySelector`/`ProductPicker`.
  - Place “Add as uncatalogued” as a top `PopoverSection` action; keep Enter/Shift+Enter semantics.
  - Desktop: open a focused modal; Mobile: open a drawer. Prefer `ModalSurface` so mobile gets drawer automatically.

- Item rows and grouping
  - Use `ListItemCard` for rows for consistent padding/focus ring; `BoughtToggle` is the only inline action.
  - Use `Collapsible` for the “Purchased” section (default collapsed). Sticky category headers via `sticky top-0 z-10` in the scroll container.

- Inputs and reset affordances
  - Reuse numeric input/reset affordance from `PortionAssignmentForm` for “Reset to calculated” (only for plan-based items). For uncatalogued, hide reset.

- Empty states and feedback
  - Use `EmptyState`/`EmptyStateCard` for “no latest list” with a “Create shopping list” CTA.
  - Use `Alert`/`InlineStatus`/toasts for error/success; match existing tone.

- Query behavior and cache invalidation
  - Keep global `refetchOnWindowFocus: false` (as today), but enable it per-query for shopping data (GET `/shopping/latest`, GET `/shopping/latest/items/unpurchased`) to match the PRD’s “refresh on focus/visibility” without changing app-wide defaults.
  - After any mutation, invalidate `shopping.latest` and let queries refetch in background.

- Offline handling (scope for MVP)
  - Adopt offline-first from the start for Shopping:
    - Persist queries via TanStack Query + IndexedDB (persist only shopping keys to start):
      - shopping.latest (GET /shopping/latest)
      - shopping.unpurchasedPreview (GET /shopping/latest/items/unpurchased)
    - Implement a shared mutation queue in `shared/core` and register it for Shopping mutations with last-intent-wins coalescing:
      - Add item (product/uncatalogued)
      - Change amount / Reset amount
      - Change bought status
      - Remove item
      - Rename uncatalogued item
      - Reset list
      - Delete latest list
    - Flush policy: on `online` and on app focus; exponential backoff per item on transient failures.
    - Conflict handling: on 409/422, refetch `shopping.latest` and reconcile UI to server state with a toast.
    - Security: do not persist tokens; store only minimal mutation payloads (productId/rawText, grams, flags) + a stable client id for dedupe.

- Route-scoped overlays
  - While most features use context-driven modals, TanStack Router is already used per-page (`useSearch` patterns). Route-scoped overlays for `/shopping/new` and `/shopping?item=…` are acceptable and improve back-stack consistency. Keep overlays mutually exclusive to avoid modal-in-modal.

- Mobile gestures
  - Swipe-to-delete isn’t used elsewhere. For MVP, keep deletion in the Item Detail (with confirmation). Consider adding swipe in a follow-up for parity.

- Internationalization
  - Use existing `useTranslation` keys and patterns; quantities in grams only; local dates via existing date utilities.

These adjustments keep Shopping fully aligned with shared layout/components while honoring the PRD decisions.
