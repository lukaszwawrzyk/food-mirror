# Analiza formularzy przepisów w celu wydzielenia wspólnego komponentu

Data: 27.10.2025

## 1. Cel

Celem tego dokumentu jest zidentyfikowanie i przeanalizowanie wszystkich miejsc w aplikacji, w których użytkownik może tworzyć lub edytować przepisy (oraz szablony przepisów). Analiza ta posłuży jako podstawa do wydzielenia jednego, reużywalnego i uniwersalnego komponentu formularza przepisu, który będzie spójny wizualnie i funkcjonalnie w całej aplikacji.

## 2. Zidentyfikowane implementacje formularzy

W kodzie zidentyfikowano dwie główne, odrębne implementacje formularzy związanych z przepisami:

1.  `RecipeForm` - Używany w kontekście planera posiłków.
2.  `TemplateForm` - Używany do zarządzania szablonami przepisów.

Poniżej znajduje się szczegółowa analiza każdej z nich.

### 2.1. `RecipeForm`

-   **Lokalizacja**: `frontend/src/features/planner/recipe/components/RecipeForm.tsx`
-   **Zarządzanie stanem**: Komponent kontrolowany, używający wewnętrznie `React.useState`. Zmiany w danych formularza są komunikowane do komponentu nadrzędnego poprzez callback `onChange`.
-   **Kluczowe cechy**:
    -   Obsługuje tryby `'create'` i `'edit'`.
    -   Posiada opcjonalną możliwość wyświetlenia selektora "dozwolonych slotów" (`showAllowedSlotsSelector`).
    -   Może wyświetlać baner z informacją o użyciu przepisu w planerze (`UsageContextBanner`).
    -   Jest to prostsza implementacja, skupiona na podstawowych danych przepisu: nazwa, notatki, składniki.

### 2.2. `TemplateForm`

-   **Lokalizacja**: `frontend/src/features/recipes/templates/detail/components/TemplateForm.tsx`
-   **Zarządzanie stanem**: Zbudowany w oparciu o bibliotekę `react-hook-form`, co daje mu solidne podstawy do walidacji i zarządzania stanem.
-   **Kluczowe cechy**:
    -   Stworzony do zarządzania "szablonami przepisów".
    -   Zawiera pola, które nie zawsze są obecne w `RecipeForm`: selektor dozwolonych slotów jest jego integralną częścią.
    -   Wyświetla podsumowanie wartości odżywczych (`NutrientsSummary`).
    -   Obsługuje operacje zapisu, anulowania oraz usuwania szablonu.
    -   Ma bardziej rozbudowaną strukturę wizualną.

## 3. Konteksty użycia

Poniżej opisano, w jakich scenariuszach poszczególne formularze są wykorzystywane.

### 3.1. Konteksty użycia `RecipeForm` (poprzez `RecipeEditorView`)

Komponent `RecipeForm` jest używany wewnątrz `RecipeEditorView`, który jest osadzony w następujących miejscach:

1.  **Kreator posiłków w planerze (`MealCreatorWizardPage.tsx`)**
    -   **Cel**: Dodawanie nowego posiłku do planera.
    -   **Opis**: Pierwszy krok kreatora to zdefiniowanie przepisu. `RecipeEditorView` jest tu używany w dwóch wariantach:
        -   **Tryb `adHoc`**: Tworzenie zupełnie nowego, jednorazowego przepisu. W tym trybie wyświetlany jest selektor dozwolonych slotów, aby umożliwić automatyczne umieszczanie posiłku.
        -   **Tryb `fromTemplate`**: Tworzenie posiłku na podstawie istniejącego szablonu. Formularz jest wstępnie wypełniony danymi z szablonu, ale użytkownik może je nadpisać.
    -   **Cechy charakterystyczne**: Jest to część wieloetapowego procesu (przepis -> porcje -> umiejscowienie).

2.  **Strona edycji przepisu w planerze (`PlannerRecipeEditPage.tsx`)**
    -   **Cel**: Modyfikacja istniejącego, jednorazowego przepisu (`ad-hoc`) w planerze lub przepisu utworzonego z szablonu.
    -   **Opis**: Użytkownik może edytować nazwę, notatki i składniki przepisu, który został już dodany do planu.
    -   **Cechy charakterystyczne**:
        -   `showAllowedSlotsSelector` jest jawnie ustawione na `false`, ponieważ edytujemy przepis, który już ma swoje miejsce w planerze.
        -   Wyświetlany jest baner informujący, w ilu posiłkach dany przepis jest używany.

