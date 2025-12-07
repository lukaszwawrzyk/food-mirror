# Plan Implementacji: Unified Meal Creator Wizard

## Przegląd

Ten dokument zawiera szczegółowy plan implementacji dla PRD "Unified Meal Creator Wizard". Plan dzieli pracę na logiczne zadania, które mogą być wykonane przez junior developera. Każde zadanie zawiera:

- Opis i cel
- Listę plików do modyfikacji/utworzenia
- Snippety kodu i przykłady
- Kryteria akceptacji

---

## Obecny Stan Kodu

### Backend

**Aktualne DTOs** (`backend/src/foodapp/features/eating_plan/dtos.py`):

- `AddMealsRequest` - przyjmuje `cells: list[CellCoord]` dla manualnego placement
- `AutoPlaceRequest` - osobny request dla auto-placement
- Oba mają `source`, `participants`, `default_portion`, `link_info`

**Aktualne endpointy** (`backend/src/foodapp/features/eating_plan/api.py`):

- `POST /api/eating-plan/meals` - używa `AddMealsRequest`
- `POST /api/eating-plan/auto-place` - używa `AutoPlaceRequest`

### Frontend

**Obecne komponenty meal creation**:

- `MiniSelectorDialog.tsx` - modal z griddem 7x3 do multi-select placement
- `AdHocTile.tsx` - kafelek "Create Ad-hoc Meal" w bibliotece
- `PlannerRecipeEditorPage.tsx` - pełnostronicowy edytor przepisów (2 kroki: recipe + portions)
- `RecipeTemplateLibraryPanel.tsx` - panel z listą szablonów, obsługuje drag&drop

**Obecne hooki/mutations**:

- `useAddMeals` - wrapper na `addMeals` API call
- `useBulkPutFromTemplate` - multi-cell placement z template
- `useAutoPlaceFromTemplate` - auto-placement z template

**Obecne flow**:

1. **Prosty D&D szablonu** → bezpośrednie wywołanie `addMeals` z pojedynczą celką
2. **Shift + D&D szablonu** → nawigacja do `PlannerRecipeEditorPage` (pokazuje krok portions)
3. **Klik "Calendar" na szablonie** → otwiera `MiniSelectorDialog`, potem `useBulkPutFromTemplate`
4. **Klik "Wand" na szablonie** → wywołuje `useAutoPlaceFromTemplate`
5. **Ad-hoc z biblioteki** → nawigacja do `PlannerRecipeEditorPage`

---

## Architektura Docelowa

### Decyzja: Full-page Route vs Modal

**Wybrana opcja: Full-page Route** (`/planner/meal/create`)

**Uzasadnienie**:

- ✅ Zachowuje obecny UX pattern - użytkownicy są już przyzwyczajeni do full-page flow
- ✅ Więcej przestrzeni dla złożonego 3-step wizarda
- ✅ Mobile-friendly - brak problemów z małymi ekranami
- ✅ Browser back button działa naturalnie
- ✅ Deep linking możliwy (można dzielić się linkami)
- ✅ Prostsze state management - URL jako source of truth

**Uwaga o modalach**: Single-purpose modals dla edycji (Task 9) **pozostają modalami**, bo są prostsze i nie wymagają pełnej przestrzeni ekranu.

### Komponenty Wizarda

```
MealCreatorWizardPage (Full-page Route: /planner/meal/create)
├── Page Container
├── WizardHeader (Tabs: Recipe | Portions | Placement)
├── WizardContent
│   ├── RecipeEditorView (Step 1)
│   ├── PortionsEditorView (Step 2)
│   └── PlacementSelectorView (Step 3) - owns MiniSelectorDialog logic
└── WizardFooter (Dynamic Primary Button, Next/Back, Cancel)
```

**Lokalizacja komponentów**:

- Main page: `frontend/src/features/planner/meal/MealCreatorWizardPage.tsx`
- View components: `frontend/src/features/planner/meal/components/`
- Types: `frontend/src/features/planner/meal/types.ts`

### Unified Backend DTO

```python
Placement = CellPlacement | AutoPlacement
AddMealRequest:
  - source: RecipeSourceFromTemplate | RecipeSourceAdHoc
  - participants: list[ParticipantPortion]
  - placement: Placement  # <-- NEW FIELD
  - default_portion: Decimal
  - link_info: LinkInfo
```

---

## Zadania

### Task 1: Backend - Wprowadzenie Unified Placement DTO

**Cel**: Zunifikować `AddMealsRequest` i `AutoPlaceRequest` poprzez wprowadzenie discriminated union `Placement`.

**Pliki do modyfikacji**:

1. `backend/src/foodapp/features/eating_plan/dtos.py`
2. `backend/src/foodapp/features/eating_plan/commands.py`
3. `backend/src/foodapp/features/eating_plan/api.py`
4. `backend/src/foodapp/features/eating_plan/service.py`

**Kroki**:

#### 1.1. Zdefiniuj nowe typy `Placement` w `dtos.py`

Dodaj na początku pliku (po importach, przed istniejącymi klasami):

```python
from typing import Annotated, Literal, Union
from pydantic import Field

class CellPlacement(BaseModel):
    """Specifies manual placement in a list of cells."""
    type: Literal["cells"] = "cells"
    cells: list[CellCoord]

class AutoPlacement(BaseModel):
    """Specifies automatic placement."""
    type: Literal["auto"] = "auto"

Placement = Annotated[
    Union[CellPlacement, AutoPlacement],
    Field(discriminator="type"),
]
```

#### 1.2. Zmień `AddMealsRequest` aby używał `Placement`

Zastąp obecną definicję `AddMealsRequest`:

```python
class AddMealsRequest(BaseModel):
    """
    Fully unified request for adding meals to eating plan.
    Supports both manual and auto-placement.
    """
    source: RecipeSourceFromTemplate | RecipeSourceAdHoc
    participants: list[ParticipantPortion]
    placement: Placement  # <-- Changed from cells: list[CellCoord]
    default_portion: Decimal = Field(default=Decimal("1.00"))
    link_info: LinkInfo

    def to_command(self) -> AddMealsCommand:
        return AddMealsCommand(**self.model_dump())
```

