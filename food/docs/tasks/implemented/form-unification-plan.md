# Plan Implementacji: Ujednolicenie Interfejsu Formularzy

## Przegląd

Ten dokument zawiera szczegółowy plan implementacji dla PRD "Ujednolicenie Interfejsu Formularzy". Plan dzieli pracę na logiczne zadania, które mogą być wykonane przez junior developera. Każde zadanie zawiera cel, listę plików do modyfikacji, szczegółowe kroki, snippety kodu oraz kryteria akceptacji.

Celem jest ustandaryzowanie wszystkich widoków z formularzami (tworzenie/edycja przepisów, produktów) poprzez użycie jednego, spójnego komponentu `PageHeader` do zarządzania tytułem strony i przyciskami akcji.

---

## Architektura Docelowa

Wszystkie formularze będą renderowane bez własnych nagłówków i przycisków akcji. Zamiast tego, strona-rodzic będzie używać komponentu `PageHeader`, przekazując do niego tytuł, akcję powrotu oraz listę akcji (np. Zapisz, Usuń) w ustandaryzowanym formacie. `PageHeader` będzie odpowiedzialny za responsywne renderowanie tych elementów.

---

## Zadania

### Task 1: Rozszerzenie komponentu `PageHeader`

**Cel**: Zaktualizować `PageHeader`, aby obsługiwał nowe, sterowane danymi `actions` oraz opcjonalny przycisk powrotu.

**Pliki do modyfikacji**:

1.  `frontend/src/shared/components/layout/PageHeader.tsx`
2.  `frontend/src/shared/components/layout/PageHeaderActions.tsx` (nowy plik)
3.  `frontend/src/shared/hooks/usePageHeaderActions.ts` (nowy plik)

**Kroki**:

#### 1.1. Zdefiniuj typ `PageHeaderAction`

Utwórz nowy plik (lub w istniejącym pliku typów), aby zdefiniować interfejs dla akcji.

```typescript
// np. w frontend/src/shared/components/layout/PageHeader.tsx
export interface PageHeaderAction {
  label: string;
  onClick: () => void;
  variant: "default" | "secondary" | "destructive";
  disabled?: boolean;
  icon?: React.ReactNode; // Opcjonalna ikona
}
```

#### 1.2. Zaktualizuj propsy `PageHeader`

W `PageHeader.tsx` zmień `action?: React.ReactNode` na `actions?: PageHeaderAction[]` i dodaj `onBackClick`.

```typescript
// frontend/src/shared/components/layout/PageHeader.tsx
import { ArrowLeftIcon } from '@radix-ui/react-icons';
import { Button } from '../ui/button';
import { PageHeaderActions } from './PageHeaderActions';

export interface PageHeaderProps {
  // ... istniejące propsy (title, description, etc.)
  onBackClick?: () => void;
  actions?: PageHeaderAction[];
  // usuń action?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  badge,
  className,
  onBackClick,
  actions,
}) => {
  return (
    <header className={cn('flex flex-col gap-2 py-2 sm:flex-row sm:items-start sm:justify-between', className)}>
      <div className="flex items-center gap-4">
        {onBackClick && (
          <Button variant="ghost" size="icon" onClick={onBackClick} aria-label="Back">
            <ArrowLeftIcon className="h-5 w-5" />
          </Button>
        )}
        <div className="flex flex-col gap-1">
          {/* ... reszta logiki dla title, badge, description ... */}
        </div>
      </div>
      {actions && actions.length > 0 ? (
        <div className="shrink-0 sm:self-center">
           <PageHeaderActions actions={actions} />
        </div>
      ) : null}
    </header>
  );
};
```

#### 1.3. Stwórz hook `usePageHeaderActions` do logiki responsywnej

Hook ten będzie decydował, które akcje pokazać, a które schować do menu.

