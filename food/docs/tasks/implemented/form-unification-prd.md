# PRD: Ujednolicenie Interfejsu Formularzy

**Autor:** Gemini
**Data:** 2025-10-27
**Status:** Wersja robocza

## 1. Wprowadzenie i Problem

Obecnie interfejs użytkownika (UI) do tworzenia i edycji różnych danych w aplikacji (szablony przepisów, przepisy w planerze, produkty) jest niespójny. Różne widoki wykorzystują odmienne wzorce do prezentacji tytułu strony oraz umiejscowienia kluczowych przycisków akcji (np. Zapisz, Anuluj, Usuń).

**Główne niespójności:**

1.  **Szablony Przepisów (`TemplateEditorPage`):** Tytuł jest częścią formularza, a akcje znajdują się w przylepionym dolnym pasku.
2.  **Przepisy w Planerze (`PlannerRecipeEditPage`):** Używa globalnego nagłówka `PageHeader`, ale jednocześnie renderuje zduplikowany tytuł wewnątrz formularza.
3.  **Kreator Posiłków (`MealCreatorWizardPage`):** Ma własny nagłówek i dolny pasek akcji, a formularz przepisu wewnątrz niego ponownie wyświetla swój własny tytuł.
4.  **Produkty (`NewProductPage`, `ProductDetailsPage`):** Formularz produktu ma własne, wbudowane przyciski akcji na dole, niezależnie od nagłówka strony.

Taki stan prowadzi do dezorientacji użytkownika, pogarsza ogólne doświadczenie i utrudnia utrzymanie oraz rozwój kodu.

## 2. Proponowane Rozwiązanie: Standard `PageHeader`

W celu rozwiązania powyższych problemów, wprowadzamy jeden, spójny standard dla wszystkich widoków zawierających formularze. Standard ten opiera się na komponencie `PageHeader`, który stanie się jedynym i centralnym miejscem dla tytułu strony oraz wszystkich głównych przycisków akcji.

## 3. Szczegółowe Wytyczne Projektowe

### 3.1. Komponent `PageHeader`

Komponent `PageHeader` zostanie rozszerzony o nową funkcjonalność:

- **Opcjonalna akcja powrotu/anulowania:**
  - Dodana zostanie nowa, opcjonalna właściwość: `onBackClick?: () => void;`.
  - Jeśli `onBackClick` zostanie przekazane, po lewej stronie tytułu pojawi się przycisk z ikoną strzałki w lewo, którego kliknięcie wywoła przekazaną funkcję.

- **Przyciski akcji po prawej stronie:**
  - **Podejście sterowane danymi:** Aby zapewnić spójność i automatyczną responsywność, prop `action: React.Node` zostanie zastąpiony przez `actions: PageHeaderAction[]`. Każdy obiekt w tablicy będzie opisywał jedną akcję. Komponent nadrzędny jest odpowiedzialny za tłumaczenie etykiet (`label`) przed ich przekazaniem.

  ```typescript
  interface PageHeaderAction {
    label: string; // Przetłumaczony tekst
    onClick: () => void;
    variant: "default" | "secondary" | "destructive";
    disabled?: boolean;
  }
  ```

  **Przykład użycia:**

  ```jsx
  // Wewnątrz komponentu-strony (np. TemplateEditorPage)
  const { t } = useTranslation();

  // ...

  <PageHeader
    title={t("recipes.templates.edit.title")}
    onBackClick={handleCancel}
    actions={[
      {
        label: t("common.save"),
        onClick: handleSave,
        variant: "default",
        disabled: isSubmitting,
      },
      {
        label: t("common.delete"),
        onClick: openDeleteDialog,
        variant: "destructive",
      },
    ]}
  />;
  ```

- **Logika renderowania:** Komponent `PageHeader` będzie wewnętrznie zarządzał renderowaniem przycisków. Na podstawie dostępnego miejsca (media query) oraz wariantu akcji, zdecyduje, które przyciski wyświetlić bezpośrednio, a które schować do jednego, wspólnego menu "overflow".
- **Zasada jednego przycisku głównego:** W danym widoku może znajdować się tylko jeden przycisk akcji głównej (`variant: 'default'`). Będzie on zawsze widoczny na mobile (jeśli jest miejsce). Wszystkie pozostałe akcje (`variant: 'secondary'`) muszą być drugorzędne i na mobile zostaną automatycznie schowane do menu.
- Akcje rzadkie lub destrukcyjne (`variant: 'destructive'`) **muszą** być zawsze umieszczone w menu "overflow", niezależnie od rozmiaru ekranu.
- **Ikona Overflow Menu:** Dla spójności, menu to będzie zawsze reprezentowane przez ikonę trzech kropek w pionie (`MoreVerticalIcon`).

- **Responsywność:**
  - Logika responsywności jest wbudowana w `PageHeader` dzięki podejściu sterowanemu danymi. Deweloper nie musi implementować jej osobno dla każdego widoku.