#### 1.3. Usuń `AutoPlaceRequest`

Usuń `AutoPlaceRequest` i odpowiadający command jak i endpoint `/auto-place` oraz metodę w service - nie zostawiamy śmieci!

#### 1.4. Zaktualizuj `AddMealsCommand` w `commands.py`

W pliku `backend/src/foodapp/features/eating_plan/commands.py`, znajdź `AddMealsCommand` i zmień:

```python
class AddMealsCommand(BaseModel):
    source: RecipeSourceFromTemplate | RecipeSourceAdHoc
    participants: list[ParticipantPortion]
    placement: Placement  # <-- Changed from cells: list[CellCoord]
    default_portion: Decimal
    link_info: LinkInfo
```

#### 1.5. Zaktualizuj logikę service w `service.py`

W `EatingPlanService.add_meals()`, zmień:

```python
async def add_meals(self, cmd: AddMealsCommand) -> list[EatingPlanEntry]:
    """Add meals with unified placement (manual or auto)."""
    recipe = await self._resolve_recipe_from_source(cmd.source, cmd.link_info)

    all_entries: list[EatingPlanEntry] = []

    # Determine cells based on placement type
    if cmd.placement.type == "auto": # tutaj sprawdź instanceof albo użyj match z pythona!
        # Find first compatible free cells
        cells = await self._find_free_cells_for_auto_placement(cmd.source)
        if not cells:
            raise ValueError("No compatible free slots found for auto-placement") # ofc tu użyj domain error odpowiednio!
    else:
        # Use manually specified cells
        cells = cmd.placement.cells

    for cell in cells:
        entries = await self._create_entries_for_participants(
            cmd.participants,
            cell.date,
            cell.slot_id,
            recipe.id,
            cmd.default_portion,
        )
        all_entries.extend(entries)

    return all_entries
```

**UWAGA**: Metoda `_find_free_cells_for_auto_placement()` już istnieje w ramach `auto_place()`. Można ją wyekstraktować jako helper:

```python
async def _find_free_cells_for_auto_placement(
    self,
    source: RecipeSourceFromTemplate | RecipeSourceAdHoc
) -> list[CellCoord]:
    """Find first compatible free cell based on allowed_slot_ids."""
    # Extract allowed_slot_ids from source
    if isinstance(source, RecipeSourceFromTemplate):
        template = await self._recipe_templates_repo.get_by_id(source.template_id)
        allowed_slot_ids = template.allowed_slot_ids if template else None
    else:
        allowed_slot_ids = source.allowed_slot_ids if source.allowed_slot_ids else None

    # Reuse existing logic from auto_place
    # ... (skopiuj logikę z obecnej metody auto_place)
```

#### 1.6. Zaktualizuj endpoint w `api.py`

Dodaj komentarz w endpointcie `add_meals`:

```python
@router.post("/meals", response_model=list[EatingPlanEntry], status_code=HttpStatus.CREATED)
async def add_meals(
    request: AddMealsRequest,
    api: EatingPlanApi = Depends(get_eating_plan_api),
) -> list[EatingPlanEntry]:
    """
    Unified endpoint for adding meals from template or ad-hoc recipe.

    Supports:
    - Single or multiple cells (placement.type = "cells")
    - Auto-placement (placement.type = "auto")
    - Custom portions per participant
    - Recipe linking strategies (AUTO/LINKED/INDEPENDENT)
    """
    return await api.service.add_meals(request.to_command())
```

**Kryteria akceptacji**:

- [ ] `Placement` union type zdefiniowany w `dtos.py` z discriminator "type"
- [ ] `AddMealsRequest` używa `placement: Placement` zamiast `cells`
- [ ] `AddMealsCommand` zaktualizowany analogicznie
- [ ] `EatingPlanService.add_meals()` obsługuje oba typy placement
- [ ] Istniejące testy przechodzą (mogą wymagać aktualizacji payloadów)

---

### Task 2: Frontend - Wygenerowanie TypeScript types z backend API

**Cel**: Upewnić się, że frontend ma aktualne typy po zmianie backend DTO.

**Pliki do wygenerowania**:

- `frontend/src/api/gen/types.gen.ts`

**Kroki**:

1. Uruchom generator OpenAPI/TypeScript:

```bash
cd frontend
./update_openapi_client.sh
# lub jakkolwiek jest skonfigurowany generator
```

2. Zweryfikuj, że nowe typy są obecne:
   - `CellPlacement` z `type: "cells"` i `cells: CellCoord[]`
   - `AutoPlacement` z `type: "auto"`
   - `Placement` jako union type
   - `AddMealsRequest` ma pole `placement: Placement`

**Kryteria akceptacji**:

- [ ] Typy wygenerowane bez błędów
- [ ] `Placement` union type dostępny we frontend types
- [ ] Brak błędów TypeScript w istniejących plikach po regeneracji

---

### Task 3: Frontend - Stworzenie podstawowej struktury MealCreatorWizardPage

**Cel**: Stworzyć główny komponent wizarda jako full-page route z trzema krokami i logiką nawigacji.

**Pliki do utworzenia**:

1. `frontend/src/features/planner/meal/MealCreatorWizardPage.tsx`
2. `frontend/src/features/planner/meal/types.ts`
3. `frontend/src/features/planner/meal/components/` (folder dla view components)

**Plik**: `types.ts`

```typescript
import type {
  CellCoord,
  RecipeSourceFromTemplate,
  RecipeSourceAdHoc,
  ParticipantPortion,
} from "../../../api/gen/types.gen";

export type WizardStep = "recipe" | "portions" | "placement";

export interface WizardState {
  // Step 1: Recipe
  recipeSource: RecipeSourceFromTemplate | RecipeSourceAdHoc | null;
  recipeValid: boolean;

  // Step 2: Portions
  participants: ParticipantPortion[];
  defaultPortion: string;

  // Step 3: Placement
  selectedCells: CellCoord[];
  autoPlaceEnabled: boolean;
}

// URL Search params for route
export interface MealCreatorSearchParams {
  step?: WizardStep; // Current step
  templateId?: string; // If creating from template
  date?: string; // Pre-selected cell date
  slotId?: string; // Pre-selected cell slotId
  autoPlace?: boolean; // If auto-place should be pre-checked
}
```

