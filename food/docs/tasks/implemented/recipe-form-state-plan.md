# Plan Implementacji: Unifikacja Formularza Przepisów

## 1. Przegląd

Ten dokument zawiera szczegółowy plan implementacji dla zadania unifikacji formularzy tworzenia i edycji przepisów (`Recipe`) oraz szablonów przepisów (`Recipe Template`). Celem jest stworzenie jednego, reużywalnego komponentu `RecipeForm`, opartego na `react-hook-form`, który zastąpi dwie istniejące, odrębne implementacje. Zapewni to spójność UI/UX, uprości kod i ułatwi dalszy rozwój.

Plan dzieli pracę na logiczne zadania, które mogą być wykonane iteracyjnie. Każde zadanie zawiera cel, listę plików do modyfikacji/utworzenia, przykłady kodu oraz kryteria akceptacji.

---

## 2. Obecny Stan Kodu i Analiza

W aplikacji istnieją dwa formularze do zarządzania przepisami, które są do siebie bardzo podobne, ale mają osobne implementacje:

1.  **`RecipeForm`** (`frontend/src/features/planner/recipe/components/RecipeForm.tsx`)
    *   **Kontekst**: Używany w planerze posiłków do tworzenia przepisów "ad-hoc" lub edycji istniejących.
    *   **Zarządzanie stanem**: Wewnętrzny stan oparty na `React.useState`. Komunikacja z rodzicem odbywa się przez `props` (`onChange`, `onValidationChange`).
    *   **Cechy**: Posiada opcję pokazywania selektora dozwolonych slotów (`showAllowedSlotsSelector`). Nie wyświetla podsumowania wartości odżywczych.

2.  **`TemplateForm`** (`frontend/src/features/recipes/templates/detail/components/TemplateForm.tsx`)
    *   **Kontekst**: Używany w sekcji "Szablony Przepisów" do tworzenia i edycji reużywalnych szablonów.
    *   **Zarządzanie stanem**: Zintegrowany z `react-hook-form`, co zapewnia lepszą walidację i zarządzanie stanem.
    *   **Cechy**: Zawsze wyświetla selektor dozwolonych slotów oraz podsumowanie wartości odżywczych (`NutrientsSummary`). Posiada zintegrowane przyciski akcji (Zapisz, Anuluj, Usuń).

**Wspólny komponent `ProductPicker`**: Oba formularze używają tego samego komponentu do wyboru produktów, ale integrują go w różny sposób (`react-hook-form` vs `useState`), co potwierdza potrzebę unifikacji.

**Kluczowe decyzje projektowe (wynikające z wcześniejszej dyskusji):**

*   **Zarządzanie stanem**: Nowy komponent będzie w pełni oparty na `react-hook-form`.
*   **Wartości odżywcze**: Będą zawsze widoczne w obu kontekstach.
*   **Akcje formularza**: Przyciski (Zapisz, Anuluj itp.) będą zawsze renderowane przez komponent nadrzędny, a nie przez sam formularz, co zapewni maksymalną elastyczność.

---

## 3. Architektura Docelowa

### 3.1. Zunifikowany Komponent `RecipeForm`

Stworzymy jeden, reużywalny komponent formularza, który będzie czysto prezentacyjny ("dumb component").

```
// Lokalizacja: frontend/src/features/recipes/shared/components/RecipeForm.tsx

RecipeForm
├── Card: Podstawowe informacje
│   ├── Input: Nazwa
│   └── Textarea: Notatki
├── Card: Składniki
│   ├── Lista składników (mapowanie)
│   │   ├── ProductPicker
│   │   └── Input: Gramy
│   └── Button: Dodaj składnik
├── Card: Wartości odżywcze
│   └── NutrientsSummary
└── (Opcjonalnie) Card: Dozwolone sloty
    └── AllowedSlotsMultiSelect
```

*   **Lokalizacja**: `frontend/src/features/recipes/shared/components/RecipeForm.tsx` (nowa, wspólna lokalizacja).
*   **Propsy**: Komponent będzie przyjmował `form` z `react-hook-form` oraz propsy konfiguracyjne, np. `showAllowedSlots: boolean`.
*   **Odpowiedzialność**: Wyłącznie renderowanie pól formularza i błędów walidacji na podstawie stanu przekazanego z `react-hook-form`.

