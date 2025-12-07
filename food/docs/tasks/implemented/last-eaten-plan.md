# Plan implementacji: Wyświetlanie daty ostatniego spożycia dla szablonów przepisów

## Cel

Celem jest dodanie informacji o dacie ostatniego spożycia dania (na podstawie szablonu przepisu) w panelu biblioteki szablonów przepisów w widoku planera.

## Plan implementacji krok po kroku

### Backend

#### 1. Utworzenie nowego widoku dla szablonu przepisu z datą ostatniego spożycia

*   **Plik:** `backend/src/foodapp/features/eating_plan/views.py`
*   **Zadanie:**
    *   Stwórz nowy widok `EatingPlanRecipeTemplateView`, który dziedziczy z `RecipeTemplateListItemView` (import z `foodapp.features.recipe_templates.views`).
    *   Dodaj nowe pole `last_eaten_at: Optional[date] = None`.

```python
# backend/src/foodapp/features/eating_plan/views.py

from datetime import date
from typing import Optional
from foodapp.features.recipe_templates.views import RecipeTemplateListItemView

class EatingPlanRecipeTemplateView(RecipeTemplateListItemView):
    last_eaten_at: Optional[date] = None
```

#### 2. Utworzenie nowego repozytorium widoku (`EatingPlanRecipesViewRepository`)

*   **Plik:** `backend/src/foodapp/features/eating_plan/recipe_templates_view_repository.py` (nowy plik)
*   **Zadanie:**
    *   Stwórz klasę `EatingPlanRecipesViewRepository`, która będzie delegować do `RecipeTemplateViewRepository` w celu pobrania podstawowych danych szablonów.
    *   Dodaj logikę do pobierania daty ostatniego spożycia dla każdego szablonu.
    *   Repozytorium powinno implementować metodę `search` analogiczną do `RecipeTemplateViewRepository`, ale zwracającą `EatingPlanRecipeTemplateView`.

```python
# backend/src/foodapp/features/eating_plan/recipe_templates_view_repository.py

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from foodapp.features.recipe_templates.domain import RecipeTemplateId
from foodapp.features.recipe_templates.queries import SearchRecipeTemplatesQuery
from foodapp.features.recipe_templates.view_repository import RecipeTemplateViewRepository
from foodapp.features.eating_plan.views import EatingPlanRecipeTemplateView
from foodapp.features.recipes.rows import RecipeRow
from foodapp.features.eating_plan.rows import EatingPlanEntryRow

class EatingPlanRecipesViewRepository:
    def __init__(self, session: AsyncSession):
        self._session = session
        self._recipe_template_view_repo = RecipeTemplateViewRepository(session)

    async def search(self, query: SearchRecipeTemplatesQuery):
        # 1. Użyj RecipeTemplateViewRepository do pobrania podstawowej listy szablonów
        search_result = await self._recipe_template_view_repo.search(query)

        template_ids = [item.template_id for item in search_result.items]
        if not template_ids:
            return search_result

        # 2. Znajdź datę ostatniego spożycia dla każdego szablonu
        last_eaten_map = await self._get_last_eaten_dates(template_ids)

        # 3. Zbuduj nowy wynik z rozszerzonym widokiem
        extended_items = [
            EatingPlanRecipeTemplateView(
                **item.dict(),
                last_eaten_at=last_eaten_map.get(item.template_id)
            )
            for item in search_result.items
        ]

        return search_result.__class__(items=extended_items, pagination=search_result.pagination)

    async def _get_last_eaten_dates(self, template_ids: list[RecipeTemplateId]):
        # Subquery to get the source_template_id for each recipe
        stmt = (
            select(
                RecipeRow.source_template_id,
                func.max(EatingPlanEntryRow.date).label("last_eaten_at"),
            )
            .join(EatingPlanEntryRow, EatingPlanEntryRow.recipe_id == RecipeRow.id)
            .where(RecipeRow.source_template_id.in_([t.uuid for t in template_ids]))
            .group_by(RecipeRow.source_template_id)
        )

        result = await self._session.execute(stmt)
        return {RecipeTemplateId(row.source_template_id): row.last_eaten_at for row in result}
```

#### 3. Dodanie nowego endpointu API

*   **Plik:** `backend/src/foodapp/features/eating_plan/api.py`
*   **Zadanie:**
    *   Dodaj nowy endpoint `GET /eating-plan/recipe-templates`
    *   Endpoint powinien przyjmować te same parametry co `GET /recipe-templates`.
    *   Użyj `EatingPlanRecipesViewRepository` do pobrania danych.

```python
# backend/src/foodapp/features/eating_plan/api.py

# ... (istniejące importy)
from foodapp.features.recipe_templates.queries import SearchRecipeTemplatesQuery
from foodapp.features.eating_plan.recipe_templates_view_repository import EatingPlanRecipesViewRepository
from foodapp.features.eating_plan.views import EatingPlanRecipeTemplateView
from foodapp.core.query_models import Paginated

# ...

def get_eating_plan_recipes_view_repository(session: AsyncSession = Depends(get_session)) -> EatingPlanRecipesViewRepository:
    return EatingPlanRecipesViewRepository(session)

@router.get("/recipe-templates", response_model=Paginated[EatingPlanRecipeTemplateView])
async def search_recipe_templates_with_last_eaten(
    query: SearchRecipeTemplatesQuery = Depends(),
    repo: EatingPlanRecipesViewRepository = Depends(get_eating_plan_recipes_view_repository),
):
    return await repo.search(query)
```