**Plik**: `MealCreatorWizardPage.tsx` (skeleton)

```typescript
import React from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { Page } from '../../../shared/components/layout/Page';
import { Button } from '../../../shared/components/ui/button';
import type { WizardStep, WizardState, MealCreatorSearchParams } from './types';

export const MealCreatorWizardPage: React.FC = () => {
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as MealCreatorSearchParams;

  // Determine initial step from URL or default to 'recipe'
  const initialStep: WizardStep = search.step ?? 'recipe';

  const [currentStep, setCurrentStep] = React.useState<WizardStep>(initialStep);
  const [wizardState, setWizardState] = React.useState<WizardState>({
    recipeSource: null,
    recipeValid: false,
    participants: [],
    defaultPortion: '1.00',
    selectedCells: search.date && search.slotId ? [{ date: search.date, slotId: search.slotId }] : [],
    autoPlaceEnabled: search.autoPlace ?? false,
  });

  // Navigation handlers
  const goToStep = (step: WizardStep) => {
    setCurrentStep(step);
    // Update URL to reflect current step
    void navigate({
      search: { ...search, step },
    });
  };

  const handleNext = () => {
    // TODO: Implement step progression logic
  };

  const handleBack = () => {
    // TODO: Implement step regression logic
  };

  const handleCancel = () => {
    // Navigate back to planner, preserving planner state
    void navigate({ to: '/planner' });
  };

  const handleSubmit = async () => {
    // TODO: Implement submission logic
    // After success, navigate back to planner
  };

  return (
    <Page>
      <div className="mx-auto max-w-4xl space-y-6 py-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Add Meal</h1>
        </div>

        {/* TODO: Step tabs */}
        {/* TODO: Step content */}

        {/* Footer with actions */}
        <div className="flex items-center justify-between pt-6 border-t">
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <div className="flex items-center gap-2">
            {/* TODO: Next/Back and primary action buttons */}
          </div>
        </div>
      </div>
    </Page>
  );
};
```

**Routing Setup**:

W pliku routing (np. `frontend/src/router.tsx` lub w Tanstack Router config), dodaj route:

```typescript
{
  path: '/planner/meal/create',
  component: MealCreatorWizardPage,
}
```

**Kryteria akceptacji**:

- [ ] Folder `meal/` utworzony w `frontend/src/features/planner/`
- [ ] Komponenty kompilują się bez błędów TypeScript
- [ ] Route `/planner/meal/create` działa poprawnie
- [ ] Nawigacja do strony i z powrotem do plannera działa
- [ ] Stan wizarda (`WizardState`) jest zarządzany w komponencie
- [ ] URL search params są poprawnie parsowane i używane

---

### Task 4: Frontend - Implementacja Step 1: RecipeEditorView

**Cel**: Wyekstraktować logikę formularza przepisu z `PlannerRecipeEditorPage.tsx` do reużywalnego komponentu view.

**Pliki do utworzenia**:

1. `frontend/src/features/planner/meal/components/RecipeEditorView.tsx`

**Pliki do referencji**:

- `frontend/src/features/planner/recipe/components/RecipeForm.tsx` (istniejący komponent)

**Plik**: `RecipeEditorView.tsx`

```typescript
import React from 'react';
import type { RecipeSourceAdHoc, RecipeSourceFromTemplate } from '../../../../../api/gen/types.gen';
import { RecipeForm, type RecipeFormData } from '../../../recipe/components/RecipeForm';

interface RecipeEditorViewProps {
  mode: 'adHoc' | 'fromTemplate';
  initialData?: RecipeFormData;
  templateId?: string;
  onValidationChange: (isValid: boolean) => void;
  onChange: (source: RecipeSourceAdHoc | RecipeSourceFromTemplate) => void;
}

export const RecipeEditorView: React.FC<RecipeEditorViewProps> = ({
  mode,
  initialData,
  templateId,
  onValidationChange,
  onChange,
}) => {
  const [formData, setFormData] = React.useState<RecipeFormData>(
    initialData ?? {
      name: '',
      notes: '',
      ingredients: [],
      allowedSlotIds: [],
    }
  );

  React.useEffect(() => {
    // Validate and emit changes
    const isValid = formData.name.trim().length > 0;
    onValidationChange(isValid);

    if (isValid) {
      if (mode === 'fromTemplate' && templateId) {
        onChange({ templateId });
      } else {
        onChange({
          name: formData.name,
          notes: formData.notes || null,
          ingredients: formData.ingredients.map(ing => ({
            productId: ing.productId,
            mass: { grams: Number(ing.grams) },
          })),
          allowedSlotIds: formData.allowedSlotIds,
        });
      }
    }
  }, [formData, mode, templateId, onChange, onValidationChange]);

  return (
    <div className="space-y-4">
      <RecipeForm
        value={formData}
        onChange={setFormData}
        productsMap={new Map()} // TODO: implement product loading - oczywiscie nie mozesz zostawiac todo w kodzie - ma byc pełna implementacja
        onProductsFetched={() => {}}
        mealSlots={[]} // TODO: pass from parent - oczywiscie nie mozesz zostawiac todo w kodzie - ma byc pełna implementacja
      />
    </div>
  );
};
```

**Kryteria akceptacji**:

- [ ] `RecipeEditorView` renderuje się poprawnie
- [ ] Walidacja działa (name is required)
- [ ] `onChange` callback emituje poprawny `RecipeSource`
- [ ] Komponent jest niezależny od routing i może być użyty w modalu

---

### Task 5: Frontend - Implementacja Step 2: PortionsEditorView

**Cel**: Wyekstraktować logikę portion assignment do reużywalnego view.

**Pliki do utworzenia**:

1. `frontend/src/features/planner/meal/components/PortionsEditorView.tsx`

**Pliki do referencji**:

- `frontend/src/features/planner/recipe/components/PortionAssignmentForm.tsx`

**Plik**: `PortionsEditorView.tsx`

