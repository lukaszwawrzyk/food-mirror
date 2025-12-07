import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../shared/components/ui/tabs';
import { CookingPot, ListChecks } from 'lucide-react';

import { useTranslation } from '../../../core/i18n';
import type {
  CookingSessionView,
  CookingTaskViewOutput,
  ProductCategoryView,
  RecipeIngredientViewOutput,
  UnitType,
} from '../../../api/gen/types.gen';
import { ListItemCard } from '../../../shared/components/cards';
import { ChipGroup, HStack, VStack } from '../../../shared/components/layout';
import { Badge } from '../../../shared/components/ui/badge';
import { Button } from '../../../shared/components/ui';
import { Checkbox } from '../../../shared/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '../../../shared/components/ui/select';
import { CookidooBadge } from '../../../shared/components/CookidooBadge';
import { OvernightBadge } from '../../../shared/components/OvernightBadge';
import { NutrientsSummary } from '../../nutrients';
import { cn } from '../../../shared/utils/cn.utils';
import {
  formatGramsWithSuffix,
  formatInputValue,
  parseDecimalInput,
  GRAMS_SELECTION,
  buildUnitSelectionValue,
  parseUnitSelectionValue,
  type UnitSelectOption,
} from '../../units';
import { PortionControl } from './PortionControl';

type CookingSessionVM = CookingTaskViewOutput;

interface CookingSessionCardProps {
  session: CookingSessionVM;
  cookingSession?: CookingSessionView | null;
  unitTypes: UnitType[];
  categories: ProductCategoryView[];
  onStart?: (portions: number) => void;
  onStop?: (session: CookingSessionView, portions: number) => void;
  onDelete?: (session: CookingSessionView) => void;
  isActionPending?: boolean;
}

type IngredientVM = {
  id: string;
  name: string;
  product: RecipeIngredientViewOutput['product'];
  categoryId: string | null;
  categoryName: string | null;
  storageLocationId: string | null;
  storageLocationName: string | null;
  unitOptions: UnitSelectOption[];
  defaultSelection: string;
  baseGrams: number | null;
};

type IngredientGroup = {
  id: string;
  name: string;
  items: IngredientVM[];
};

const formatDuration = (seconds: number) => {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes === 0 ? `${hours}h` : `${hours}h ${remainingMinutes}m`;
};

