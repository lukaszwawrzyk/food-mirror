Poniżej masz **spójną specyfikację docelowego UX + plan wdrożenia** — tak, żeby dało się ją przekazać zespołowi bez kontekstu rozmowy.

---

# Cel i uzasadnienie

**Cel:** uprościć i przyspieszyć planowanie posiłków „slotami” (najpierw śniadania, potem obiady itd.), przy jednoczesnym podglądzie całego tygodnia. Zmniejszamy gęstość informacji w siatce planera i maksymalnie wykorzystujemy listę przepisów jako „bibliotekę” do szybkiego dodawania.

**Kluczowe założenia UX:**

- Minimalne karty w planerze (nazwa, avatary userów, `×porcja` jeśli ≠ 1).
- Reużywalna lista przepisów z **wspólnymi filtrami/sortem** i **wstrzykiwanym rendererem** itemu (różny wygląd w zależności od kontekstu, bez `ifów` w komponencie listy).
- Dodawanie do planu na trzy sposoby: **drag&drop z listy**, **„mini-selector” (modal: tydzień × sloty) z multiselekt**, oraz **„różdżka” (auto-placement)**.
- Przenoszenie w obrębie planera przez DnD, **drop na zajęte = zamiana miejsc (swap)**.
- **Domyślnie linkujemy** wystąpienia powstałe z tego samego template’u (w ramach tygodnia) – jedna edycja przepisu wpływa na wszystkie linkowane wpisy; w razie potrzeby **„Odłącz”**.

---

# Co zmieniamy w UI (vs. stan obecny)

1. **Orientacja siatki planera**
   - **Wiersze = dni**, **kolumny = sloty** (Breakfast/Dinner/Supper).
   - W nagłówkach kolumn pasek progresu (np. Breakfast 5/7 - ilosc zaplanowanych dni).

2. **Lista przepisów (wspólny komponent)**
   - Pasek: **search**, **quick filter po slocie** (dropdown), **multiselect po składnikach (AND)**, **quick sort** (`Najdawniej jedzone`, `Najczęściej`, `Ostatnio dodane`, `A-Z`).
   - Dwa różne **renderery itemu**:
     - **PlannerLibrary**: _nazwa_ + „**Jedzone X temu**” + czas przygotowania (jedzone i czas jako mock - losowe dane, backend tego na razie nie ma i nie dodawajmy jeszcze).
     - **Manage** (widok główny /recipe/templates): _nazwa_, **makro (kcal/P/F/W)** w „pills”, **dozwolone sloty** (chipy), czas gotowania (mock), overflow menu (Edytuj/Usuń).

   - **Bez** slot badge na kartach w plannerze (slot wyraża kolumna).

3. **Karty w planerze (minimal)**
   - Nazwa (ellipsis), **avatary (nachodzące na siebie jesli nie ma procji)**, **`<porcja>×` tylko jeśli ≠ 1.0 przy odpowiadającym avatarze**, overflow z akcjami.
   - **Brak badge „linku”**. Zamiast tego **kolorowe grupowanie** - chodzi o to że meal entry mają wspólne recipe id (wtedy są linked - domyślne zachowanie albo nie są - wtedy trzeba to pokazać):
     - Ten sam **`recipe_id`** (w obrębie tego samego `source_template_id`) → **ten sam kolor**.
     - Różne **`recipe_id`** przy tym samym `source_template_id` → **różne kolory**.
       (Losowy kolor deterministyczny: seed = `recipe_id`.)
     - jesli wszystkie entry z tym samym shared_recipe_template mają to samo recipe_id to nie kolorować ich w ogóle!

4. **Dodawanie do planu**
   - **DnD z listy → siatka**:
     - **Domyślnie**: jeśli w **bieżącym tygodniu** istnieje już `recipe` utworzony z **tego samego `recipe_template`**, **użyj jego `recipe_id`** (linkuj). Jeśli nie — utwórz nowy `recipe`.
     - **ALT** (z listy lub w obrębie planera): **powiel linkowane** (wspólny `recipe_id`). - ten z listy alt nie ma znaczena bo to domyslne zachowanie
     - **CTRL** (z listy i w planerze): **utwórz kopię niezależną** (nowe `recipe_id`).
     - Drop na **zajętą komórkę**: w DnD **z listy → zastąp** istniejący wpis (nadpisanie). W DnD **w obrębie planera → swap**.
     - **SHIFT** w momencie dodawania: dodatkowy krok „Uczestnicy i porcje” (modal do wybrania kto ma być dodany i jaki ma mnożnik porcji)

   - **Mini-selector (modal)** – ikona **kalendarza/plus** na karcie w liście przepisów:
     - Siatka **dni × sloty** bieżącego widoku; widać zajętość pól; **multiselekt** (drag-select lub klik).
     - Akcja **Dodaj**: **nadpisuje** w wybranych polach.
     - **SHIFT**: krok „Uczestnicy i porcje”.

   - **Różdżka (auto-placement)** - przycisk na karcie recipe template w liscie (obok przycisku kalendarz/plus):
     - Szuka **pierwszego wolnego pola** od **początku aktualnie widocznego tygodnia** (respektuje `allowed_slot_ids`).
     - Po dodaniu toast: „Dodano: Pon/Breakfast” (klik przenosi do komórki).
     - **SHIFT**: krok „Uczestnicy i porcje”.