```typescript
// frontend/src/shared/hooks/usePageHeaderActions.ts
import { useMediaQuery } from "./useMediaQuery"; // Załóżmy, że mamy taki hook
import type { PageHeaderAction } from "../components/layout/PageHeader";

export const usePageHeaderActions = (actions: PageHeaderAction[]) => {
  const isMobile = useMediaQuery("(max-width: 640px)");

  const primaryAction = actions.find((a) => a.variant === "default");
  const otherActions = actions.filter((a) => a.variant !== "default");

  // Na mobile, tylko akcja 'default' jest widoczna, reszta w menu
  // Akcje 'destructive' są zawsze w menu
  const visibleActions = isMobile
    ? []
    : otherActions.filter((a) => a.variant !== "destructive");
  const menuActions = isMobile
    ? otherActions
    : otherActions.filter((a) => a.variant === "destructive");

  return { primaryAction, visibleActions, menuActions };
};
```

#### 1.4. Stwórz komponent `PageHeaderActions` do renderowania akcji

Komponent ten użyje hooka i wyświetli przyciski oraz menu.

```typescript
// frontend/src/shared/components/layout/PageHeaderActions.tsx
import { Button } from '../ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { MoreVerticalIcon } from 'lucide-react';
import { usePageHeaderActions } from '../../hooks/usePageHeaderActions';
import type { PageHeaderAction } from './PageHeader';

export const PageHeaderActions: React.FC<{ actions: PageHeaderAction[] }> = ({ actions }) => {
  const { primaryAction, visibleActions, menuActions } = usePageHeaderActions(actions);

  return (
    <div className="flex items-center gap-2">
      {visibleActions.map((action) => (
        <Button key={action.label} variant={action.variant} onClick={action.onClick} disabled={action.disabled}>
          {action.icon} {action.label}
        </Button>
      ))}
      {primaryAction && (
        <Button variant="default" onClick={primaryAction.onClick} disabled={primaryAction.disabled}>
          {primaryAction.icon} {primaryAction.label}
        </Button>
      )}
      {menuActions.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreVerticalIcon className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {menuActions.map((action) => (
              <DropdownMenuItem key={action.label} onClick={action.onClick} disabled={action.disabled} className={action.variant === 'destructive' ? 'text-destructive' : ''}>
                {action.icon} {action.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
};
```

**Kryteria akceptacji**:

- [ ] `PageHeader` przyjmuje `onBackClick` i `actions`.
- [ ] Przycisk powrotu jest renderowany, gdy `onBackClick` jest przekazane.
- [ ] Przyciski akcji są renderowane poprawnie, z logiką overflow na mobile.
- [ ] Akcje typu `destructive` zawsze znajdują się w menu.

---

### Task 2: Refaktoryzacja komponentów `RecipeForm` i `ProductForm`

**Cel**: Usunąć z komponentów formularzy wewnętrzne tytuły i przyciski akcji, przygotowując je do sterowania przez `PageHeader`.

**Pliki do modyfikacji**:

1.  `frontend/src/features/recipes/shared/components/RecipeForm.tsx`
2.  `frontend/src/features/products/form/components/ProductForm.tsx`

**Kroki**:

#### 2.1. Zmodyfikuj `RecipeForm.tsx`

- Usuń element `CardTitle` z góry formularza.
- Dodaj opcjonalny prop `cardTitle?: string`, który pozwoli na renderowanie `CardTitle` w specjalnych przypadkach (np. wewnątrz kreatora posiłków).
- Usuń `CardFooter` lub inną sekcję zawierającą przyciski "Zapisz", "Anuluj" itp.