*   **Uwaga:** Pamiętaj o dodaniu nowego repozytorium do `BUILD.bazel` w `eating_plan` i zaktualizowaniu `wiring.py`, jeśli to konieczne.

### Frontend

#### 1. Aktualizacja klienta API

*   **Zadanie:** Po zaimplementowaniu zmian w backendzie, uruchom skrypt `./update_openapi_client.sh`, aby wygenerować nowe typy i funkcje API dla frontendu.

#### 2. Utworzenie nowego hooka do pobierania danych

*   **Plik:** `frontend/src/features/planner/view/hooks/usePlannerTemplatesListData.ts` (nowy plik)
*   **Zadanie:**
    *   Stwórz hook `usePlannerTemplatesListData`, który będzie podobny do `useTemplatesListData`, ale będzie korzystał z nowego endpointu `GET /api/v1/eating-plan/recipe-templates`.
    *   Hook powinien zwracać dane w formacie zgodnym z `EatingPlanRecipeTemplateView`.

```typescript
// frontend/src/features/planner/view/hooks/usePlannerTemplatesListData.ts
import { useInfiniteQuery } from '@tanstack/react-query';
import { eatingPlanApi } from '../../../../api'; // Załóżmy, że tak będzie się nazywać po regeneracji
import { RecipeTemplateQuery } from '../../../recipes/templates/shared/types';

export const usePlannerTemplatesListData = ({ query }: { query: RecipeTemplateQuery }) => {
  const queryKey = ['plannerRecipeTemplates', query];

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending } = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam = 1 }) =>
      eatingPlanApi.searchRecipeTemplatesWithLastEaten({ ...query, page: pageParam }),
    getNextPageParam: (lastPage, allPages) => {
      const { page, pageSize, total } = lastPage.pagination;
      return page * pageSize < total ? page + 1 : undefined;
    },
    initialPageParam: 1,
  });

  const items = data?.pages.flatMap(page => page.items) ?? [];

  return { items, fetchNextPage, hasNextPage, isFetchingNextPage, isPending };
};
```

#### 3. Modyfikacja `RecipeTemplateLibraryPanel`

*   **Plik:** `frontend/src/features/planner/view/components/RecipeTemplateLibraryPanel.tsx`
*   **Zadanie:**
    *   Zmień użycie hooka `useTemplatesListData` na nowo utworzony `usePlannerTemplatesListData`.
    *   Przekaż pole `lastEatenAt` do komponentu `PlannerTemplateRenderer`.

```tsx
// frontend/src/features/planner/view/components/RecipeTemplateLibraryPanel.tsx

// ... (importy)
import { usePlannerTemplatesListData } from '../hooks/usePlannerTemplatesListData';

// ...

export const RecipeTemplateLibraryPanel: React.FC<RecipeTemplateLibraryPanelProps> = ({
  // ...
}) => {
  // ...
  const templatesQuery = usePlannerTemplatesListData({ query }); // ZMIANA
  // ...

  const renderItem = React.useCallback(
    (item: RecipeTemplateListItemViewOutput, _index: number) => ( // Typ `item` będzie teraz szerszy
      <TemplateDraggableCard
        template={item}
        // ... (reszta propsów)
      />
    ),
    // ...
  );

  // ...
};
```

#### 4. Modyfikacja `PlannerTemplateRenderer`

*   **Plik:** `frontend/src/features/recipes/templates/shared/components/PlannerTemplateRenderer.tsx`
*   **Zadanie:**
    *   Dodaj props `lastEatenAt: string | null | undefined`.
    *   Wyświetl datę, jeśli jest dostępna.

```tsx
// frontend/src/features/recipes/templates/shared/components/PlannerTemplateRenderer.tsx

// ...

interface PlannerTemplateRendererProps {
  // ...
  lastEatenAt?: string | null; // Dodaj to pole
}

export const PlannerTemplateRenderer: React.FC<PlannerTemplateRendererProps> = ({
  template,
  lastEatenLabel,
  lastEatenAt, // Pobierz z propsów
  // ...
}) => {
  // ...
  return (
    <Card>
      {/* ... (istniejący kod) */}
      {lastEatenAt && (
        <div className="text-xs text-muted-foreground">
          {lastEatenLabel}: {new Date(lastEatenAt).toLocaleDateString()}
        </div>
      )}
    </Card>
  );
};
```

*   **Uwaga:** Upewnij się, że `TemplateDraggableCard` również przekazuje `lastEatenAt` do `PlannerTemplateRenderer`. Typ `RecipeTemplateListItemViewOutput` będzie musiał być zaktualizowany lub rzutowany na nowy, szerszy typ z `lastEatenAt`.

### 5. Weryfikacja

*   Po zakończeniu implementacji, uruchom `./check.sh --detailed`, aby upewnić się, że wszystkie testy, linting i budowanie przechodzą pomyślnie.