```typescript
import React from 'react';
import type { ParticipantPortion, User } from '../../../../../api/gen/types.gen';
import { PortionAssignmentForm } from '../../../recipe/components/PortionAssignmentForm';

interface PortionsEditorViewProps {
  users: User[];
  initialParticipants: ParticipantPortion[];
  defaultPortion: string;
  onChange: (participants: ParticipantPortion[], defaultPortion: string) => void;
}

export const PortionsEditorView: React.FC<PortionsEditorViewProps> = ({
  users,
  initialParticipants,
  defaultPortion,
  onChange,
}) => {
  return (
    <div className="space-y-4">
      <PortionAssignmentForm
        users={users}
        initialParticipants={initialParticipants}
        defaultPortion={defaultPortion}
        onSubmit={async (participants) => {
          onChange(participants, defaultPortion);
        }}
        onBack={() => {}}
        showBackButton={false}
      />
    </div>
  );
};
```

**Uwaga**: Możesz potrzebować zrefaktoryzować `PortionAssignmentForm` aby nie zawierał własnych przycisków submit/back (albo przyjmował prop aby je ukryć).

**Kryteria akceptacji**:

- [ ] `PortionsEditorView` renderuje listę użytkowników z portion inputs
- [ ] `onChange` emituje listę `ParticipantPortion` kiedy user zmienia wartości
- [ ] Krok jest opcjonalny (może używać defaults)

---

### Task 6: Frontend - Implementacja Step 3: PlacementSelectorView

**Cel**: Przenieść i zaadaptować logikę `MiniSelectorDialog` jako czysty view komponent. `PlacementSelectorView` będzie **ownerem** tej logiki, a `MiniSelectorDialog` stanie się zbędny.

**Pliki do utworzenia**:

1. `frontend/src/features/planner/meal/components/PlacementSelectorView.tsx`

**Pliki do referencji**:

- `frontend/src/features/planner/view/components/dialogs/MiniSelectorDialog.tsx` (logika zostanie przeniesiona)

**Plik**: `PlacementSelectorView.tsx`

```typescript
import React from 'react';
import type { CellCoord, MealSlot } from '../../../../../api/gen/types.gen';
import { Checkbox } from '../../../../../shared/components/ui/checkbox';
import { Label } from '../../../../../shared/components/ui/label';
import { cn } from '../../../../../shared/utils/cn.utils';
import type { PlannerDayVM, PlannerSlotVM } from '../../types';

interface PlacementSelectorViewProps {
  days: PlannerDayVM[];
  slots: PlannerSlotVM[];
  selectedCells: CellCoord[];
  autoPlaceEnabled: boolean;
  onCellsChange: (cells: CellCoord[]) => void;
  onAutoPlaceChange: (enabled: boolean) => void;
}

export const PlacementSelectorView: React.FC<PlacementSelectorViewProps> = ({
  days,
  slots,
  selectedCells,
  autoPlaceEnabled,
  onCellsChange,
  onAutoPlaceChange,
}) => {
  const selectedSet = React.useMemo(
    () => new Set(selectedCells.map((c) => `${c.date}|${c.slotId}`)),
    [selectedCells]
  );

  const handleToggleCell = (cell: CellCoord) => {
    const key = `${cell.date}|${cell.slotId}`;
    const newSet = new Set(selectedSet);
    if (newSet.has(key)) {
      newSet.delete(key);
    } else {
      newSet.add(key);
    }

    const newCells = Array.from(newSet).map((k) => {
      const [date, slotId] = k.split('|');
      return { date, slotId };
    });
    onCellsChange(newCells);
  };

  const gridColumns = `auto repeat(${slots.length}, minmax(0, 1fr))`;

  return (
    <div className="space-y-4">
      {/* Auto-place checkbox */}
      <div className="flex items-center space-x-2">
        <Checkbox
          id="auto-place"
          checked={autoPlaceEnabled}
          onCheckedChange={onAutoPlaceChange}
        />
        <Label htmlFor="auto-place">Place automatically</Label>
      </div>

      {/* Grid */}
      <div
        className={cn('grid gap-2', autoPlaceEnabled && 'opacity-50 pointer-events-none')}
        style={{ gridTemplateColumns: gridColumns }}
      >
        {/* Header row */}
        <div className="p-2 text-sm font-medium text-muted-foreground">Day</div>
        {slots.map((slot) => (
          <div key={slot.slotId} className="p-2 text-center text-sm font-medium">
            {slot.slotName}
          </div>
        ))}

        {/* Data rows */}
        {days.map((day) => (
          <React.Fragment key={day.dateIso}>
            <div className="p-2 text-sm font-semibold">{day.label}</div>
            {slots.map((slot) => {
              const cell = { date: day.dateIso, slotId: slot.slotId };
              const key = `${cell.date}|${cell.slotId}`;
              const isSelected = selectedSet.has(key);
              const daySlot = day.slots.find((s) => s.slotId === slot.slotId);
              const isOccupied = daySlot && daySlot.meals.length > 0;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleToggleCell(cell)}
                  className={cn(
                    'rounded border p-2 text-sm transition',
                    isSelected && 'border-primary bg-primary/10',
                    isOccupied && 'bg-muted'
                  )}
                  disabled={autoPlaceEnabled}
                >
                  {isSelected && '✓'}
                </button>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
```

**Kryteria akceptacji**:

- [ ] Grid 7x3 renderuje się poprawnie (ofc nie musi być x3 - to zalezy ile jest meal slotów)
- [ ] Użytkownik może multi-select cells
- [ ] Checkbox "Place automatically" disabluje grid
- [ ] `onCellsChange` i `onAutoPlaceChange` są wywoływane poprawnie

---

### Task 7: Frontend - Połączenie kroków w MealCreatorWizardPage

**Cel**: Zintegrować trzy view komponenty w głównej stronie wizarda z nawigacją i logiką submitu.

**Pliki do modyfikacji**:

1. `frontend/src/features/planner/meal/MealCreatorWizardPage.tsx`

**Zmiany w `MealCreatorWizardPage.tsx`**:

1. Dodaj importy view komponentów
2. Dodaj tabs do nawigacji po krokach
3. Renderuj odpowiedni view w zależności od `currentStep`
4. Zaimplementuj logikę `handleNext`, `handleBack`, `handleSubmit`
5. Po sukcesie, nawiguj z powrotem do plannera

