## 1\. Overview

Ten dokument opisuje zrewidowany plan implementacji dla zunifikowanego przepływu tworzenia i edycji przepisów bezpośrednio w planerze. Adresuje on potrzebę jasnego punktu wejścia dla posiłków ad-hoc oraz sposobu na edycję przepisu każdego istniejącego posiłku, zgodnie z ustaleniami z przeglądu pierwotnego planu dla kroku 7 UI Rework.

Plan ten zastępuje koncepcję używania modala `UnifiedMealEditor` na rzecz potężniejszego, opartego na stronie, podejścia. Wykorzystuje on zrefaktoryzowaną wersję istniejącego edytora szablonów przepisów, aby zapewnić spójne doświadczenie.

**Kluczowe Cechy:**

- **Punkt Wejścia Ad-hoc w Planerze**: Statyczny kafelek "Stwórz Posiłek Ad-hoc" zostanie dodany do biblioteki przepisów w planerze, czyniąc go łatwym do znalezienia i użycia.
- **Zunifikowana Strona Edytora Przepisów**: Nowa, dedykowana strona pod adresem `/planner/recipe/...` służąca zarówno do tworzenia nowych przepisów ad-hoc, jak i edytowania istniejących zmaterializowanych przepisów.
- **Edycja w Kontekście**: Użytkownicy mogą otworzyć posiłek z siatki planera i edytować jego przepis bazowy. Edytor pokaże kontekst użycia (np. "Używany w 3 posiłkach w tym tygodniu").
- **Opcjonalny Krok Porcji**: Koncepcja modyfikatora "Shift key" do przypisywania porcji per-użytkownik zostanie zintegrowana z nową stroną edytora jako drugi krok, **który zbiera dane dla pojedynczego, transakcyjnego wywołania API**.

## 2\. View Routing

- **Nowa Trasa (Tworzenie)**: `/planner/recipe/new`
  - Do tworzenia nowych przepisów ad-hoc.
  - Będzie akceptować parametry query string, aby przenieść kontekst z planera, np. `?date=...&slotId=...&userIds=...`.
- **Nowa Trasa (Edycja)**: `/planner/recipe/:recipeId`
  - Do edytowania istniejącego zmaterializowanego przepisu.

## 3\. Component Structure

```
/planner
├── RecipeTemplateLibraryPanel (Rozszerzony o statyczny kafelek "Ad-hoc")
└── PlannerGrid
    └── ...
        └── GroupedMealCard
            └── MealCardActionsMenu (Rozszerzony o akcję "Edytuj Przepis")

/planner/recipe/new
└── PlannerRecipeEditorPage (mode='create')

/planner/recipe/:recipeId
└── PlannerRecipeEditorPage (mode='edit')
```

## 4\. Component Details

### RecipeTemplateLibraryPanel (Rozszerzony)

- Statyczny, wizualnie wyróżniający się kafelek "Stwórz Posiłek Ad-hoc" zostanie dodany na górze listy.
- Kafelek ten będzie przeciągalny i będzie miał te same ikony akcji (mini-selektor, auto-umieszczanie) co zwykłe szablony.
- Interakcja z kafelkiem (np. upuszczenie go na siatkę) przeniesie użytkownika na stronę `/planner/recipe/new`, przekazując docelowe koordynaty komórki i inny kontekst w URL.

### MealCardActionsMenu (Rozszerzony)

- Nowa pozycja "Edytuj Przepis" zostanie dodana do menu rozwijanego.
- Kliknięcie jej przeniesie użytkownika na stronę `/planner/recipe/:recipeId`, gdzie `:recipeId` to ID przepisu bazowego danego posiłku.

### PlannerRecipeEditorPage (Nowy)

- Nowy komponent strony, zrefaktoryzowany z istniejącego `TemplateEditorPage`.
- **Tryby**:
  - `create`: Dla nowych przepisów ad-hoc. Formularz będzie pusty.
  - `edit`: Dla istniejących przepisów. Pobierze dane przepisu używając parametru `:recipeId`.
- **Cechy**:
  - Będzie używał generycznego komponentu `RecipeForm`, zaadaptowanego z `TemplateForm`.
  - W trybie `edit` będzie wyświetlał informacje o użyciu (np. "Ten przepis jest używany w 5 posiłkach w tym tygodniu dla 3 osób"). Wymaga to nowego endpointu API.
  - **Krok Porcji (Opcjonalny)**: Jeśli proces tworzenia/edycji został zainicjowany z modyfikatorem (jak klawisz Shift), po zapisaniu samego przepisu widok przejdzie do drugiego kroku, aby skonfigurować porcje dla uczestników.
- **Przepływ Pracy (Workflow)**:
  1.  Użytkownik definiuje/edytuje przepis (nazwa, składniki, itd.). Dane są trzymane **w stanie UI (React)**.
  2.  Użytkownik klika "Zapisz i Zamknij" (dla prostych przypadków) lub "Dalej: Przypisz Porcje".
  3.  W przypadku przypisywania porcji, widok aktualizuje się, pokazując listę użytkowników z polami na porcje. Dane te są również dodawane **do stanu UI**.
  4.  Użytkownik klika "Zapisz".
  5.  Odpowiedni endpoint backendu (zmodyfikowany `POST /api/eating-plan/ad-hoc` lub `.../from-template`) jest wywoływany **jeden raz**, z ładunkiem zawierającym _zarówno_ dane przepisu (jeśli ad-hoc), _jak i_ listę uczestników z ich niestandardowymi porcjami.
  6.  Użytkownik jest nawigowany z powrotem na stronę `/planner`.

## 5\. API Contract

Ten plan wymaga nowych endpointów do pobierania/edycji przepisu oraz **modyfikacji** istniejących endpointów do dodawania posiłków.