5. **Przenoszenie w planerze**
   - DnD między komórkami → **swap** bez potwierdzenia.
   - **ALT** podczas DnD → **klon linkowany**; **CTRL** → **klon niezależny**.

6. **Edycja / porcje / split**
   - Overflow karty:
     - **Porcje…** (panel inline): lista uczestników, stepper ±0.1 i pole decimal; zmiany tylko dla `EatingPlanEntry`.
     - **Edytuj składniki** (boczny panel): edytuje wspólny `recipe` (wpływ na wszystkie linkowane).
     - **Odłącz**: odlinkuj → nowy `recipe_id` dla tego wpisu/tej grupy.
     - **Usuń**.

7. **Mobile**
   - Tap w slot → **search listy** (plannerLibrary) jako bottom sheet; wybór przepisu dodaje do tej komórki (domyślnie wszyscy, porcja 1.0; później edycja).
   - Przenoszenie: overflow **„Przenieś…”** (wybór dzień/slot) + opcja „Zamień miejscami”.

---

# Reguły zachowania (spięcie z domeną)

- **Linkowanie w tygodniu**: dodając ten sam `RecipeTemplate` w obrębie **tego samego tygodnia**, preferujemy **re-use istniejącego `recipe_id`** (jeśli jest). Dzięki temu jedna edycja składników aktualizuje wszystkie te dni.
- **Klonowanie**:
  - **ALT** = klon **linkowany** (wspólny `recipe_id`).
  - **CTRL** = klon **niezależny** (nowy `recipe_id`).

- **Mini-selector** zawsze **nadpisuje** wskazane pola.
- **DnD w planerze** = **swap** (intuicyjne zamienianie miejsc).
- **Auto-placement (różdżka)**: skanuje od początku widocznego tygodnia; jeśli brak miejsca — komunikat z propozycją przejścia do kolejnego tygodnia.
- **Uczestnicy i porcje**: domyślnie **wszyscy** i **1.0**; **SHIFT** włącza krok doprecyzowania.
- **Sloty dozwolone**: `allowed_slot_ids` ogranicza miejsca, w które system pozwoli dodać auto-lub mini-selectorem (w DnD użytkownik może świadomie złamać – pokaż ostrzeżenie w tooltipie).

---

# Architektura komponentów (kontrakt)

## RecipeList (wspólny, bez trybów – z wstrzykiwanym rendererem)

- **Stan wbudowany:** search, filtr slotu, filtr składników (multi), sort.
- **Props (logicznie):**
  - `data: RecipeTemplate[]`
  - `query: { text?: string; slotIds?: UUID[]; ingredientIds?: UUID[]; sort?: SortKey }`
  - `onQueryChange(q)`
  - `enableDrag?: boolean`
  - `onDragStart(tpl)`, `onDragEnd(tpl, {altKey?, ctrlKey?})`
  - `onOpenMiniSelector?(tpl)` ← ikona kalendarza/plus
  - `onQuickAutoPlace?(tpl, {shift?})` ← różdżka
  - `renderItem(tpl, ctx)` ← **różny UI w plannerLibrary / manage**
  - `virtualized?: boolean`

- **Item (plannerLibrary):** nazwa + „Jedzone X temu” + 2 ikony (kalendarz/plus, różdżka). **Cała karta przeciągalna** (poza ikonami).
- **Sort „Najdawniej jedzone”**: zapewnia backend.

## Planner (siatka dni×sloty)

- **Props (logicznie):**
  - `weekStart: Date`
  - `cells: Map<CellId, PlanCell>` (gdzie `PlanCell` zawiera listę `EatingPlanEntry`/kart; zwykle 0–1)
  - `onDropFromList(tpl, cellId, {alt?, ctrl?, shift?})`
  - `onMoveWithinGrid(from, to, {alt?, ctrl?})` ← domyślnie swap; ALT/CTRL = klon (link/niezależny)
  - `onOpenPortions(cellId)`, `onEditRecipe(recipeId)`, `onUnlink(recipeId)`

- **UI:**
  - Dyskretny **+** w pustych komórkach.
  - **Kolor grupy** wg `recipe_id` (seed) w ramach `source_template_id`.
  - **Progress** w nagłówkach kolumn (sloty).

## Mini-selector (modal)

- **Siatka 7×3** z zaznaczaniem wielu pól; pokazuje zajętość.
- **Dodaj**: nadpisuje wybrane pola; **SHIFT** → krok „Uczestnicy i porcje”.

---

# Uzasadnienie decyzji (skrót)