export const CookingSessionCard: React.FC<CookingSessionCardProps> = ({
  session,
  cookingSession,
  unitTypes,
  categories,
  onStart,
  onStop,
  onDelete,
  isActionPending = false,
}) => {
  const { t } = useTranslation();
  const recipe = session.recipe;
  const cookidooName = (recipe as { cookidooName?: string | null }).cookidooName ?? null;
  const recipeNotes = recipe.notes?.trim() ? recipe.notes.trim() : null;

  const basePortions = React.useMemo(() => {
    const parsed = parseDecimalInput(session.portions?.toString() ?? '');
    if (parsed && parsed > 0) {
      return parsed;
    }
    return 1;
  }, [session.portions]);

  const [portionInput, setPortionInput] = React.useState(() => formatInputValue(basePortions));
  const [activeTab, setActiveTab] = React.useState<'prep' | 'cook'>('prep');
  const [checkedIngredients, setCheckedIngredients] = React.useState<Record<string, boolean>>({});

  React.useEffect(() => {
    setPortionInput(formatInputValue(basePortions));
  }, [basePortions]);

  React.useEffect(() => {
    setActiveTab('prep');
    setCheckedIngredients({});
  }, [recipe.id]);

  const portionValue = React.useMemo(() => {
    const parsed = parseDecimalInput(portionInput);
    if (parsed === null || parsed <= 0) {
      return basePortions;
    }
    return parsed;
  }, [basePortions, portionInput]);

  const scale = basePortions > 0 ? portionValue / basePortions : 1;
  const showResetPortions = Math.abs(portionValue - basePortions) > 0.001;

  const ingredientVMs = React.useMemo(
    () => buildIngredientVMs(recipe.ingredients, categories),
    [recipe.ingredients, categories]
  );

  const groupedIngredients = React.useMemo(
    () => createIngredientGroups(ingredientVMs, t('cooking.plan.session.uncategorizedLabel')),
    [ingredientVMs, t]
  );

  const nutrientsPerPortion = React.useMemo(
    () => computeNutrientsPerPortion(ingredientVMs, basePortions),
    [ingredientVMs, basePortions]
  );

  const buildImageSrc = (image?: { base64?: string | null; mimeType?: string | null } | null) =>
    image?.base64 && image?.mimeType ? `data:${image.mimeType};base64,${image.base64}` : null;

  const recipeImageSrc = buildImageSrc(recipe.imageFull ?? null) ?? buildImageSrc(recipe.imageThumbnail ?? null);

  const handleToggleChecked = React.useCallback((id: string) => {
    setCheckedIngredients((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }, []);

  const handleStart = React.useCallback(() => {
    if (!onStart) return;
    onStart(portionValue);
  }, [onStart, portionValue]);

  const handleStop = React.useCallback(() => {
    if (!onStop || !cookingSession) return;
    onStop(cookingSession, portionValue);
  }, [cookingSession, onStop, portionValue]);

  const durationSeconds = React.useMemo(() => {
    if (!cookingSession) return null;
    const startedAt = cookingSession.startedAt ? new Date(cookingSession.startedAt) : null;
    const endedAt = cookingSession.endedAt ? new Date(cookingSession.endedAt) : null;

    if (cookingSession.inProgress && startedAt) {
      return Math.max(0, Math.round((Date.now() - startedAt.getTime()) / 1000));
    }
    if (cookingSession.effectiveDurationSec) {
      return cookingSession.effectiveDurationSec;
    }
    if (startedAt && endedAt) {
      return Math.max(0, Math.round((endedAt.getTime() - startedAt.getTime()) / 1000));
    }
    return null;
  }, [cookingSession]);

  const statusLabel = cookingSession
    ? cookingSession.inProgress
      ? t('cooking.sessions.status.inProgress')
      : t('cooking.sessions.status.completed')
    : t('cooking.sessions.status.notStarted');

  const durationLabel =
    cookingSession && durationSeconds
      ? t('cooking.sessions.meta.durationWithValue', { value: formatDuration(durationSeconds) })
      : null;

  return (
    <ListItemCard className="overflow-hidden p-0">
      <div className="relative h-44 bg-muted">
        {recipeImageSrc ? (
          <img
            src={recipeImageSrc}
            alt={recipe.name}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-tr from-background via-background/80 to-background/40" />
        <div className="relative flex h-full flex-col justify-end gap-3 p-4">
          <ChipGroup>
            {recipe.overnightCook ? (
              <OvernightBadge label={t('recipes.templates.form.overnightCookLabel')} />
            ) : null}
            {cookidooName ? (
              <CookidooBadge label={t('recipes.templates.badges.cookidoo')} />
            ) : null}
            {recipe.eatFreshOnly ? (
              <Badge variant="secondary" className="text-xs font-semibold">
                {t('recipes.templates.form.eatFreshOnlyLabel')}
              </Badge>
            ) : null}
          </ChipGroup>
          <p className="text-xl font-semibold leading-tight text-foreground drop-shadow-sm">
            {recipe.name}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4 p-4">
        <HStack className="flex-wrap items-start justify-between gap-3">
          <VStack gap={2} className="min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t('cooking.sessions.sessionLabel')}
            </span>
            <HStack className="items-center gap-2">
              <Badge
                variant={cookingSession ? (cookingSession.inProgress ? 'secondary' : 'outline') : 'outline'}
                className="w-fit"
              >
                {statusLabel}
              </Badge>
              {durationLabel ? (
                <span className="text-xs text-muted-foreground">{durationLabel}</span>
              ) : null}
            </HStack>
          </VStack>

          <HStack className="gap-2">
            {cookingSession?.inProgress ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleStop}
                disabled={isActionPending}
              >
                {isActionPending
                  ? t('cooking.plan.session.actions.stopping')
                  : t('cooking.plan.session.actions.stop')}
              </Button>
            ) : !cookingSession ? (
              <Button size="sm" onClick={handleStart} disabled={isActionPending}>
                {isActionPending
                  ? t('cooking.plan.session.actions.starting')
                  : t('cooking.plan.session.actions.start')}
              </Button>
            ) : onDelete && cookingSession ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onDelete(cookingSession)}
                disabled={isActionPending}
              >
                {t('cooking.sessions.actions.deleteSession')}
              </Button>
            ) : null}
          </HStack>
        </HStack>

        <HStack className="flex-wrap items-start justify-between gap-4">
          <PortionControl
            value={portionInput}
            onChange={setPortionInput}
            onReset={() => setPortionInput(formatInputValue(basePortions))}
            showReset={showResetPortions}
            label={t('cooking.plan.session.portionsLabel')}
            resetLabel={t('cooking.plan.session.resetPortions')}
            decreaseLabel={t('cooking.plan.session.decrease')}
            increaseLabel={t('cooking.plan.session.increase')}
          />

          <div className="flex flex-col items-end gap-1 text-right">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t('cooking.plan.session.nutrientsPerPortionLabel')}
            </span>
            {nutrientsPerPortion ? (
              <NutrientsSummary
                nutrients={nutrientsPerPortion}
                className="text-sm text-foreground"
              />
            ) : (
              <span className="text-sm text-muted-foreground">
                {t('cooking.plan.session.nutrientsUnavailable')}
              </span>
            )}
          </div>
        </HStack>

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as 'prep' | 'cook')}
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="prep" className="text-sm font-semibold gap-2">
              <ListChecks className="h-4 w-4" />
              {t('cooking.plan.session.prepTab')}
            </TabsTrigger>
            <TabsTrigger value="cook" className="text-sm font-semibold gap-2">
              <CookingPot className="h-4 w-4" />
              {t('cooking.plan.session.cookTab')}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="prep" className="mt-4 space-y-2">
            <div className="space-y-1">
              <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {t('cooking.plan.session.ingredientsTitle')}
              </p>
              {groupedIngredients.map((group) => (
                <section
                  key={group.id}
                  aria-label={group.name}
                  className="space-y-2"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {group.name}
                  </p>
                  <VStack gap={0} className="divide-y divide-border/70">
                    {group.items.map((ingredient) => (
                      <IngredientRow
                        key={ingredient.id}
                        ingredient={ingredient}
                        unitTypes={unitTypes}
                        scale={scale}
                        isChecked={Boolean(checkedIngredients[ingredient.id])}
                        onToggle={handleToggleChecked}
                        missingProductLabel={t('cooking.plan.session.missingProduct')}
                      />
                    ))}
                  </VStack>
                </section>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="cook" className="mt-4 space-y-3">
            <div className="space-y-1">
              <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {t('cooking.plan.session.ingredientsTitle')}
              </p>
              <VStack gap={0} className="divide-y divide-border">
                {ingredientVMs.map((ingredient) => (
                  <IngredientRow
                    key={ingredient.id}
                    ingredient={ingredient}
                    unitTypes={unitTypes}
                    scale={scale}
                    isChecked={Boolean(checkedIngredients[ingredient.id])}
                    onToggle={handleToggleChecked}
                    missingProductLabel={t('cooking.plan.session.missingProduct')}
                  />
                ))}
              </VStack>
            </div>

            {(cookidooName || recipeNotes) && (
              <div className="space-y-2 pt-3">
                <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  {t('cooking.plan.session.notesTitle')}
                </p>
                <RecipeMeta
                  cookidooName={cookidooName}
                  notes={recipeNotes}
                  cookidooLabel={t('cooking.plan.session.cookidooLabel')}
                />
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </ListItemCard>
  );
};

interface IngredientRowProps {
  ingredient: IngredientVM;
  unitTypes: UnitType[];
  scale: number;
  isChecked: boolean;
  onToggle: (id: string) => void;
  missingProductLabel: string;
}

const IngredientRow: React.FC<IngredientRowProps> = ({
  ingredient,
  unitTypes,
  scale,
  isChecked,
  onToggle,
  missingProductLabel,
}) => {
  const { id } = ingredient;
  const [selectedUnit, setSelectedUnit] = React.useState(ingredient.defaultSelection);

  React.useEffect(() => {
    setSelectedUnit(ingredient.defaultSelection);
  }, [ingredient.defaultSelection, ingredient.id]);

  const scaledGrams = React.useMemo(() => {
    if (ingredient.baseGrams === null) {
      return null;
    }
    return ingredient.baseGrams * scale;
  }, [ingredient.baseGrams, scale]);

  const gramsUnitLabel = 'g';

  const formattedAmount = React.useMemo(() => {
    if (scaledGrams === null) {
      return { value: null, unit: null, secondary: null };
    }

    if (selectedUnit === GRAMS_SELECTION) {
      return {
        value: formatInputValue(scaledGrams),
        unit: gramsUnitLabel,
        secondary: null,
      };
    }

    const { unitTypeId, gramsPerUnit } = parseUnitSelectionValue(selectedUnit);
    if (!unitTypeId || gramsPerUnit <= 0) {
      return {
        value: formatInputValue(scaledGrams),
        unit: gramsUnitLabel,
        secondary: null,
      };
    }

    const quantityInUnit = scaledGrams / gramsPerUnit;
    const unitLabel = getUnitLabel(unitTypeId, unitTypes);

    return {
      value: formatInputValue(quantityInUnit),
      unit: unitLabel,
      secondary: formatGramsWithSuffix(scaledGrams),
    };
  }, [gramsUnitLabel, scaledGrams, selectedUnit, unitTypes]);

  const canChangeUnit = ingredient.unitOptions.length > 0 || ingredient.defaultSelection !== GRAMS_SELECTION;
  const name = ingredient.name || missingProductLabel;
  const amountContent = (
    <div className="flex items-baseline gap-1">
      <span
        className={cn(
          'text-sm font-semibold text-primary',
          isChecked && 'text-muted-foreground line-through'
        )}
      >
        {formattedAmount.value ?? '—'}
      </span>
      {formattedAmount.unit ? (
        <span
          className={cn(
            'text-sm font-normal text-primary',
            isChecked && 'text-muted-foreground line-through'
          )}
        >
          {formattedAmount.unit}
        </span>
      ) : null}
    </div>
  );

  const amountChip = (
    <div className="flex items-baseline justify-end gap-2 rounded-md border border-border bg-muted px-2 py-1.5">
      {formattedAmount.secondary && selectedUnit !== GRAMS_SELECTION ? (
        <span
          className={cn(
            'text-xs text-muted-foreground',
            isChecked && 'line-through text-muted-foreground'
          )}
        >
          {formattedAmount.secondary}
        </span>
      ) : null}
      {amountContent}
    </div>
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onToggle(id);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onToggle(id)}
      onKeyDown={handleKeyDown}
      className={cn(
        'flex cursor-pointer select-none items-center justify-between gap-3 py-2 outline-none transition focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
        isChecked && 'text-muted-foreground'
      )}
    >
      <HStack className="items-center gap-2">
        <Checkbox
          checked={isChecked}
          onCheckedChange={() => onToggle(id)}
          onClick={(event) => event.stopPropagation()}
          aria-label={name}
        />
        <div className="min-w-0">
          <p
            className={cn(
              'text-sm font-medium leading-tight',
              isChecked && 'line-through text-muted-foreground'
            )}
          >
            {name}
          </p>
        </div>
      </HStack>

      {canChangeUnit ? (
        <Select value={selectedUnit} onValueChange={(value) => setSelectedUnit(value)}>
          <SelectTrigger
            className="h-auto w-auto border-none bg-transparent p-0 shadow-none hover:bg-transparent focus:ring-2 focus:ring-ring focus:ring-offset-2 [&>svg]:hidden"
            aria-label={name}
            onClick={(event) => event.stopPropagation()}
          >
            {amountChip}
          </SelectTrigger>
          <SelectContent align="end">
            {ingredient.unitOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  <span>{getUnitLabel(option.unitTypeId, unitTypes)}</span>
                  <span className="text-muted-foreground">({option.gramsPerUnit}g)</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        amountChip
      )}
    </div>
  );
};
interface RecipeMetaProps {
  cookidooName: string | null;
  notes: string | null;
  cookidooLabel: string;
}

const RecipeMeta: React.FC<RecipeMetaProps> = ({
  cookidooName,
  notes,
  cookidooLabel,
}) => {
  return (
    <VStack gap={2}>
      {cookidooName ? (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {cookidooLabel}
          </p>
          <p className="text-sm font-medium text-foreground">{cookidooName}</p>
        </div>
      ) : null}
      {notes ? (
        <div>
          <p className="text-sm leading-relaxed text-foreground whitespace-pre-line">
            {notes}
          </p>
        </div>
      ) : null}
    </VStack>
  );
};

const buildIngredientVMs = (
  ingredients: RecipeIngredientViewOutput[],
  categories: ProductCategoryView[]
): IngredientVM[] => {
  const categoriesMap = new Map<string, string>();
  categories.forEach((category) => categoriesMap.set(category.id, category.name));

  return ingredients.map((ingredient, index) => {
    const id = `${ingredient.product.id}-${index}`;
    const categoryId = ingredient.product.categoryId ?? null;
    const storageLocation = ingredient.product.storageLocation ?? null;
    const unitOptions = buildUnitOptions(ingredient);
    const defaultSelection = getDefaultSelection(ingredient);
    const quantity = parseDecimalInput(ingredient.amount.quantity);
    const gramsPerUnit = parseDecimalInput(ingredient.amount.unit.gramsPerUnit);

    const baseGrams =
      quantity !== null && gramsPerUnit !== null && quantity > 0 && gramsPerUnit > 0
        ? quantity * gramsPerUnit
        : null;

    return {
      id,
      name: ingredient.product.name,
      product: ingredient.product,
      categoryId,
      categoryName: categoryId ? categoriesMap.get(categoryId) ?? null : null,
      storageLocationId: storageLocation?.id ?? null,
      storageLocationName: storageLocation?.name ?? null,
      unitOptions,
      defaultSelection,
      baseGrams,
    };
  });
};

const buildUnitOptions = (ingredient: RecipeIngredientViewOutput): UnitSelectOption[] => {
  const options: UnitSelectOption[] = [];
  const seen = new Set<string>();

  const recipeUnit = ingredient.amount.unit;
  if (recipeUnit.unitTypeId) {
    const recipeGpu = Number(recipeUnit.gramsPerUnit);
    if (Number.isFinite(recipeGpu) && recipeGpu > 0) {
      const value = buildUnitSelectionValue(recipeUnit.unitTypeId, recipeGpu);
      seen.add(value);
      options.push({
        value,
        unitTypeId: recipeUnit.unitTypeId,
        gramsPerUnit: recipeGpu,
      });
    }
  }

  const productUnits = ingredient.product.units?.allUnits ?? [];
  for (const unit of productUnits) {
    if (!unit.unitTypeId) continue;
    const gpu = Number(unit.gramsPerUnit);
    if (!Number.isFinite(gpu) || gpu <= 0) continue;

    const value = buildUnitSelectionValue(unit.unitTypeId, gpu);
    if (seen.has(value)) continue;
    seen.add(value);
    options.push({
      value,
      unitTypeId: unit.unitTypeId,
      gramsPerUnit: gpu,
    });
  }

  return options;
};

const getDefaultSelection = (ingredient: RecipeIngredientViewOutput): string => {
  const recipeUnit = ingredient.amount.unit;
  if (recipeUnit.unitTypeId) {
    const gpu = Number(recipeUnit.gramsPerUnit);
    if (Number.isFinite(gpu) && gpu > 0) {
      return buildUnitSelectionValue(recipeUnit.unitTypeId, gpu);
    }
  }
  const productUnits = ingredient.product.units?.allUnits ?? [];
  if (productUnits.length > 0) {
    const first = productUnits.find((unit) => {
      const gpu = Number(unit.gramsPerUnit);
      return unit.unitTypeId && Number.isFinite(gpu) && gpu > 0;
    });
    if (first?.unitTypeId) {
      return buildUnitSelectionValue(first.unitTypeId, Number(first.gramsPerUnit));
    }
  }
  return GRAMS_SELECTION;
};

const parseNutrientNumber = (value: number | string | null | undefined): number => {
  if (typeof value === 'number') {
    return value;
  }
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const computeNutrientsPerPortion = (
  ingredients: IngredientVM[],
  basePortions: number
) => {
  if (basePortions <= 0) {
    return null;
  }

  let totalKcal = 0;
  let totalProtein = 0;
  let totalFat = 0;
  let totalCarbs = 0;
  let hasData = false;

  ingredients.forEach((ingredient) => {
    if (!ingredient.baseGrams || ingredient.baseGrams <= 0) {
      return;
    }
    hasData = true;
    const factor = ingredient.baseGrams / 100;
    const nutrients = ingredient.product.nutrients;
    totalKcal += parseNutrientNumber(nutrients.kcal) * factor;
    totalProtein += parseNutrientNumber(nutrients.protein) * factor;
    totalFat += parseNutrientNumber(nutrients.fat) * factor;
    totalCarbs += parseNutrientNumber(nutrients.carbs) * factor;
  });

  if (!hasData) {
    return null;
  }

  const roundMacro = (value: number) => Math.round(value * 10) / 10;

  return {
    kcal: Math.round(totalKcal / basePortions),
    protein: roundMacro(totalProtein / basePortions),
    fat: roundMacro(totalFat / basePortions),
    carbs: roundMacro(totalCarbs / basePortions),
  };
};

const createIngredientGroups = (
  ingredients: IngredientVM[],
  uncategorizedLabel: string
): IngredientGroup[] => {
  const order: string[] = [];
  const groups = new Map<string, IngredientGroup>();

  ingredients.forEach((ingredient) => {
    // Group by storage location instead of category
    const groupId = ingredient.storageLocationId ?? 'uncategorized';
    if (!groups.has(groupId)) {
      order.push(groupId);
      groups.set(groupId, {
        id: groupId,
        name: ingredient.storageLocationName ?? uncategorizedLabel,
        items: [],
      });
    }
    groups.get(groupId)?.items.push(ingredient);
  });

  return order.map((id) => groups.get(id)!);
};

const getUnitLabel = (unitTypeId: string | null | undefined, unitTypes: UnitType[]): string => {
  if (!unitTypeId) {
    return '';
  }
  const unit = unitTypes.find((u) => u.id === unitTypeId);
  return unit?.shortName ?? unit?.name ?? unitTypeId;
};