- **Usunięcie wewnętrznych tytułów i akcji:**
  - Z komponentów formularzy zostaną usunięte sekcje z przyciskami, a odpowiedzialność za akcje przejmie `PageHeader`.
- **Wprowadzenie `cardTitle` (warunkowo):**
  - Komponent `RecipeForm` otrzyma nową, opcjonalną właściwość `cardTitle: string`. Pozwoli to na ustawienie nagłówka karty w specyficznych kontekstach, jak np. kreator posiłków.
  - Komponent `ProductForm` nie wymaga tej właściwości. Może posiadać własny, stały nagłówek (np. "Dane produktu"), ponieważ nie jest używany w złożonych widokach.

### 3.2. Komponenty Formularzy (`RecipeForm`, `ProductForm`)

- **Usunięcie wewnętrznych tytułów i akcji:**
  - Z komponentów formularzy zostaną usunięte wbudowane tytuły (`CardTitle`) oraz sekcje z przyciskami.
- **Wprowadzenie `cardTitle`:**
  - Formularze otrzymają nową, opcjonalną właściwość `cardTitle: string`.
  - Pozwoli to na ustawienie spójnego wizualnie, ale podrzędnego hierarchią nagłówka dla pierwszej karty formularza (np. "Szczegóły przepisu", "Dane produktu"). Tytuł ten powinien mieć mniejszą wagę typograficzną niż główny tytuł w `PageHeader`.

### 3.3. Zastosowanie w Kreatorze Posiłków

- Główny `PageHeader` kreatora zachowa tytuł "Dodaj Posiłek".
- Przyciski nawigacyjne (`Dalej`, `Wstecz`) oraz przycisk finalizujący (`Dodaj Posiłek`) zostaną przekazane jako tablica `actions`. `PageHeader` sam zadba o ich responsywne zachowanie.
- **Kompatybilność z logiką dynamiczną:** Obecna logika kreatora, która dynamicznie zmienia etykietę i funkcję głównego przycisku, jest w pełni kompatybilna z tym podejściem. Logika ta będzie teraz przygotowywać obiekt akcji `primary`, który następnie zostanie włączony do tablicy `actions`.

  **Przykład implementacji w kreatorze (pseudo-kod):**

  ```jsx
  // Wewnątrz MealCreatorWizardPage

  // Istniejąca logika do dynamicznego konfigurowania przycisku głównego
  const primaryButtonConfig = useMemo(
    () => {
      // ...zwraca { label, actionType, disabled }
    },
    [
      /* ... */
    ]
  );

  const handlePrimaryClick = useCallback(() => {
    // ...istniejąca logika obsługi kliknięcia
  }, [primaryButtonConfig]);

  // Nowa logika składania tablicy `actions` dla PageHeader
  const pageActions = useMemo(() => {
    const actions = [];

    if (currentStep !== "recipe") {
      actions.push({
        label: t("common.back"),
        onClick: handleBack,
        variant: "secondary",
      });
    }
    if (currentStep !== "placement") {
      actions.push({
        label: t("common.next"),
        onClick: handleNext,
        variant: "secondary",
      });
    }

    // Użycie istniejącej, dynamicznej logiki do zdefiniowania akcji głównej
    actions.push({
      label: primaryButtonConfig.label,
      onClick: handlePrimaryClick,
      variant: "primary",
      disabled: primaryButtonConfig.disabled,
    });

    return actions;
  }, [currentStep, primaryButtonConfig /* ... */]);

  // Renderowanie
  return (
    <PageHeader
      title={t("recipes.planner.wizard.title")}
      onBackClick={handleCancel}
      actions={pageActions}
    />
  );
  ```

- Globalny przycisk powrotu (`onBackClick`) będzie odpowiadał za anulowanie całego procesu tworzenia posiłku.
- Formularz przepisu wewnątrz kreatora użyje właściwości `cardTitle` do wyświetlenia kontekstowego nagłówka, np. "Utwórz nowy przepis".

2.  **Szablony Przepisów:**
    - `frontend/src/features/recipes/templates/detail/TemplateEditorPage.tsx` (widok tworzenia i edycji)

3.  **Przepisy w Planerze:**
    - `frontend/src/features/planner/recipe/pages/PlannerRecipeEditPage.tsx` (edycja przepisu z poziomu planera)

4.  **Kreator Dodawania Posiłków:**
    - `frontend/src/features/planner/meal/MealCreatorWizardPage.tsx`

5.  **Produkty:**
    - `frontend/src/features/products/create/NewProductPage.tsx` (tworzenie nowego produktu)
    - `frontend/src/features/products/details/ProductDetailsPage.tsx` (tryb edycji produktu)

## 5. Oczekiwany Rezultat

Po wdrożeniu zmian, wszystkie formularze w aplikacji będą wyglądać i działać w sposób spójny i przewidywalny. Użytkownik, niezależnie od miejsca w systemie, będzie wiedział, gdzie znajduje się tytuł, gdzie może anulować operację, a gdzie ją zapisać. Uprości to interakcję z systemem i stworzy solidne podstawy dla przyszłego rozwoju interfejsu.