```typescript
// frontend/src/features/recipes/shared/components/RecipeForm.tsx

// ...
import { Card, CardContent, CardHeader, CardTitle } from '../../../../shared/components/ui/card';

export interface RecipeFormProps {
  // ... istniejące propsy
  cardTitle?: string;
}

export const RecipeForm: React.FC<RecipeFormProps> = ({ /*...,*/ cardTitle }) => {
  return (
    <Card>
      {cardTitle && (
        <CardHeader>
          <CardTitle>{cardTitle}</CardTitle>
        </CardHeader>
      )}
      <CardContent>
        {/* ... zawartość formularza ... */}
      </CardContent>
      {/* Usuń CardFooter z przyciskami */}
    </Card>
  );
};
```

#### 2.2. Zmodyfikuj `ProductForm.tsx`

- Analogicznie do `RecipeForm`, usuń wewnętrzne przyciski akcji.
- Ten formularz prawdopodobnie nie potrzebuje `cardTitle`, ale oceń to na podstawie jego użycia. Jeśli jest używany tylko na dedykowanych stronach, `PageHeader` w zupełności wystarczy.

**Kryteria akceptacji**:

- [ ] `RecipeForm` nie renderuje już własnych przycisków akcji i tytułu (chyba że przez `cardTitle`).
- [ ] `ProductForm` nie renderuje już własnych przycisków akcji.
- [ ] Aplikacja kompiluje się bez błędów (strony używające tych formularzy będą wymagały poprawek w kolejnych krokach).

---

### Task 3: Migracja `TemplateEditorPage`

**Cel**: Zrefaktoryzować stronę edycji szablonu przepisu, aby używała nowego `PageHeader`.

**Pliki do modyfikacji**:

1.  `frontend/src/features/recipes/templates/detail/TemplateEditorPage.tsx`

**Kroki**:

- Usuń istniejący, przylepiony dolny pasek z przyciskami.
- Zaimportuj i użyj `PageHeader` na górze strony.
- Zdefiniuj tablicę `actions` dla `PageHeader` (Zapisz, Usuń).
- Podłącz istniejące funkcje `handleSave`, `handleDelete` do akcji.
- Podłącz nawigację powrotną do `onBackClick`.

```jsx
// frontend/src/features/recipes/templates/detail/TemplateEditorPage.tsx
import { PageHeader } from "../../../../shared/components/layout/PageHeader";
import { useTranslation } from "react-i18next";
import { useNavigate } from "@tanstack/react-router";

// ... wewnątrz komponentu
const { t } = useTranslation();
const navigate = useNavigate();

const handleCancel = () => navigate({ to: "/recipes/templates" });

const pageActions = [
  {
    label: t("common.save"),
    onClick: handleSave, // Twoja istniejąca funkcja
    variant: "default",
    disabled: isSubmitting,
  },
  {
    label: t("common.delete"),
    onClick: openDeleteDialog, // Twoja istniejąca funkcja
    variant: "destructive",
  },
];

return (
  <Page>
    <PageHeader
      title={
        isNew
          ? t("recipes.templates.new.title")
          : t("recipes.templates.edit.title")
      }
      onBackClick={handleCancel}
      actions={pageActions}
    />
    {/* ... reszta komponentu z <RecipeForm /> ... */}
  </Page>
);
```

**Kryteria akceptacji**:

- [ ] `TemplateEditorPage` używa `PageHeader` dla tytułu i akcji.
- [ ] Stary dolny pasek został usunięty.
- [ ] Zapisywanie, usuwanie i powrót działają poprawnie.

---

### Task 4: Migracja `PlannerRecipeEditPage`

**Cel**: Zrefaktoryzować stronę edycji przepisu w planerze.

**Pliki do modyfikacji**:

1.  `frontend/src/features/planner/recipe/pages/PlannerRecipeEditPage.tsx`

**Kroki**:

- Ta strona prawdopodobnie już używa `PageHeader`. Zaktualizuj ją, aby przekazywała `actions` zamiast `action`.
- Usuń zduplikowany tytuł renderowany wewnątrz `RecipeForm`.
- Upewnij się, że logika zapisu i anulowania jest podłączona do akcji w `PageHeader`.

---

