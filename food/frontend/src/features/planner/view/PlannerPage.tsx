import React from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { ShoppingCart, ChefHat } from 'lucide-react';
import { toast } from 'sonner';

import { Page } from '../../../shared/components/layout/Page';
import type { PageHeaderAction } from '../../../shared/components/layout/PageHeader';
import { useTranslation } from '../../../core/i18n';
import { PlannerGrid } from './components/PlannerGrid';
import { PlannerSkeleton } from './components/PlannerSkeleton';
import { PlannerErrorState } from './components/PlannerErrorState';
import { PlannerEmptyState } from './components/PlannerEmptyState';
import { WeekHeader } from './components/WeekHeader';
import { PlannerDnDLayer } from './components/PlannerDnDLayer';
import { RecipeTemplateLibraryPanel } from './components/RecipeTemplateLibraryPanel';
import { PlannerModals } from './components/PlannerModals';
import { useStartOfWeekPreference } from './hooks/useStartOfWeekPreference';
import { usePlannerData } from './hooks/usePlannerData';
import { useAddMeals } from './hooks/useAddMeals';
import {
  formatIsoDate,
  getEndOfWeek,
  getStartOfWeek,
  getTodayUtc,
  parseIsoDate,
  shiftDateByDays,
  type StartOfWeek,
} from '../../../shared/utils/date.utils';
import { mergePlannerSearch, parsePlannerSearch, type PlannerSearchState } from '../shared/utils/searchParams';
import type { CellCoord, EatingPlanRecipeTemplateViewOutput } from '../../../api/gen/types.gen';
import type { RecipeTemplateListLabels } from '../../recipes/templates/shared/components/RecipeTemplateList';
import { useMobileLayout } from '../../../shared/hooks/useMobileLayout';
import { ModalStateProvider } from './contexts/ModalStateContext';
import { PlannerModalsProvider } from './contexts/PlannerModalsContext';
import { ensurePlannerRange } from '../shared/utils/range.utils';
import { useShoppingLatestListQuery } from '../../shopping/services/shopping.queries';
import { getShoppingButtonState } from './utils/shoppingIntegration.utils';
import { useSyncCookidooMutation } from '../../cookidoo';

const DEFAULT_SEARCH: PlannerSearchState = {
  from_date: null,
  to_date: null,
};

const formatRangeLabel = (language: string, fromIso: string, toIso: string): string => {
  const fromDate = parseIsoDate(fromIso) ?? getTodayUtc();
  const toDate = parseIsoDate(toIso) ?? getTodayUtc();

  const dayFormatter = new Intl.DateTimeFormat(language, {
    month: 'short',
    day: 'numeric',
  });
  const yearFormatter = new Intl.DateTimeFormat(language, { year: 'numeric' });

  const sameYear = fromDate.getUTCFullYear() === toDate.getUTCFullYear();

  if (sameYear) {
    return `${dayFormatter.format(fromDate)} – ${dayFormatter.format(toDate)} ${yearFormatter.format(fromDate)}`;
  }

  return `${dayFormatter.format(fromDate)} ${yearFormatter.format(fromDate)} – ${dayFormatter.format(toDate)} ${yearFormatter.format(toDate)}`;
};

