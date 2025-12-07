# Shopping Offline Mode Implementation Plan

## Objectives
- Allow shoppers to keep working with the already-loaded latest list when the device loses connectivity.
- Queue user-intent changes (mark bought, add/remove/edit items) for automatic sync once the app is back online.
- Keep list-creation/reset/delete actions online-only to avoid conflicting with server-side recomputation.

## Scope
- **Supported offline interactions:** view cached latest list, toggle `bought`, add uncatalogued or catalog items, edit amounts (change/reset), rename uncatalogued items, remove items.
- **Online-only interactions:** create new list, reset latest list, delete latest list; disable related controls with explanatory messaging while offline.
- **Data coverage:** only the latest list query (`['shopping', 'latest']`) plus any dependent detail queries needed for overlays; failures to hydrate after schema changes may fall back to an empty cache.

## Architecture & Storage
- Add TanStack Query persistence via `@tanstack/react-query-persist-client` with an IndexedDB persister (e.g., `createIDBPersister`); mount it in `core/query/queryClient.ts`.
- Gate dehydration with `shouldDehydrateQuery` so only `shopping` keys are persisted; set a moderate TTL (e.g., 1 day) and let stale data refetch on focus/reconnect.
- Introduce `core/offline/onlineManager.ts` to mirror browser connectivity events (`online`, `offline`, `visibilitychange`) and expose a React hook for components to check status.

## Mutation Queue
- Implement `core/offline/mutationQueue.ts`:
  - Store queued operations in IndexedDB, keyed by feature (`shopping`) and operation type.
  - Support operations: add item, remove item, change bought, change amount, reset amount, rename uncatalogued item.
  - Apply coalescing rules described in `docs/tasks/shopping/shopping-ui.md:220-235` (last-intent wins per item, removal cancels dependent edits, consolidate amount edits).
  - Retry policy: exponential backoff with capped attempts; keep operations pending until success or explicit user dismissal (future enhancement).
  - Flush triggers: `online` event, visibility regain, and manual retry button (if exposed later); each successful flush invalidates `['shopping', 'latest']`.

## Shopping Feature Integration
- Wrap existing mutations in adapters that route through the queue when offline and fall back to direct API calls when online.
- Provide optimistic updates on the cached list (e.g., move bought items immediately) and mark items with a “Syncing” badge/toast when the mutation is queued.
- Inject offline state into UI components:
  - Disable create/reset/delete actions with tooltip/banner explaining the limitation.
  - Show a lightweight banner when the app is offline and queued work exists; clear it once all operations flush.

## Testing & QA
- Unit-test queue coalescing and retry logic (simulate offline/online transitions, conflict resolution).
- Add integration-level tests around the shopping data hooks to ensure persisted cache hydrates cleanly and mutations invalidate queries after flush.
- Manual QA checklist: load list → go offline → perform supported actions → confirm UI feedback → reconnect → confirm server state matches and UI banner clears.

## Rollout & Follow-ups
- Ship behind a frontend feature flag if needed for gradual rollout; otherwise ensure release notes call out offline capability limits.
- Document support edge cases (e.g., failed queued mutation toast) in `docs/tasks/shopping/shopping-followups.md`.
- Future enhancements (optional): queue UI management screen, schema-versioned cache purge, offline creation flow once server supports deterministic reconciliation.