### 3.2. Hook `useRecipeForm`

Aby uprościć użycie nowego formularza i zamknąć logikę w jednym miejscu, stworzymy dedykowany hook.

*   **Lokalizacja**: `frontend/src/features/recipes/shared/hooks/useRecipeForm.ts` (nowa, wspólna lokalizacja).
*   **Odpowiedzialność**:
    *   Inicjalizacja `react-hook-form` z `useForm`.
    *   Definicja schematu walidacji (np. za pomocą Zod).
    *   Obsługa wartości domyślnych (dla trybu `create`).
    *   Mapowanie danych początkowych (`initialData` z szablonu lub przepisu planera) na strukturę formularza.
*   **Zwracana wartość**: Instancja `form` z `react-hook-form` oraz ewentualnie dodatkowe, wyliczone wartości (np. podsumowanie wartości odżywczych).

---

## 4. Zadania

### Task 1: Stworzenie szkieletu `RecipeForm` i hooka `useRecipeForm`

**Cel**: Utworzyć nowe, współdzielone pliki dla zunifikowanego formularza i hooka, implementując podstawową strukturę.

**Pliki do utworzenia**:

1.  `frontend/src/features/recipes/shared/components/RecipeForm.tsx`
2.  `frontend/src/features/recipes/shared/hooks/useRecipeForm.ts`
3.  `frontend/src/features/recipes/shared/utils/recipeForm.utils.ts` (na schemat walidacji Zod i typy)

**Kroki**:

1.  **W `recipeForm.utils.ts` zdefiniuj typy i schemat walidacji (wzorując się na `TemplateForm`):** Należy przenieść i zaadaptować istniejącą, sprawdzoną logikę walidacji z `TemplateForm`, aby uniknąć regresji. Schemat powinien być funkcją przyjmującą instancję `t` (z `useTranslation`) w celu użycia kluczy tłumaczeń dla wiadomości o błędach.

    ```typescript
    import { z } from 'zod';
    import { type TFunction } from 'i18next';

    // Wzorowane na istniejącej walidacji z TemplateForm
    export const getRecipeFormSchema = (t: TFunction) => {
      const recipeIngredientSchema = z.object({
        productId: z.string().min(1, t('recipes.templates.form.validation.productRequired')),
        productName: z.string(), // Służy tylko do UI, nie walidujemy
        grams: z
          .string()
          .min(1, t('recipes.templates.form.validation.gramsRequired'))
          .refine((val) => !isNaN(parseFloat(val.replace(',', '.'))), {
            message: t('recipes.templates.form.validation.gramsNumber'),
          })
          .refine((val) => parseFloat(val.replace(',', '.')) > 0, {
            message: t('recipes.templates.form.validation.gramsPositive'),
          }),
      });

      return z.object({
        name: z.string()
          .min(1, t('recipes.templates.form.validation.nameRequired'))
          .max(160, t('recipes.templates.form.validation.nameLength')),
        notes: z.string().max(2000).optional(),
        ingredients: z.array(recipeIngredientSchema),
        allowedSlotIds: z.array(z.string()).optional(),
      });
    };

    export type RecipeFormValues = z.infer<ReturnType<typeof getRecipeFormSchema>>;
    ```

2.  **W `useRecipeForm.ts` stwórz hooka, który przyjmuje `t`:**

    ```typescript
    import { useForm } from 'react-hook-form';
    import { zodResolver } from '@hookform/resolvers/zod';
    import { useTranslation } from '../../../../core/i18n';
    import { getRecipeFormSchema, type RecipeFormValues } from '../utils/recipeForm.utils';

    interface UseRecipeFormProps {
      initialData?: Partial<RecipeFormValues>;
    }

    export const useRecipeForm = ({ initialData }: UseRecipeFormProps = {}) => {
      const { t } = useTranslation();
      const schema = getRecipeFormSchema(t);

      const form = useForm<RecipeFormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
          name: '',
          notes: '',
          ingredients: [],
          allowedSlotIds: [],
          ...initialData,
        },
      });

      // TODO: Dodać logikę do liczenia wartości odżywczych na podstawie form.watch('ingredients')

      return { form };
    };
    ```