### Nowe Endpointy (Edycja Przepisów)

- **`GET /api/recipes/:recipeId`**: Pobiera szczegóły konkretnego zmaterializowanego `Recipe`.
- **`PUT /api/recipes/:recipeId`**: Aktualizuje szczegóły zmaterializowanego `Recipe`.
- **`GET /api/recipes/:recipeId/usage`**: Pobiera dane o tym, gdzie przepis jest używany w planerze.

### Zmodyfikowane Modele Requestów (Tworzenie Posiłków)

Zamiast dodawać nowy endpoint `.../ad-hoc-with-portions`, **modyfikujemy istniejące requesty** dla `POST /api/eating-plan/ad-hoc` i `POST /api/eating-plan/from-template`.

Kluczowa zmiana polega na zastąpieniu `user_ids: list[UserId]` nową strukturą `participants`, która pozwala na opcjonalne nadpisanie porcji.

```typescript
// Nowa, współdzielona struktura
interface ParticipantPortion {
  user_id: string;
  portion?: string; // (lub Decimal) Jeśli null/undefined, backend użyje 'default_portion'
}

// ZMODYFIKOWANY model dla /ad-hoc
interface AddAdHocMealRequest {
  dates: string[];
  slot_id: string;
  recipe_name: string; // 'name' w Twoim kodzie Pydantic
  recipe_notes?: string; // 'notes'
  recipe_ingredients: { product_id: string; grams: string }[]; // 'ingredients'
  default_portion: string; // (lub Decimal)

  // ZASTĄPIONE 'user_ids'
  participants: ParticipantPortion[];
}

// ZMODYFIKOWANY model dla /from-template
interface AddMealFromTemplateRequest {
  dates: string[];
  slot_id: string;
  template_id: string;
  default_portion: string; // (lub Decimal)

  // ZASTĄPIONE 'user_ids'
  participants: ParticipantPortion[];
}
```

**Logika Backendu**: Serwis (np. `add_meal_with_ad_hoc_recipe`) będzie iterować po liście `participants`. Dla każdego uczestnika, jeśli `participant.portion` jest `None`, użyje `request.default_portion`. W przeciwnym razie użyje `participant.portion`.

## 6\. Implementation Steps

### Step 1: Backend Development

1.  Zaimplementować nowe endpointy w `recipes/api.py`: `GET /api/recipes/:recipeId`, `PUT /api/recipes/:recipeId` oraz `GET /api/recipes/:recipeId/usage`.
2.  Stworzyć serwisy do obsługi pobierania, aktualizacji i zliczania użycia dla encji `Recipe`.
3.  **Zmodyfikować** modele `AddAdHocMealRequest` i `AddMealFromTemplateRequest` (tak jak w sekcji 5).
4.  **Zaktualizować** logikę serwisów `add_meal_with_ad_hoc_recipe` i `add_meal_from_recipe_template`, aby poprawnie obsługiwały nową listę `participants` i logikę domyślnej/niestandardowej porcji.

### Step 2: Frontend Foundation

1.  Dodać nowe trasy `/planner/recipe/*` w konfiguracji routingu.
2.  Uruchomić `./update_openapi_client.sh`, aby pobrać nowe endpointy (`GET/PUT recipe`) i **zaktualizowane modele** dla `POST .../ad-hoc` i `POST .../from-template`.
3.  Stworzyć nowe hooki zapytań (queries) dla `GET /api/recipes/...`.
4.  **Zaktualizować** istniejące hooki mutacji (mutations) dla `addAdHocMeal` i `addMealFromTemplate`, aby używały nowych, zmodyfikowanych modeli requestów.

### Step 3: Refactor and Build Editor

1.  Zrefaktoryzować `TemplateEditorPage.tsx` i `TemplateForm.tsx` na generyczne `PlannerRecipeEditorPage.tsx` i `RecipeForm.tsx`.
2.  Nowa strona edytora będzie obsługiwać logikę dla trybów `create` vs `edit` i pobieranie wymaganych danych.
3.  Zaimplementować 2-etapowy przepływ (UI) dla opcjonalnego przypisywania porcji, który na końcu buduje **pojedynczy** payload dla mutacji.

### Step 4: Planner Integration

1.  Dodać statyczny kafelek "Stwórz Posiłek Ad-hoc" do `RecipeTemplateLibraryPanel.tsx`.
2.  Zaimplementować logikę nawigacji, gdy kafelek jest używany (DnD, przyciski akcji), przekazując kontekst (date, slot, userIds) do URL `/planner/recipe/new`.
3.  Dodać "Edytuj Przepis" do `MealCardActionsMenu.tsx` i logikę nawigacji do `/planner/recipe/:recipeId`.

## 7\. Validation Criteria

- ✅ Statyczny kafelek "Stwórz Posiłek Ad-hoc" jest widoczny i funkcjonalny w bibliotece przepisów.
- ✅ Użycie kafelka ad-hoc (z lub bez "Shift") nawiguje do nowej strony edytora przepisów z poprawnym kontekstem w URL.
- ✅ `MealCardActionsMenu` zawiera opcję "Edytuj Przepis", która nawiguje do edytora z poprawnym przepisem.
- ✅ Strona edytora poprawnie ładuje dane przepisu w trybie 'edit' i pokazuje pusty formularz w trybie 'create'.
- ✅ Zapis w edytorze poprawnie tworzy/aktualizuje przepis i nawiguje z powrotem do planera.
- ✅ Opcjonalny krok porcji może być wyzwolony i poprawnie zapisuje dane porcji per-użytkownik poprzez **zmodyfikowane** endpointy `ad-hoc` / `from-template`.