export const PlannerPage: React.FC = () => {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const search = useSearch({ from: '/planner' }) as PlannerSearchState;

  const { startOfWeek, setStartOfWeek } = useStartOfWeekPreference();

  const range = React.useMemo(
    () => ensurePlannerRange(search, startOfWeek),
    [search, startOfWeek],
  );

  React.useEffect(() => {
    if (range.needsSync) {
      void navigate({
        to: '/planner',
        search: (current) =>
          mergePlannerSearch(
            parsePlannerSearch((current as Record<string, unknown>) ?? DEFAULT_SEARCH),
            { from_date: range.from, to_date: range.to },
          ),
        replace: true,
      });
    }
  }, [navigate, range.needsSync, range.from, range.to]);

  const updateSearch = React.useCallback(
    (updates: Partial<PlannerSearchState>) => {
      void navigate({
        to: '/planner',
        search: (current) =>
          mergePlannerSearch(
            parsePlannerSearch((current as Record<string, unknown>) ?? DEFAULT_SEARCH),
            updates,
          ),
        replace: true,
      });
    },
    [navigate],
  );

  const plannerData = usePlannerData({
    fromDate: range.from,
    toDate: range.to,
    language,
    unknownParticipantLabel: t('common.unknown'),
  });

  const addMealsMutation = useAddMeals();

  const shoppingQuery = useShoppingLatestListQuery();
  const cookidooSyncMutation = useSyncCookidooMutation();

  const isMobileLayout = useMobileLayout();
  const isDragEnabled = !isMobileLayout;

  const rangeLabel = React.useMemo(
    () => formatRangeLabel(language, range.from, range.to),
    [language, range.from, range.to],
  );

  const portionBadgeLabel = React.useCallback(
    (portion: string) => t('recipes.planner.meal.portionBadge', { portion }),
    [t],
  );

  const slotProgressLabel = React.useCallback(
    (planned: number, total: number) =>
      t('recipes.planner.grid.slotProgress', { planned, total }),
    [t],
  );

  const libraryListLabels = React.useMemo<RecipeTemplateListLabels>(
    () => ({
      searchPlaceholder: t('recipes.planner.library.searchPlaceholder'),
      searchAriaLabel: t('recipes.planner.library.searchAriaLabel'),
      searchDescription: t('recipes.planner.library.searchDescription'),
      clearSearch: t('recipes.planner.library.clearSearch'),
      filtersToggle: t('recipes.planner.library.filtersToggle'),
      filtersCount: (count: number) => t('recipes.planner.library.filtersCount', { count }),
      slotLabel: t('recipes.planner.library.slotLabel'),
      slotPlaceholder: t('recipes.planner.library.slotPlaceholder'),
      slotAnyLabel: t('recipes.planner.library.slotAny'),
      slotChip: (slot: string) => t('recipes.templates.list.controls.allowedSlot', { slot }),
      slotChipClear: t('recipes.templates.list.controls.clearSlot'),
      ingredientsLabel: t('recipes.planner.library.ingredientsLabel'),
      ingredientsPlaceholder: t('recipes.planner.library.ingredientsPlaceholder'),
      ingredientsSearchPlaceholder: t('recipes.planner.library.ingredientsSearchPlaceholder'),
      ingredientsEmpty: t('recipes.planner.library.ingredientsEmpty'),
      ingredientsNoMatch: t('recipes.planner.library.ingredientsNoMatch'),
      ingredientsClear: t('recipes.planner.library.ingredientsClear'),
      ingredientChipClear: t('recipes.planner.library.ingredientsClear'),
      sortLabel: t('recipes.templates.list.controls.sortLabel'),
      sortNameAsc: t('recipes.templates.list.controls.sortNameAsc'),
      sortLastEatenAsc: t('recipes.templates.list.controls.sortLastEatenAsc'),
    }),
    [t],
  );




  const handleOpenMiniSelector = React.useCallback(
    (template: EatingPlanRecipeTemplateViewOutput) => {
      void navigate({
        to: "/planner/meal/create",
        search: {
          step: "placement",
          templateId: template.templateId,
          from_date: null,
          to_date: null,
        },
      });
    },
    [navigate],
  );

  const handleAutoPlace = React.useCallback(
    (template: EatingPlanRecipeTemplateViewOutput) => {
      // Place directly in default cell (auto-placement without wizard)
      const users = plannerData.usersQuery.data ?? [];
      const defaultParticipants = users.map((user) => ({
        userId: user.id,
        portion: null, // Use default portion
      }));

      void addMealsMutation.mutateAsync({
        source: { templateId: template.templateId },
        placement: { type: "auto" },
        participants: defaultParticipants,
        defaultPortion: "1.00",
        linkInfo: {
          mode: "auto",
          start: range.from,
          end: range.to,
        },
      });
    },
    [addMealsMutation, range.from, range.to, plannerData.usersQuery.data],
  );

  const handlePreviewTemplate = React.useCallback(
    (template: EatingPlanRecipeTemplateViewOutput) => {
      void navigate({
        to: '/recipes/templates/$templateId',
        params: { templateId: template.templateId },
      });
    },
    [navigate],
  );

  const handlePreviousWeek = React.useCallback(() => {
    const base = parseIsoDate(range.from) ?? getTodayUtc();
    const start = getStartOfWeek(shiftDateByDays(base, -7), startOfWeek);
    const end = getEndOfWeek(start);
    updateSearch({ from_date: formatIsoDate(start), to_date: formatIsoDate(end) });
  }, [range.from, startOfWeek, updateSearch]);

  const handleNextWeek = React.useCallback(() => {
    const base = parseIsoDate(range.from) ?? getTodayUtc();
    const start = getStartOfWeek(shiftDateByDays(base, 7), startOfWeek);
    const end = getEndOfWeek(start);
    updateSearch({ from_date: formatIsoDate(start), to_date: formatIsoDate(end) });
  }, [range.from, startOfWeek, updateSearch]);

  const handleGoToToday = React.useCallback(() => {
    const today = getTodayUtc();
    const start = getStartOfWeek(today, startOfWeek);
    const end = getEndOfWeek(start);
    updateSearch({ from_date: formatIsoDate(start), to_date: formatIsoDate(end) });
  }, [startOfWeek, updateSearch]);

  const handlePlanShopping = React.useCallback(() => {
    void navigate({
      to: '/shopping/new',
      search: {
        from: range.from,
        to: range.to,
      },
    });
  }, [navigate, range.from, range.to]);

  const handleGoToShopping = React.useCallback(() => {
    void navigate({
      to: '/shopping',
    });
  }, [navigate]);

  const handleSyncCookidoo = React.useCallback(() => {
    cookidooSyncMutation.mutate(
      { startDate: range.from, endDate: range.to },
      {
        onSuccess: (result) => {
          if (result.syncedCount > 0) {
            toast.success(t('recipes.planner.header.cookidooSyncSuccess', { count: result.syncedCount }));
          } else if (result.alreadySyncedCount > 0) {
            toast.info(t('recipes.planner.header.cookidooAlreadySynced'));
          } else {
            toast.info(t('recipes.planner.header.cookidooNoRecipes'));
          }
          if (result.notFoundRecipes.length > 0) {
            toast.warning(t('recipes.planner.header.cookidooNotFound', { recipes: result.notFoundRecipes.join(', ') }));
          }
        },
        onError: () => {
          toast.error(t('recipes.planner.header.cookidooSyncError'));
        },
      }
    );
  }, [cookidooSyncMutation, range.from, range.to, t]);

  const shoppingAction: PageHeaderAction | null = React.useMemo(() => {
    // Don't show button while shopping query is loading
    if (shoppingQuery.isPending) {
      return null;
    }

    const shoppingDateRange = shoppingQuery.data?.dateRange;
    const buttonState = getShoppingButtonState(range.from, range.to, shoppingDateRange);

    if (buttonState === 'hidden') {
      return null;
    }

    if (buttonState === 'plan') {
      return {
        label: t('recipes.planner.header.planShopping'),
        onClick: handlePlanShopping,
        variant: 'default',
        icon: <ShoppingCart className="h-4 w-4" />,
        disabled: false,
      };
    }

    // buttonState === 'navigate'
    return {
      label: t('recipes.planner.header.goToShopping'),
      onClick: handleGoToShopping,
      variant: 'default',
      icon: <ShoppingCart className="h-4 w-4" />,
      disabled: false,
    };
  }, [
    shoppingQuery.isPending,
    shoppingQuery.data?.dateRange,
    range.from,
    range.to,
    t,
    handlePlanShopping,
    handleGoToShopping,
  ]);

  const cookidooAction: PageHeaderAction = React.useMemo(() => ({
    label: t('recipes.planner.header.syncCookidoo'),
    onClick: handleSyncCookidoo,
    variant: 'secondary' as const,
    icon: <ChefHat className="h-4 w-4" />,
    disabled: cookidooSyncMutation.isPending,
  }), [t, handleSyncCookidoo, cookidooSyncMutation.isPending]);

  const headerActions: PageHeaderAction[] = React.useMemo(() => {
    const actions: PageHeaderAction[] = [cookidooAction];
    if (shoppingAction) {
      actions.push(shoppingAction);
    }
    return actions;
  }, [cookidooAction, shoppingAction]);

  const handleStartOfWeekChange = React.useCallback(
    (value: StartOfWeek) => {
      setStartOfWeek(value);
      const base = parseIsoDate(range.from) ?? getTodayUtc();
      const start = getStartOfWeek(base, value);
      const end = getEndOfWeek(start);
      updateSearch({ from_date: formatIsoDate(start), to_date: formatIsoDate(end) });
    },
    [range.from, setStartOfWeek, updateSearch],
  );

  const handleAdHocDrop = React.useCallback(
    (cell: CellCoord, _options?: { shift?: boolean }) => {
      void navigate({
        to: "/planner/meal/create",
        search: {
          step: "recipe",
          date: cell.date,
          slotId: cell.slotId,
          from_date: null,
          to_date: null,
        },
      });
    },
    [navigate],
  );

  const handleTemplateDrop = React.useCallback(
    (cell: CellCoord, templateId: string, _options?: { shift?: boolean }) => {
      void navigate({
        to: "/planner/meal/create",
        search: {
          step: "portions",
          templateId,
          date: cell.date,
          slotId: cell.slotId,
          from_date: null,
          to_date: null,
        },
      });
    },
    [navigate],
  );


  const handleAdHocMiniSelector = React.useCallback(() => {
    void navigate({
      to: "/planner/meal/create",
      search: {
        step: "recipe",
        from_date: null,
        to_date: null,
      },
    });
  }, [navigate]);

  const handleAdHocAutoPlace = React.useCallback(
    () => {
      void navigate({
        to: "/planner/meal/create",
        search: {
          step: "recipe",
          autoPlace: true,
          from_date: null,
          to_date: null,
        },
      });
    },
    [navigate],
  );

  const isRefetching = plannerData.plannerQuery.isFetching && !plannerData.plannerQuery.isPending;

  return (
    <ModalStateProvider>
      <PlannerModalsProvider>
        <Page maxWidth="wide">
        <WeekHeader
          title={t('recipes.planner.header.title')}
          description={t('recipes.planner.header.description')}
          rangeLabel={rangeLabel}
          previousWeekLabel={t('recipes.planner.header.previousWeek')}
          nextWeekLabel={t('recipes.planner.header.nextWeek')}
          todayButtonLabel={t('recipes.planner.header.todayButton')}
          startOfWeekLabel={t('recipes.planner.header.startOfWeekLabel')}
          mondayLabel={t('recipes.planner.header.startOfWeekMonday')}
          sundayLabel={t('recipes.planner.header.startOfWeekSunday')}
          startOfWeek={startOfWeek}
          onChangeStartOfWeek={handleStartOfWeekChange}
          onGoToPreviousWeek={handlePreviousWeek}
          onGoToNextWeek={handleNextWeek}
          onGoToToday={handleGoToToday}
          isRefetching={isRefetching}
          refetchingLabel={t('recipes.planner.header.refetching')}
          headerActions={headerActions}
        />

        {plannerData.plannerQuery.isPending ? (
        <PlannerSkeleton />
      ) : plannerData.plannerQuery.isError ? (
        <PlannerErrorState
          title={t('recipes.planner.error.title')}
          description={t('recipes.planner.error.description')}
          retryLabel={t('recipes.planner.error.retry')}
          onRetry={() => {
            void plannerData.plannerQuery.refetch();
          }}
        />
      ) : !plannerData.viewModel ? (
        <PlannerEmptyState
          title={t('recipes.planner.empty.title')}
          description={t('recipes.planner.empty.description')}
        />
      ) : (
        <>
          <PlannerDnDLayer
            model={plannerData.viewModel}
            fromDate={range.from}
            toDate={range.to}
            isDragEnabled={isDragEnabled}
            users={plannerData.usersQuery.data ?? []}
            onAdHocDrop={handleAdHocDrop}
            onTemplateDrop={handleTemplateDrop}
          >
            <div className="flex-1 xl:max-w-400">
              <PlannerGrid
                model={plannerData.viewModel}
                users={plannerData.usersQuery.data ?? []}
                timeColumnLabel={t('recipes.planner.grid.timeColumn')}
                portionBadgeLabel={portionBadgeLabel}
                slotProgress={plannerData.viewModel.slotProgress}
                formatSlotProgressLabel={slotProgressLabel}
                isDragEnabled={isDragEnabled}
              />
            </div>
            <RecipeTemplateLibraryPanel
              title={t('recipes.planner.library.title')}
              description={t('recipes.planner.library.description')}
              miniSelectorLabel={t('recipes.planner.library.actions.miniSelector')}
              autoPlaceLabel={t('recipes.planner.library.actions.autoPlace')}
              previewLabel={t('recipes.planner.library.actions.preview')}
              mealSlots={plannerData.mealSlotsQuery.data ?? []}
              listLabels={libraryListLabels}
              enableDrag={isDragEnabled}
              onMiniSelector={handleOpenMiniSelector}
              onAutoPlace={(template) => {
                void handleAutoPlace(template);
              }}
              onPreview={handlePreviewTemplate}
              onAdHocMiniSelector={handleAdHocMiniSelector}
              onAdHocAutoPlace={() => {
                void handleAdHocAutoPlace();
              }}
            />
          </PlannerDnDLayer>

          {plannerData.viewModel && (
            <PlannerModals
              users={plannerData.usersQuery.data ?? []}
              days={plannerData.viewModel.days}
              slots={plannerData.viewModel.slots}
            />
          )}
        </>
        )}

      </Page>
      </PlannerModalsProvider>
    </ModalStateProvider>
  );
};