3.  **W `RecipeForm.tsx` stwórz komponent przyjmujący `form`:**

    ```typescript
    import React from 'react';
    import { useFieldArray, type UseFormReturn } from 'react-hook-form';
    import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '../../../../shared/components/ui/form';
    // ... inne importy UI

    interface RecipeFormProps {
      form: UseFormReturn<RecipeFormValues>;
      showAllowedSlots?: boolean;
    }

    export const RecipeForm: React.FC<RecipeFormProps> = ({ form, showAllowedSlots }) => {
      // ... logika useFieldArray dla składników

      return (
        <Form {...form}>
          {/* Użyj <FormField> do renderowania pól dla nazwy, notatek itp. */}
          {/* Zmapuj składniki używając useFieldArray */}
          {/* Warunkowo renderuj sekcję dozwolonych slotów */}
          {/* Zawsze renderuj podsumowanie wartości odżywczych */}
        </Form>
      );
    };
    ```

**Kryteria akceptacji**:

-   [ ] Nowe pliki są utworzone w poprawnej, współdzielonej lokalizacji.
-   [ ] Typy i schemat walidacji Zod są zdefiniowane.
-   [ ] `useRecipeForm` poprawnie inicjalizuje `react-hook-form`.
-   [ ] `RecipeForm` renderuje podstawowe pola i jest gotowy do dalszej implementacji.

### Task 2: Refaktoryzacja `TemplateEditorPage`

**Cel**: Zastąpić stary `TemplateForm` nowym, zunifikowanym komponentem `RecipeForm` i przenieść akcje formularza do komponentu nadrzędnego.

**Pliki do modyfikacji**:

1.  `frontend/src/features/recipes/templates/detail/TemplateEditorPage.tsx`

**Pliki do usunięcia**:

1.  `frontend/src/features/recipes/templates/detail/components/TemplateForm.tsx`
2.  `frontend/src/features/recipes/templates/detail/hooks/useTemplateForm.ts`

**Kroki**:

1.  W `TemplateEditorPage.tsx` użyj hooka `useRecipeForm` do zarządzania stanem. Będziesz musiał dostarczyć logikę mapowania danych z `templateQuery.data` do `initialData` dla hooka.
2.  Zastąp `<TemplateForm ... />` nowym `<RecipeForm form={form} showAllowedSlots />`.
3.  Przenieś JSX dla przycisków ("Zapisz", "Anuluj", "Usuń") z usuniętego `TemplateForm` bezpośrednio do `TemplateEditorPage.tsx`.
4.  Owiń całą stronę w tag `<form>` i podepnij `form.handleSubmit(handleSubmit)` do jego `onSubmit`.

    ```typescript
    // W TemplateEditorPage.tsx
    const { form } = useRecipeForm({ initialData: mappedTemplateData });

    const handleSubmit = (values: RecipeFormValues) => {
      // Twoja istniejąca logika zapisu
    };

    return (
      <Page>
        <form onSubmit={form.handleSubmit(handleSubmit)}>
          <RecipeForm form={form} showAllowedSlots />
          
          {/* Wklejony i dostosowany JSX dla przycisków */}
          <div className="flex justify-between">
            <Button type="button" variant="destructive" onClick={handleDelete}>Delete</Button>
            <div>
              <Button type="button" variant="outline" onClick={handleCancel}>Cancel</Button>
              <Button type="submit">Save</Button>
            </div>
          </div>
        </form>
      </Page>
    );
    ```

**Kryteria akceptacji**:

-   [ ] `TemplateEditorPage` używa `useRecipeForm` i `RecipeForm`.
-   [ ] Stary `TemplateForm` i jego hook są usunięte.
-   [ ] Przyciski akcji są renderowane w `TemplateEditorPage`, a nie w formularzu.
-   [ ] Tworzenie i edycja szablonów działają tak jak wcześniej.

### Task 3: Refaktoryzacja `RecipeEditorView`

**Cel**: Zaktualizować `RecipeEditorView`, aby używał nowego `RecipeForm` i hooka `useRecipeForm`.

**Pliki do modyfikacji**:

1.  `frontend/src/features/planner/meal/components/RecipeEditorView.tsx`

**Pliki do usunięcia**:

1.  `frontend/src/features/planner/recipe/components/RecipeForm.tsx` (stary formularz)

**Kroki**:

1.  W `RecipeEditorView` użyj hooka `useRecipeForm`, przekazując `initialData` z propsów.
2.  Zastąp stary `RecipeForm` nowym: `<RecipeForm form={form} showAllowedSlots={showAllowedSlotsSelector} />`.
3.  Użyj `useEffect` i `form.watch()` do monitorowania zmian w formularzu. **Należy zaimplementować kluczową logikę biznesową, która uznaje niewypełniony formularz za poprawny, jeśli pochodzi z szablonu i nie został zmodyfikowany przez użytkownika.**

    ```typescript
    // W RecipeEditorView.tsx
    const { form } = useRecipeForm({ initialData });
    const { isValid: isFormTechnicallyValid, isDirty } = form.formState;

    // Ta logika decyduje, czy KROK WIZARDA jest poprawny.
    // To jest kluczowe dla zachowania istniejącej funkcjonalności.
    const isStepConsideredValid = React.useMemo(() => {
      // Jeśli jesteśmy w trybie "z szablonu" I użytkownik nic nie zmienił,
      // krok jest ZAWSZE poprawny, nawet jeśli formularz jest pusty.
      if (mode === 'fromTemplate' && !isDirty) {
        return true;
      }
      // W każdym innym przypadku (tryb ad-hoc lub gdy user coś zmienił),
      // polegamy na technicznej walidacji schematu Zod.
      return isFormTechnicallyValid;
    }, [mode, isFormTechnicallyValid, isDirty]);

    // Komunikujemy ostateczny, przemyślany stan do nadrzędnego wizarda (np. MealCreatorWizardPage)
    React.useEffect(() => {
      onValidationChange(isStepConsideredValid);
    }, [isStepConsideredValid, onValidationChange]);

    // Subskrybujemy zmiany w formularzu, aby przekazać aktualne dane w górę.
    // To jest bezpieczne i nie powoduje pętli re-renderów.
    React.useEffect(() => {
      const subscription = form.watch((values) => {
        // Zmapuj `values` (dane z formularza) na `RecipeSourceAdHoc` lub `RecipeSourceFromTemplate`
        const source = mapFormValuesToRecipeSource(values, mode, templateId);
        onChange(source);
      });
      return () => subscription.unsubscribe();
    }, [form, onChange, mode, templateId]);

    return <RecipeForm form={form} showAllowedSlots={showAllowedSlotsSelector} />;
    ```

**Kryteria akceptacji**:

-   [ ] `RecipeEditorView` używa nowego, zunifikowanego `RecipeForm`.
-   [ ] Stary `RecipeForm` z `features/planner` jest usunięty.
-   [ ] Kreator posiłków (`MealCreatorWizardPage`) nadal działa poprawnie.
-   [ ] Strona edycji przepisu w planerze (`PlannerRecipeEditPage`) nadal działa poprawnie.

### Task 4: Cleanup i weryfikacja

**Cel**: Usunąć wszelkie pozostałe, nieużywane pliki i upewnić się, że cała aplikacja działa poprawnie.

**Kroki**:

1.  Wyszukaj w projekcie importów do usuniętych komponentów i upewnij się, że nie ma żadnych pozostałości.
2.  Przejrzyj wszystkie zrefaktoryzowane ścieżki użytkownika:
    *   Tworzenie nowego szablonu.
    *   Edycja istniejącego szablonu.
    *   Dodawanie posiłku "ad-hoc" w kreatorze.
    *   Dodawanie posiłku z szablonu w kreatorze.
    *   Edycja posiłku w planerze.
3.  Uruchom testy i linter.

**Kryteria akceptacji**:

-   [ ] Projekt jest wolny od nieużywanych plików związanych ze starymi formularzami.
-   [ ] Wszystkie funkcjonalności związane z edycją i tworzeniem przepisów działają zgodnie z oczekiwaniami.
-   [ ] Polecenie `./check.sh --detailed` przechodzi pomyślnie.
