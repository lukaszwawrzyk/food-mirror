# Plan: Refaktoryzacja Logiki Usuwania Posiłków

**Cel:** Zwiększenie kontroli użytkownika nad operacjami usuwania w planerze poprzez rozdzielenie obecnej, globalnej logiki na trzy odrębne, bardziej precyzyjne akcje.

## Kontekst i Problem

Obecna akcja "Usuń posiłek" jest zbyt szeroka – usuwa wszystkie wystąpienia dania o danym `recipe_id` z całego planu. Jest to nieintuicyjne, gdy użytkownik chce usunąć posiłek tylko z jednego dnia. Wprowadzamy trzy poziomy usuwania, aby dać użytkownikowi pełną kontrolę.

## Proponowane Zmiany w Logice

1.  **Usuń mój wpis (`Remove My Entry`)**
    *   **Logika:** Usuwa pojedynczy `EatingPlanEntry` dla bieżącego użytkownika.
    *   **Status:** Już istnieje i działa poprawnie (`DELETE /api/eating-plan/entries/{entry_id}`).

2.  **Usuń posiłek z komórki (`Delete Meal in Slot`)**
    *   **Logika:** Usuwa całą grupę (wszystkich uczestników) dla danego `recipe_id`, ale **tylko w obrębie konkretnej komórki (dnia i slotu)**.
    *   **Status:** Nowa, domyślna akcja dla przycisku "Usuń posiłek".

3.  **Usuń wszystkie wystąpienia (`Delete All Occurrences`)**
    *   **Logika:** Usuwa wszystkie wpisy powiązane z danym `recipe_id` w całym planie, niezależnie od daty.
    *   **Status:** Przejmuje obecną, globalną logikę. Będzie dostępna jako osobna, jawnie destrukcyjna opcja w UI.

---

## Plan Implementacji

### Etap 1: Backend (API i Warstwa Serwisowa)

1.  **Aktualizacja Warstwy Serwisowej (`EatingPlanService`)
    *   **Zadanie:** Zmień nazwę istniejącej metody `group_delete_shared_meal` na `delete_all_recipe_occurrences`, aby jej nazwa jasno komunikowała globalny zasięg.
    *   **Zadanie:** Zaimplementuj nową metodę `delete_meal_in_cell(cmd: DeleteMealInCellCommand)`.
        *   Logika: Pobiera `recipe_id`, `date`, `slot_id` z komendy.
        *   Usuwa wszystkie `EatingPlanEntry` pasujące do tych kryteriów.
        *   Sprawdza, czy istnieją jeszcze jakiekolwiek inne wpisy dla tego `recipe_id` w całej bazie.
        *   Jeśli nie, usuwa również osierocony `Recipe`.

2.  **Aktualizacja DTOs i API (`dtos.py`, `api.py`)
    *   **Zadanie:** W `dtos.py` dodaj nową klasę `DeleteMealInCellRequest` z polami `recipe_id`, `date`, `slot_id`.
    *   **Zadanie:** W `api.py` dodaj nowy endpoint `DELETE /api/eating-plan/meals-in-cell`, który przyjmuje `DeleteMealInCellRequest` i wywołuje nową metodę `delete_meal_in_cell`.
    *   **Zadanie:** Zaktualizuj opis (Swagger/OpenAPI) dla istniejącego endpointu `DELETE /api/eating-plan/meals/{recipe_id}`, aby jasno wskazywał, że jest to operacja globalna ("Delete All Occurrences").

3.  **Testy
    *   **Zadanie:** Zaktualizuj istniejące testy, aby odzwierciedlały zmianę nazwy metody serwisowej.
    *   **Zadanie:** Dodaj nowe testy jednostkowe i integracyjne dla metody `delete_meal_in_cell`, sprawdzające:
        *   Czy usuwane są tylko wpisy z danej komórki.
        *   Czy `Recipe` jest usuwany, gdy jest to ostatnie wystąpienie.
        *   Czy `Recipe` **nie** jest usuwany, gdy istnieją inne wystąpienia w planie.

### Etap 2: Frontend (UI i Logika Aplikacji)

1.  **Aktualizacja Logiki Akcji (`useMealActions`)
    *   **Zadanie:** Dodaj nową mutację (np. `deleteMealInCell`), która będzie wysyłać żądanie do nowego endpointu `DELETE /api/eating-plan/meals-in-cell`.
    *   **Zadanie:** Zmień nazwę istniejącej mutacji `deleteMeal` na `deleteAllOccurrences`, aby odpowiadała nowej terminologii.

2.  **Modyfikacja Menu Kontekstowego (`MealCardActionsMenu.tsx`)
    *   **Zadanie:** Przycisk "Usuń posiłek" (z ikoną `Trash2Icon`) musi teraz wywoływać nową akcję `deleteMealInCell`.
    *   **Zadanie:** Dodaj nowy element w menu, np. "Usuń wszystkie wystąpienia", najlepiej z inną, bardziej "ostrzegawczą" ikoną lub kolorem (`text-destructive`). Ten przycisk będzie wywoływał akcję `deleteAllOccurrences`.

3.  **Aktualizacja Okien Dialogowych
    *   **Zadanie:** Zmodyfikuj komponent `DeleteMealDialog` lub stwórz jego warianty, aby treść komunikatu była jednoznaczna:
        *   Dla `deleteMealInCell`: "Czy na pewno chcesz usunąć ten posiłek z bieżącego dnia?"
        *   Dla `deleteAllOccurrences`: "OSTRZEŻENIE: Ta akcja usunie wszystkie wystąpienia tego dania z całego planu. Czy na pewno chcesz kontynuować?"

### Etap 3: Przegląd i Wdrożenie

1.  **Przegląd Zmian (Code Review):** Weryfikacja, czy zmiany na backendzie i frontendzie są spójne z nowymi wymaganiami i dokumentacją.
2.  **Testy E2E (jeśli dotyczy):** Aktualizacja istniejących testów end-to-end, które mogłyby zostać naruszone przez zmianę logiki usuwania.
3.  **Merge i Deploy:** Wdrożenie zmian na środowisko testowe/produkcyjne.