### Task 5: Migracja stron produktów (`NewProductPage` i `ProductDetailsPage`)

**Cel**: Zrefaktoryzować strony tworzenia i edycji produktu.

**Pliki do modyfikacji**:

1.  `frontend/src/features/products/create/NewProductPage.tsx`
2.  `frontend/src/features/products/details/ProductDetailsPage.tsx`

**Kroki**:

- W obu plikach, dodaj `PageHeader`.
- Przenieś logikę przycisków (Zapisz, Anuluj) do tablicy `actions` dla `PageHeader`.
- Usuń przyciski bezpośrednio z renderowania obok `ProductForm`.

---

### Task 6: Migracja `MealCreatorWizardPage`

**Cel**: Zastosować nowy standard w kreatorze posiłków, obsługując dynamiczne akcje.

**Pliki do modyfikacji**:

1.  `frontend/src/features/planner/meal/MealCreatorWizardPage.tsx`

**Kroki**:

- Zastąp istniejący `WizardFooter` lub podobny komponent nowym `PageHeader`.
- Zaimplementuj logikę dynamicznego tworzenia tablicy `actions`, jak opisano w PRD. Etykieta głównego przycisku i jego stan `disabled` powinny zmieniać się w zależności od kroku wizarda.
- Użyj propa `cardTitle` w `RecipeForm`, aby nadać mu kontekstowy nagłówek wewnątrz kreatora (np. "Szczegóły nowego przepisu").

```jsx
// frontend/src/features/planner/meal/MealCreatorWizardPage.tsx
// (pseudo-kod bazujący na PRD)

const pageActions = useMemo(() => {
  const actions = [];

  if (currentStep > 0) {
    // Przykład
    actions.push({
      label: t("common.back"),
      onClick: handleBack,
      variant: "secondary",
    });
  }

  // Dynamiczna akcja główna
  actions.push({
    label: primaryButtonConfig.label,
    onClick: handlePrimaryClick,
    variant: "primary",
    disabled: primaryButtonConfig.disabled,
  });

  return actions;
}, [currentStep, primaryButtonConfig]);

return (
  <Page>
    <PageHeader
      title={t("recipes.planner.wizard.title")}
      onBackClick={handleCancel}
      actions={pageActions}
    />
    {/* ... content wizarda, w tym RecipeForm z propem cardTitle ... */}
  </Page>
);
```

**Kryteria akceptacji**:

- [ ] Kreator posiłków używa `PageHeader` do nawigacji (`Wstecz`, `Dalej`) i akcji głównej.
- [ ] Przyciski zmieniają się dynamicznie w zależności od kroku.
- [ ] `RecipeForm` wewnątrz kreatora ma własny, podrzędny tytuł.

---

### Task 7: Weryfikacja tłumaczeń

**Cel**: Upewnić się, że wszystkie etykiety używane w `PageHeader` pochodzą z plików i18n.

**Pliki do modyfikacji**:

1.  `frontend/src/core/i18n/locales/en.ts`
2.  `frontend/src/core/i18n/locales/pl.ts`

**Kroki**:

- Przejrzyj zaimplementowane zmiany i zidentyfikuj wszystkie używane etykiety (np. "Zapisz", "Anuluj", "Usuń", "Dalej", "Wstecz").
- Sprawdź, czy istnieją dla nich odpowiednie klucze w plikach `en.ts` i `pl.ts` (np. w sekcji `common`).
- Jeśli brakuje jakiegoś klucza, dodaj go w obu językach.

**Kryteria akceptacji**:

- [ ] Aplikacja nie zawiera żadnych "hardkodowanych" etykiet przycisków.

---

### Task 8: weryfikacja wszystkich użyć PageHeader - czy są zgodne z nowym api i naprawa jeśli nie

Po wykonaniu każdego z tasków, uruchom:

```bash
./check.sh --detailed --no-docker
```

aby zweryfikować, że wszystko działa poprawnie.