**Snippet - Tabs**:

```typescript
import { Tabs, TabsList, TabsTrigger } from '../../../../../shared/components/ui/tabs';

// Inside component:
<Tabs value={currentStep} onValueChange={(value) => setCurrentStep(value as WizardStep)}>
  <TabsList>
    <TabsTrigger value="recipe">Recipe</TabsTrigger>
    <TabsTrigger value="portions">Portions</TabsTrigger>
    <TabsTrigger value="placement">Placement</TabsTrigger>
  </TabsList>
</Tabs>
```

**Snippet - Step Content Rendering**:

```typescript
const renderStepContent = () => {
  switch (currentStep) {
    case 'recipe':
      return (
        <RecipeEditorView
          mode={context.adHocMode ? 'adHoc' : 'fromTemplate'}
          templateId={context.templateId}
          onValidationChange={(valid) => {
            setWizardState((prev) => ({ ...prev, recipeValid: valid }));
          }}
          onChange={(source) => {
            setWizardState((prev) => ({ ...prev, recipeSource: source }));
          }}
        />
      );
    case 'portions':
      return (
        <PortionsEditorView
          users={users}
          initialParticipants={wizardState.participants}
          defaultPortion={wizardState.defaultPortion}
          onChange={(participants, defaultPortion) => {
            setWizardState((prev) => ({ ...prev, participants, defaultPortion }));
          }}
        />
      );
    case 'placement':
      return (
        <PlacementSelectorView
          days={plannerDays}
          slots={plannerSlots}
          selectedCells={wizardState.selectedCells}
          autoPlaceEnabled={wizardState.autoPlaceEnabled}
          onCellsChange={(cells) => {
            setWizardState((prev) => ({ ...prev, selectedCells: cells }));
          }}
          onAutoPlaceChange={(enabled) => {
            setWizardState((prev) => ({ ...prev, autoPlaceEnabled: enabled }));
          }}
        />
      );
  }
};
```

**Snippet - Footer Actions**:

```typescript
const isRecipeStepValid = wizardState.recipeValid;
const isPlacementStepValid = wizardState.autoPlaceEnabled || wizardState.selectedCells.length > 0;

const canSubmit = isRecipeStepValid && isPlacementStepValid;

const primaryButtonLabel = (() => {
  if (!isRecipeStepValid) return 'Specify Recipe';
  if (!isPlacementStepValid) return 'Select Placement';
  return 'Add Meal';
})();

const handlePrimaryClick = () => {
  if (!isRecipeStepValid) {
    setCurrentStep('recipe');
  } else if (!isPlacementStepValid) {
    setCurrentStep('placement');
  } else {
    void handleSubmit();
  }
};

// In JSX:
<DialogFooter>
  <Button variant="outline" onClick={onClose}>
    Cancel
  </Button>
  {currentStep !== 'recipe' && (
    <Button variant="outline" onClick={handleBack}>
      Back
    </Button>
  )}
  {currentStep !== 'placement' && (
    <Button onClick={handleNext}>
      Next
    </Button>
  )}
  <Button onClick={handlePrimaryClick} disabled={!canSubmit}>
    {primaryButtonLabel}
  </Button>
</DialogFooter>
```

**Snippet - Submit Logic**:

```typescript
const addMealsMutation = useAddMeals({ fromDate, toDate });

const handleSubmit = async () => {
  if (!wizardState.recipeSource) return;

  const placement = wizardState.autoPlaceEnabled
    ? { type: "auto" as const }
    : { type: "cells" as const, cells: wizardState.selectedCells };

  try {
    await addMealsMutation.mutateAsync({
      source: wizardState.recipeSource,
      participants: wizardState.participants,
      placement,
      defaultPortion: wizardState.defaultPortion,
      linkInfo: {
        mode: "auto",
        start: fromDate,
        end: toDate,
      },
    });

    toast.success("Meal added successfully");

    // Navigate back to planner
    void navigate({ to: "/planner" });
  } catch (error) {
    toast.error("Failed to add meal");
    console.error(error);
  }
};
```

**Kryteria akceptacji**:

- [ ] Tabs działają i przełączają kroki
- [ ] Next/Back buttons działają poprawnie
- [ ] Dynamic primary button pokazuje odpowiedni label i akcję
- [ ] Submit wywołuje `addMealsMutation` z poprawnym payloadem (unified `placement`)
- [ ] Po sukcesie, użytkownik jest przekierowywany z powrotem do plannera
- [ ] Planner automatycznie refetchuje dane (dzięki query invalidation)

---

### Task 8: Frontend - Integracja wizarda z istniejącymi entry points

**Cel**: Zastąpić obecne flow nawigacją do `/planner/meal/create` z odpowiednimi search params.

**Pliki do modyfikacji**:

1. `frontend/src/features/planner/view/PlannerPage.tsx`
2. `frontend/src/features/planner/view/components/RecipeTemplateLibraryPanel.tsx`

**Zmiany w `PlannerPage.tsx`**:

#### 8.1. Zastąp `MiniSelectorDialog` nawigacją do wizarda

**Było**:

```typescript
const handleOpenMiniSelector = (template: RecipeTemplateListItemViewOutput) => {
  setMiniSelectorTemplate(template);
};

<MiniSelectorDialog
  isOpen={miniSelectorTemplate !== null}
  template={miniSelectorTemplate}
  days={plannerData.viewModel.days}
  slots={plannerData.viewModel.slots}
  onClose={handleCloseMiniSelector}
  onConfirm={handleMiniSelectorConfirm}
/>
```

**Będzie**:

```typescript
const handleOpenMiniSelector = (template: RecipeTemplateListItemViewOutput) => {
  void navigate({
    to: "/planner/meal/create",
    search: {
      step: "placement",
      templateId: template.templateId,
    },
  });
};

// Remove <MiniSelectorDialog /> completely
```

#### 8.2. Zastąp auto-place nawigacją do wizarda

**Było**:

```typescript
const handleAutoPlace = async (template: RecipeTemplateListItemViewOutput) => {
  await autoPlaceMutation.mutateAsync({...});
};
```