### 3.2. Konteksty użycia `TemplateForm`

1.  **Strona tworzenia/edycji szablonu przepisu (`TemplateEditorPage.tsx`)**
    -   **Cel**: Zarządzanie reużywalnymi szablonami przepisów.
    -   **Opis**: Strona ta renderuje `TemplateForm` w trybie `'create'` lub `'edit'`. Umożliwia pełną edycję wszystkich atrybutów szablonu.
    -   **Cechy charakterystyczne**: Jest to jedyne miejsce użycia `TemplateForm`. Formularz jest tu w pełni funkcjonalny, ze wszystkimi swoimi elementami: nazwą, notatkami, składnikami, dozwolonymi slotami i podsumowaniem wartości odżywczych.

## 4. Porównanie i analiza

| Cecha                     | `RecipeForm` (`/planner`)                             | `TemplateForm` (`/recipes/templates`)                 | Wspólny komponent - wymagania                                                                                                |
| ------------------------- | ----------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **Zarządzanie stanem**    | Własne (`useState`)                                   | `react-hook-form`                                     | Ujednolicenie do `react-hook-form` dla spójności i lepszej walidacji.                                                          |
| **Podstawowe pola**       | Nazwa, notatki, składniki                             | Nazwa, notatki, składniki                             | Wspólna, konfigurowalna sekcja.                                                                                              |
| **Dozwolone sloty**       | Opcjonalne (`showAllowedSlotsSelector`)               | Zawsze obecne                                         | Możliwość włączania/wyłączania tej sekcji za pomocą propsów.                                                                 |
| **Wartości odżywcze**     | Brak (przeoczenie)                                    | Zawsze obecne (`NutrientsSummary`)                    | Zawsze widoczne; brak tej sekcji w `RecipeForm` był błędem.                                                                  |
| **Baner użycia**          | Tak (w edycji przepisu z planera)                     | Nie                                                   | Możliwość wstrzyknięcia dodatkowej treści (np. banera) z zewnątrz.                                                            |
| **Akcje formularza**      | Zewnętrzne (w rodzicu)                                | Zintegrowane                                          | Ujednolicenie do jednego wzorca: akcje (przyciski) powinny być zawsze definiowane w komponencie nadrzędnym.                  |
| **Picker produktów**      | Uproszczony                                           | Bardziej rozbudowany, zintegrowany z `react-hook-form` | Ujednolicenie do jednej, reużywalnej implementacji pickera.                                                                  |

## 5. Propozycja ujednoliconego komponentu

Na podstawie powyższej analizy, proponuje się stworzenie jednego komponentu `RecipeForm` o następujących cechach:

1.  **Technologia**: Oparty o `react-hook-form` w celu standaryzacji zarządzania stanem i walidacji.
2.  **Architektura**: Komponent powinien być w pełni kontrolowany, przyjmując `form` z `react-hook-form` jako prop. **Nie powinien renderować własnych przycisków akcji (Zapisz, Anuluj itp.)**. Odpowiedzialność za renderowanie akcji i obsługę zdarzenia `submit` spoczywa na komponencie nadrzędnym. Umożliwi to maksymalną elastyczność i osadzanie formularza w różnych kontekstach (strony, modale, kreatory).
3.  **Konfigurowalność (przez propsy)**:
    -   `showAllowedSlots: boolean` - do kontrolowania widoczności selektora dozwolonych slotów.
    -   `renderHeader?: React.ReactNode` - do wstrzykiwania dodatkowych elementów, takich jak baner użycia.
4.  **Struktura**: Powinien być podzielony na mniejsze, wewnętrzne sub-komponenty, np. `IngredientsList`, `BasicInfoSection`, `NutrientsSummary`, które mogą być reużywane.
5.  **Dane**: Powinien operować na jednym, wspólnym typie danych dla formularza (`RecipeFormValues`), który będzie zawierał wszystkie możliwe pola.

Stworzenie takiego komponentu uprości kod, zapewni spójność UI/UX i ułatwi dalszy rozwój funkcjonalności związanych z przepisami.