- **Wiersze= dni, kolumny= sloty** – łatwiejsze skanowanie (3 stałe kolumny), naturalne czytanie „dzień w poziomie”.
- **Lista jako „biblioteka”** – fokus na planowaniu per slot, z szybkim filtrem po slocie i składnikach, oraz sortem „najdawniej jedzone”.
- **Minimalne karty** – siatka nie jest przeładowana; szczegóły po kliknięciu.
- **Kolorowe grupy zamiast badge „link”** – klarownie wskazuje „wspólne vs osobne” bez dodatkowych ikon.
- **DnD w planerze = swap** – najczęstsza intencja; brak modali/popoverów.
- **Mini-selector** – szybkie, wielopunktowe planowanie bez „zaznaczania komórek” w siatce.
- **Różdżka** – 1-klik „wrzuć gdzie pasuje”, bez myślenia.
- **ALT/CTRL** – proste, spójne skróty dla „linkuj/niezależnie”.

---

# Plan implementacji

## Etap 1 — Fundamenty (1 sprint)

1. **RecipeList (core)**
   - Pasek filtrów: search, slot, składniki (multi), sort (z mockiem „Jedzone X temu” → potem pod backend).
   - Render-prop `renderItem`; wariant **plannerLibrary** (nazwa + „X temu”), ikony: **kalendarz/plus**, **różdżka**.
   - `enableDrag=false` (na razie bez DnD), wirtualizacja.

2. **Planner (siatka dni×sloty)**
   - Nowa orientacja (dni w wierszach, sloty w kolumnach).
   - Minimalne karty, **+** w pustych polach, progress slotu.
   - API do wstawiania/aktualizacji komórki (optimistic UI).

3. **Mini-selector (modal)**
   - Siatka 7×3, multiselekt, stan zajętości; **Dodaj** = nadpis.
   - **SHIFT** → krok „Uczestnicy i porcje”.

4. **Różdżka (auto-placement)**
   - Algorytm skanowania od początku tygodnia; toast z linkiem do komórki.

5. **Kolorowanie grup**
   - Funkcja `colorFor(recipeId, sourceTemplateId)` (paleta 8–12 barw, seed z `recipe_id`), stosowana spójnie w tygodniu.

**Kryteria akceptacji:**

- Wybiorę przepis → mini-selectorem wskażę kilka pól → pojawi się we wszystkich (nadpisując, jeśli były zajęte).
- Różdżka umieszcza przepis w pierwszym wolnym miejscu zgodnym z `allowed_slot_ids`.
- Karty są minimalne; progres slotów działa.

## Etap 2 — DnD + reguły linkowania (1 sprint)

1. **DnD z listy → planer**
   - Domyślnie: re-use `recipe_id` jeśli w tym tygodniu już istnieje dla tego `RecipeTemplate`; inaczej twórz nowy `recipe`.
   - Drop na zajęte: **nadpis**.
   - **ALT** (linkowany klon), **CTRL** (niezależny klon).
   - **SHIFT**: krok „Uczestnicy i porcje”.

2. **DnD w planerze (przenoszenie)**
   - Drop → **swap**.
   - **ALT**/**CTRL** → klon linkowany/niezależny (w komórce docelowej).

3. **Overflow akcji**
   - Porcje…, Edytuj składniki, Odłącz, Usuń (u mnie/wszystkich).

**Kryteria akceptacji:**

- Przeciągam z listy na różne dni – jeśli to ten sam template, wpisy mają **ten sam kolor** (linkowane).
- CTRL podczas DnD tworzy kartę z **innym kolorem** (niezależny `recipe_id`).
- W planerze zamiana miejsc działa „bez gadania”.

## Etap 3 — Mobile + dostępność (½–1 sprint)

1. **Mobile flow**
   - Tap w slot → bottom-sheet z listą (plannerLibrary) + filtry; dodanie do komórki.
   - Overflow „Przenieś…” (wybór dzień/slot) + „Zamień miejscami”.

2. **A11y i skróty**
   - Focus ring, `Alt/Ctrl/Shift` interakcje, klawiatura: strzałki po komórkach, `Enter` = otwarcie.

**Kryteria akceptacji:**

- Na telefonie mogę dodać posiłek i przenieść go przez „Przenieś…”.
- Elementy interaktywne ≥44 px, focus widoczny.

---

# Notatki techniczne

- **Wydajność:** wirtualizacja listy (np. `react-window`) + DnD (`dnd-kit`, dobrze działa z wirtualizacją).
- **Optimistic UI:** dodanie/swap od razu w UI; w tle zapis; w razie błędu toast z „Cofnij”.
- **API kontrakty (przykładowo):**
  - `POST /eating-plan/bulk-put` — wsad z `{cellId, recipeTemplateId, linkMode: "auto"|"linked"|"independent", participants?, portions?}`.
  - `POST /recipes/:id/unlink` — odłącza bieżące wystąpienie (tworzy nowe `recipe_id`).
  - Backend zwraca „**lastEatenAt**” dla template’ów (sort „Najdawniej jedzone”).

---

To jest pełny „kontrakt” zmian: **co** zmieniamy, **jak** ma działać i **dlaczego**, plus plan krok-po-kroku. Jeśli chcesz, mogę dorzucić szkice UI (low-fi) mini-selectora i karty w planerze lub rozpisać dokładne payloady API pod Etap 2.