**Będzie**:

```typescript
const handleAutoPlace = (template: RecipeTemplateListItemViewOutput) => {
  void navigate({
    to: "/planner/meal/create",
    search: {
      step: "placement",
      templateId: template.templateId,
      autoPlace: true,
    },
  });
};
```

#### 8.3. Ad-hoc tile actions

**Było**: Nawigacja do `/planner/recipe/new`

**Będzie**:

```typescript
const handleAdHocMiniSelector = () => {
  void navigate({
    to: "/planner/meal/create",
    search: {
      step: "recipe",
    },
  });
};

const handleAdHocAutoPlace = () => {
  void navigate({
    to: "/planner/meal/create",
    search: {
      step: "recipe",
      autoPlace: true,
    },
  });
};
```

#### 8.4. Shift + Drag & Drop

Dodaj obsługę modyfikatora `Shift` w `handleDrop`:

```typescript
const handleDrop = (event: DragEndEvent) => {
  const { active, over } = event;

  if (!over) return;

  const dragData = active.data.current;
  const shiftPressed = event.activatorEvent?.shiftKey ?? false;

  if (dragData?.type === "template") {
    const cell = {
      date: over.data.current.date,
      slotId: over.data.current.slotId,
    };

    if (shiftPressed) {
      // Navigate to wizard with portions step and pre-selected cell
      void navigate({
        to: "/planner/meal/create",
        search: {
          step: "portions",
          templateId: dragData.templateId,
          date: cell.date,
          slotId: cell.slotId,
        },
      });
    } else {
      // Direct drop (existing flow)
      void handleDirectDrop(dragData.templateId, cell);
    }
  }
};
```

**Kryteria akceptacji**:

- [ ] Klik "Calendar" na template nawiguje do wizarda na step placement
- [ ] Klik "Wand" na template nawiguje do wizarda na step placement z autoPlace=true
- [ ] Ad-hoc tile actions nawigują do wizarda na step recipe
- [ ] Shift + D&D nawiguje do wizarda na step portions z pre-selected cell
- [ ] Prosty D&D (bez Shift) nadal działa jak wcześniej (direct drop)
- [ ] `MiniSelectorDialog` jest usunięty
- [ ] Browser back button wraca z wizarda do plannera z zachowanym stanem
- [ ] Po zakończeniu wizarda, user wraca do plannera i widzi nowo dodany meal

---

### Task 9: Frontend - Single-purpose modals dla edycji istniejących meals

**Cel**: Reużyć view komponenty wizarda w single-purpose modalach do edycji istniejących posiłków.

**Pliki do utworzenia**:

1. `frontend/src/features/planner/view/components/modals/EditIngredientsModal.tsx`
2. `frontend/src/features/planner/view/components/modals/AdjustPortionsModal.tsx`
3. `frontend/src/features/planner/view/components/modals/MoveMealModal.tsx`

**Plik**: `EditIngredientsModal.tsx`

```typescript
import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../../../../../shared/components/ui/dialog';
import { Button } from '../../../../../shared/components/ui/button';
import { RecipeEditorView } from '../../../meal/components/RecipeEditorView';
import type { RecipeId } from '../../../../../api/gen/types.gen';

interface EditIngredientsModalProps {
  isOpen: boolean;
  recipeId: RecipeId;
  onClose: () => void;
  onSave: (recipeData: any) => Promise<void>;
}

export const EditIngredientsModal: React.FC<EditIngredientsModalProps> = ({
  isOpen,
  recipeId,
  onClose,
  onSave,
}) => {
  const [isValid, setIsValid] = React.useState(false);
  const [recipeData, setRecipeData] = React.useState<any>(null);

  const handleSave = async () => {
    if (!recipeData) return;
    await onSave(recipeData);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Edit Ingredients</DialogTitle>
          {/* TODO: Show usage banner if used in multiple meals */}
        </DialogHeader>

        <RecipeEditorView
          mode="adHoc"
          onValidationChange={setIsValid}
          onChange={setRecipeData}
        />

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!isValid}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
```

Analogicznie stwórz `AdjustPortionsModal` (używa `PortionsEditorView` z `meal/components/`) i `MoveMealModal` (używa `PlacementSelectorView` z `meal/components/`).

**Integracja w meal card overflow menu**:

W komponencie meal card (`MealCard.tsx` lub podobny), dodaj akcje:

- "Edit Ingredients" → otwiera `EditIngredientsModal`
- "Adjust Portions" → otwiera `AdjustPortionsModal`
- "Move" → otwiera `MoveMealModal`

**Kryteria akceptacji**:

- [ ] Każdy modal reużywa odpowiedni view komponent z wizarda
- [ ] Modals mają dedykowany "Save" button
- [ ] "Edit Ingredients" pokazuje usage banner (jeśli recipe użyty w wielu miejscach)
- [ ] Akcje w overflow menu triggują odpowiednie modals

---

### Task 10: Backend - Testy dla unified placement API

**Cel**: Napisać testy dla nowego unified API z różnymi typami placement.

**Pliki do modyfikacji/utworzenia**:

1. `backend/tests/api/eating_plan/test_unified_placement.py` (nowy plik)

**Przykładowe testy**:

```python
import pytest
from decimal import Decimal
from foodapp.features.eating_plan.dtos import AddMealsRequest

async def test_add_meals_with_cell_placement(client, auth_headers, test_template):
    """Test adding meals with manual cell placement."""
    payload = {
        "source": {"templateId": str(test_template.id)},
        "placement": {
            "type": "cells",
            "cells": [
                {"date": "2025-01-01", "slotId": "breakfast"},
                {"date": "2025-01-02", "slotId": "lunch"},
            ]
        },
        "participants": [{"userId": "user1", "portion": None}],
        "defaultPortion": "1.00",
        "linkInfo": {"mode": "auto", "start": "2025-01-01", "end": "2025-01-07"}
    }

    response = await client.post("/api/eating-plan/meals", json=payload, headers=auth_headers)

    assert response.status_code == 201
    data = response.json()
    assert len(data) == 2  # 2 cells * 1 user = 2 entries


async def test_add_meals_with_auto_placement(client, auth_headers, test_template):
    """Test adding meals with auto placement."""
    payload = {
        "source": {"templateId": str(test_template.id)},
        "placement": {"type": "auto"},
        "participants": [{"userId": "user1", "portion": None}],
        "defaultPortion": "1.00",
        "linkInfo": {"mode": "auto", "start": "2025-01-01", "end": "2025-01-07"}
    }

    response = await client.post("/api/eating-plan/meals", json=payload, headers=auth_headers)

    assert response.status_code == 201
    data = response.json()
    assert len(data) > 0  # Should find and place in free slot


async def test_add_meals_with_ad_hoc_and_cell_placement(client, auth_headers):
    """Test adding ad-hoc meal with cell placement."""
    payload = {
        "source": {
            "name": "Test Ad-hoc Meal",
            "notes": None,
            "ingredients": [],
            "allowedSlotIds": []
        },
        "placement": {
            "type": "cells",
            "cells": [{"date": "2025-01-01", "slotId": "dinner"}]
        },
        "participants": [{"userId": "user1", "portion": "1.5"}],
        "defaultPortion": "1.00",
        "linkInfo": {"mode": "auto", "start": "2025-01-01", "end": "2025-01-07"}
    }

    response = await client.post("/api/eating-plan/meals", json=payload, headers=auth_headers)

    assert response.status_code == 201
    data = response.json()
    assert len(data) == 1
    assert data[0]["portion"] == "1.50"
```

**Kryteria akceptacji**:

- [ ] Testy dla `placement.type = "cells"` przechodzą
- [ ] Testy dla `placement.type = "auto"` przechodzą
- [ ] Testy dla ad-hoc + placement combinations przechodzą
- [ ] Istniejące testy zaktualizowane do nowego formatu payloadu

---

### Task 11: Frontend - Usunięcie starych komponentów i migracja

**Cel**: Cleanup - usunąć lub zdeprecjonować stare komponenty, które zostały zastąpione wizardem.

**Pliki do usunięcia**:

1. `frontend/src/features/planner/view/components/dialogs/MiniSelectorDialog.tsx` - logika przeniesiona do `PlacementSelectorView`
2. `frontend/src/features/planner/hooks/useBulkPutFromTemplate.ts` - zastąpione przez `useAddMeals` z unified placement
3. `frontend/src/features/planner/hooks/useAutoPlaceFromTemplate.ts` - zastąpione przez `useAddMeals` z unified placement
4. `frontend/src/features/planner/recipe/PlannerRecipeEditorPage.tsx` - zastąpione przez `MealCreatorWizardPage`
5. Route `/planner/recipe/new` i `/planner/recipe/:recipeId` - zastąpione przez `/planner/meal/create`

**Uwaga**: Możesz zachować stare komponenty jako fallback podczas implementacji, ale po ukończeniu wszystkich tasków i przetestowaniu, powinny być usunięte.

**Pliki do aktualizacji**:

- Wszystkie miejsca używające starych hooków → migrate to `useAddMeals` z unified placement
- Wszystkie linki/nawigacja do starych route → update to `/planner/meal/create`

**Kryteria akceptacji**:

- [ ] `MiniSelectorDialog` usunięty
- [ ] Stare hooki (`useBulkPutFromTemplate`, `useAutoPlaceFromTemplate`) usunięte
- [ ] `PlannerRecipeEditorPage` usunięty
- [ ] Stare routes usunięte z router config
- [ ] Wszystkie miejsca używające starych APIs zaktualizowane
- [ ] Brak nieużywanych importów
- [ ] Aplikacja kompiluje się i działa bez błędów
- [ ] Wszystkie flow działają przez nowy wizard

---

### Task 12: Testy E2E dla nowego flow

**Cel**: Napisać testy Playwright dla unified wizard flow.

**Plik do utworzenia**:
`e2e/tests/planner/meal-creator-wizard.spec.ts`

**Przykładowe scenariusze testowe**:

```typescript
import { test, expect } from "@playwright/test";

test.describe("Meal Creator Wizard", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/planner");
    // Setup: authenticate, wait for planner to load
  });

  test("should create ad-hoc meal using wizard", async ({ page }) => {
    // Click ad-hoc tile calendar icon
    await page.click('[data-testid="adhoc-tile-calendar"]');

    // Should navigate to wizard page on recipe step
    await expect(page).toHaveURL(/\/planner\/meal\/create/);
    await expect(
      page.locator('[data-testid="wizard-step-recipe"]')
    ).toBeVisible();

    // Fill recipe form
    await page.fill('[name="recipe-name"]', "Test Ad-hoc Meal");

    // Click Next
    await page.click('button:has-text("Next")');

    // Should be on portions step
    await expect(
      page.locator('[data-testid="wizard-step-portions"]')
    ).toBeVisible();

    // Click Next
    await page.click('button:has-text("Next")');

    // Should be on placement step
    await expect(
      page.locator('[data-testid="wizard-step-placement"]')
    ).toBeVisible();

    // Select a cell
    await page.click('[data-testid="planner-cell-2025-01-01-breakfast"]');

    // Submit
    await page.click('button:has-text("Add Meal")');

    // Should navigate back to planner
    await expect(page).toHaveURL("/planner");

    // Verify meal added
    await expect(page.locator('[data-testid="meal-card"]')).toContainText(
      "Test Ad-hoc Meal"
    );
  });

  test("should place template with auto-placement", async ({ page }) => {
    // Find a template and click wand icon
    await page.click('[data-testid="template-wand-icon"]').first();

    // Should navigate to wizard with autoPlace enabled
    await expect(page).toHaveURL(/\/planner\/meal\/create.*autoPlace=true/);

    // Auto-place checkbox should be checked
    await expect(
      page.locator('[data-testid="auto-place-checkbox"]')
    ).toBeChecked();

    // Submit
    await page.click('button:has-text("Add Meal")');

    // Should navigate back to planner
    await expect(page).toHaveURL("/planner");

    // Verify meal added somewhere
    await expect(page.locator('[data-testid="meal-card"]')).toHaveCount(1);
  });

  test("should navigate between steps using tabs", async ({ page }) => {
    await page.click('[data-testid="adhoc-tile-calendar"]');

    await expect(page).toHaveURL(/\/planner\/meal\/create/);

    // Click portions tab
    await page.click('[data-testid="wizard-tab-portions"]');
    await expect(
      page.locator('[data-testid="wizard-step-portions"]')
    ).toBeVisible();

    // Click back to recipe tab
    await page.click('[data-testid="wizard-tab-recipe"]');
    await expect(
      page.locator('[data-testid="wizard-step-recipe"]')
    ).toBeVisible();
  });

  test("should handle browser back button", async ({ page }) => {
    await page.click('[data-testid="adhoc-tile-calendar"]');

    await expect(page).toHaveURL(/\/planner\/meal\/create/);

    // Click browser back
    await page.goBack();

    // Should be back on planner
    await expect(page).toHaveURL("/planner");
  });
});
```

**Kryteria akceptacji**:

- [ ] Testy E2E dla głównych scenariuszy wizarda przechodzą
- [ ] Test auto-placement przechodzi
- [ ] Test ad-hoc creation przechodzi
- [ ] Test nawigacji między krokami przechodzi
- [ ] Test browser back button przechodzi

---

### Task 13: Dokumentacja i translations

**Cel**: Dodać klucze tłumaczeń dla nowego UI wizarda.

**Pliki do modyfikacji**:

1. `frontend/src/core/i18n/locales/en.ts`
2. `frontend/src/core/i18n/locales/pl.ts`

**Nowe klucze do dodania**:

```typescript
// en.ts
export const en = {
  // ... existing keys
  recipes: {
    planner: {
      wizard: {
        title: "Add Meal",
        steps: {
          recipe: "Recipe",
          portions: "Portions",
          placement: "Placement",
        },
        actions: {
          next: "Next",
          back: "Back",
          cancel: "Cancel",
          addMeal: "Add Meal",
          save: "Save",
          specifyRecipe: "Specify Recipe",
          selectPlacement: "Select Placement",
        },
        placement: {
          autoPlaceLabel: "Place automatically",
          selectCellsHint: "Select one or more cells to place the meal",
        },
      },
      editModals: {
        editIngredients: {
          title: "Edit Ingredients",
          usageBanner: "This recipe is used in {{count}} meals this week",
        },
        adjustPortions: {
          title: "Adjust Portions",
        },
        moveMeal: {
          title: "Move Meal",
        },
      },
    },
  },
};
```

**Analogicznie dla `pl.ts`**:

```typescript
// pl.ts
export const pl = {
  recipes: {
    planner: {
      wizard: {
        title: "Dodaj Posiłek",
        steps: {
          recipe: "Przepis",
          portions: "Porcje",
          placement: "Umiejscowienie",
        },
        actions: {
          next: "Dalej",
          back: "Wstecz",
          cancel: "Anuluj",
          addMeal: "Dodaj Posiłek",
          save: "Zapisz",
          specifyRecipe: "Określ Przepis",
          selectPlacement: "Wybierz Umiejscowienie",
        },
        placement: {
          autoPlaceLabel: "Umieść automatycznie",
          selectCellsHint:
            "Wybierz jedną lub więcej komórek aby umieścić posiłek",
        },
      },
      editModals: {
        editIngredients: {
          title: "Edytuj Składniki",
          usageBanner:
            "Ten przepis jest używany w {{count}} posiłkach w tym tygodniu",
        },
        adjustPortions: {
          title: "Dostosuj Porcje",
        },
        moveMeal: {
          title: "Przenieś Posiłek",
        },
      },
    },
  },
};
```

**Kryteria akceptacji**:

- [ ] Wszystkie nowe komponenty używają kluczy tłumaczeń (nie hardcoded strings)
- [ ] Klucze dodane do obu języków (EN i PL)
- [ ] UI wyświetla poprawne tłumaczenia

---

## Kolejność Wykonania

Sugerowana kolejność tasków:

1. **Task 1** (Backend - Unified Placement DTO) - fundamentalny, blokuje frontend
2. **Task 2** (Frontend - Generacja typów) - zależne od Task 1
3. **Task 3** (Frontend - Struktura wizarda jako route) - fundamentalny komponent
4. **Task 4, 5, 6** (Frontend - View components) - mogą być zrobione równolegle
5. **Task 7** (Frontend - Połączenie kroków) - zależne od Task 3-6
6. **Task 13** (Translations) - zależne od Task 7, może być wcześniej
7. **Task 8** (Frontend - Integracja z nawigacją) - zależne od Task 7
8. **Task 9** (Frontend - Edit modals) - zależne od Task 4-6
9. **Task 10** (Backend - Testy) - może być równolegle z frontend, zależne od Task 1
10. **Task 11** (Cleanup - usunięcie starych komponentów) - po wszystkich poprzednich
11. **Task 12** (E2E testy) - na końcu, po pełnej integracji

---

## Notatki Dodatkowe

### Zachowanie Backward Compatibility

- Nie chcemy backward compatibility, chcemy usuwać stary niepotrzebny kod

### Obsługa Błędów

W wizardzie, dodaj obsługę błędów API:

zgodnie z innymi miejscami w kodzie - toast jeśli fail ew obsługa błędów formularzy - jest od tego kod

### Performance

- Używaj `React.memo` dla view komponentów jeśli potrzebne
- Debounce validacji w `RecipeEditorView`
- Lazy load wizarda jeśli bundle size jest problemem

### Accessibility

- Wszystkie kroki powinny być dostępne z klawiatury
- ARIA labels dla grid cells w placement step
- Focus management przy przełączaniu kroków

---

## Podsumowanie

Ten plan dzieli implementację na 13 jasno zdefiniowanych tasków. Każdy task jest opisany z:

- Celemi plikami
- Snippetami kodu
- Kryteriami akceptacji

Struktura umożliwia równoległą pracę (np. backend + frontend view components) oraz iteracyjne delivery (można najpierw dostarczyć backend, potem wizarda, potem integrację).

Po wykonaniu każdego z tasków, uruchom:

```bash
./check.sh --detailed
```

aby zweryfikować, że wszystko działa poprawnie.
