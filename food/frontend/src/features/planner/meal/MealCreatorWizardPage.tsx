import React from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';

import { Page } from '../../../shared/components/layout/Page';
import { PageHeader, type PageHeaderAction } from '../../../shared/components/layout/PageHeader';
import { Tabs, TabsList, TabsTrigger } from '../../../shared/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '../../../shared/components/ui/card';
import { useTranslation } from '../../../core/i18n';
import { useMutationExecutor } from '../../../shared/errors/useMutationExecutor';
import { usePlannerData } from '../view/hooks/usePlannerData';
import { useAddMeals } from '../view/hooks/useAddMeals';
import { useUsersQuery } from '../../recipes/shared/services/referenceData.queries';
import { getStartOfWeek, getEndOfWeek, formatIsoDate } from '../../../shared/utils/date.utils';
import { useStartOfWeekPreference } from '../view/hooks/useStartOfWeekPreference';
import type { WizardStep, WizardState, MealCreatorSearchParams } from './types';
import type {
  RecipeSourceFromTemplate,
  RecipeSourceAdHoc,
  ParticipantPortion,
  CellCoord,
} from '../../../api/gen/types.gen';
import { RecipeEditorView } from './components/RecipeEditorView';
import { PortionsEditorView } from './components/PortionsEditorView';
import { PlacementSelectorView } from './components/PlacementSelectorView';
import type { RecipeFormValues } from '../../recipes/shared/utils/recipeForm.utils';

export const MealCreatorWizardPage: React.FC = () => {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const execute = useMutationExecutor();
  const search = useSearch({ strict: false }) as MealCreatorSearchParams;

  // Determine initial step from URL or default to 'recipe'
  const initialStep: WizardStep = search.step ?? 'recipe';

  // Get current week range for planner data
  const { startOfWeek } = useStartOfWeekPreference();
  const today = React.useMemo(() => new Date(), []);
  const fromDate = React.useMemo(() => getStartOfWeek(today, startOfWeek), [today, startOfWeek]);
  const toDate = React.useMemo(() => getEndOfWeek(fromDate), [fromDate]);

  // Load planner data and users
  const plannerData = usePlannerData({
    fromDate: formatIsoDate(fromDate),
    toDate: formatIsoDate(toDate),
    language,
    unknownParticipantLabel: t('common.unknown'),
  });
  const usersQuery = useUsersQuery();

  // Add meals mutation
  const addMealsMutation = useAddMeals();

  const [currentStep, setCurrentStep] = React.useState<WizardStep>(initialStep);
  const [wizardState, setWizardState] = React.useState<WizardState>({
    recipeSource: search.templateId ? { templateId: search.templateId } : null,
    recipeValid: search.templateId ? true : false, // Templates are always valid since they have names
    recipeFormData: null,
    participants: [],
    defaultPortion: '1.00',
    selectedCells: search.date && search.slotId ? [{ date: search.date, slotId: search.slotId }] : [],
    autoPlaceEnabled: search.autoPlace ?? false,
  });

  // Initialize default participants when users are loaded
  React.useEffect(() => {
    if (usersQuery.data && usersQuery.data.length > 0 && wizardState.participants.length === 0) {
      const defaultParticipants: ParticipantPortion[] = usersQuery.data.map((user) => ({
        userId: user.id,
        portion: null, // Use default portion
      }));
      setWizardState((prev) => ({ ...prev, participants: defaultParticipants }));
    }
  }, [usersQuery.data, wizardState.participants.length]);

  // Navigation handlers
  const goToStep = React.useCallback(
    (step: WizardStep) => {
      setCurrentStep(step);
      void navigate({
        to: '/planner/meal/create',
        replace: true,
        search: (prev) => ({
          step,
          templateId: prev.templateId,
          date: prev.date,
          slotId: prev.slotId,
          autoPlace: prev.autoPlace,
          from_date: prev.from_date ?? null,
          to_date: prev.to_date ?? null,
        }),
      });
    },
    [navigate],
  );

  const handleNext = React.useCallback(() => {
    const steps: WizardStep[] = ['recipe', 'portions', 'placement'];
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex < steps.length - 1) {
      goToStep(steps[currentIndex + 1]);
    }
  }, [currentStep, goToStep]);

  const handleBack = React.useCallback(() => {
    const steps: WizardStep[] = ['recipe', 'portions', 'placement'];
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex > 0) {
      goToStep(steps[currentIndex - 1]);
    }
  }, [currentStep, goToStep]);

  const handleCancel = React.useCallback(() => {
    // Navigate back to planner
    void navigate({ to: '/planner', search: { from_date: null, to_date: null } });
  }, [navigate]);

  const handleSubmit = React.useCallback(async () => {
    if (!wizardState.recipeSource) return;

    const placement = wizardState.autoPlaceEnabled
      ? { type: "auto" as const }
      : { type: "cells" as const, cells: wizardState.selectedCells };

    const result = await execute(
      addMealsMutation.mutateAsync,
      {
        source: wizardState.recipeSource,
        participants: wizardState.participants,
        placement,
        defaultPortion: wizardState.defaultPortion,
        linkInfo: {
          mode: "auto",
          start: formatIsoDate(fromDate),
          end: formatIsoDate(toDate),
        },
      },
      {
        successToast: t('recipes.planner.wizard.messages.mealAdded'),
      }
    );

    if (result !== undefined) {
      void navigate({ to: "/planner", search: { from_date: null, to_date: null } });
    }
  }, [wizardState, addMealsMutation, fromDate, toDate, navigate, t, execute]);

  // Validation logic
  const isRecipeStepValid = wizardState.recipeValid;
  const isPlacementStepValid = wizardState.autoPlaceEnabled || wizardState.selectedCells.length > 0;


  const primaryButtonConfig = React.useMemo(() => {
    // If user is currently in the step that has validation issues, show "Add Meal" but disabled
    if (currentStep === 'recipe' && !isRecipeStepValid) {
      return {
        label: t('recipes.planner.wizard.actions.addMeal'),
        action: 'disabled' as const,
      };
    }
    if (currentStep === 'placement' && !isPlacementStepValid) {
      return {
        label: t('recipes.planner.wizard.actions.addMeal'),
        action: 'disabled' as const,
      };
    }

    // If user is not in the problematic step, guide them there
    if (!isRecipeStepValid) {
      return {
        label: t('recipes.planner.wizard.actions.specifyRecipe'),
        action: 'navigate-recipe' as const,
      };
    }
    if (!isPlacementStepValid) {
      return {
        label: t('recipes.planner.wizard.actions.selectPlacement'),
        action: 'navigate-placement' as const,
      };
    }

    // All required steps are valid, ready to submit
    return {
      label: t('recipes.planner.wizard.actions.addMeal'),
      action: 'submit' as const,
    };
  }, [currentStep, isRecipeStepValid, isPlacementStepValid, t]);

  const handlePrimaryClick = React.useCallback(() => {
    if (primaryButtonConfig.action === 'disabled') {
      return; // Do nothing, button is disabled
    }
    if (primaryButtonConfig.action === 'navigate-recipe') {
      goToStep('recipe');
    } else if (primaryButtonConfig.action === 'navigate-placement') {
      goToStep('placement');
    } else if (primaryButtonConfig.action === 'submit') {
      void handleSubmit();
    }
  }, [primaryButtonConfig.action, goToStep, handleSubmit]);

  // Create actions array for PageHeader
  const pageActions: PageHeaderAction[] = React.useMemo(() => {
    const actions: PageHeaderAction[] = [];

    // Back button (only when not on first step)
    if (currentStep !== 'recipe') {
      actions.push({
        label: t('recipes.planner.wizard.actions.back'),
        onClick: handleBack,
        variant: 'secondary' as const,
      });
    }

    // Next button (only when not on last step)
    if (currentStep !== 'placement') {
      actions.push({
        label: t('recipes.planner.wizard.actions.next'),
        onClick: handleNext,
        variant: 'secondary' as const,
      });
    }

    // Primary action (dynamic label and behavior)
    actions.push({
      label: addMealsMutation.isPending ? t('recipes.planner.wizard.actions.addMealPending') : primaryButtonConfig.label,
      onClick: handlePrimaryClick,
      variant: 'default' as const,
      disabled: addMealsMutation.isPending || primaryButtonConfig.action === 'disabled',
    });

    return actions;
  }, [
    currentStep,
    primaryButtonConfig.label,
    primaryButtonConfig.action,
    addMealsMutation.isPending,
    handleBack,
    handleNext,
    handlePrimaryClick,
    t
  ]);

  // Stable callbacks for state updates
  const handleRecipeValidationChange = React.useCallback((valid: boolean) => {
    setWizardState((prev) => ({ ...prev, recipeValid: valid }));
  }, []);

  const handleRecipeChange = React.useCallback((source: RecipeSourceFromTemplate | RecipeSourceAdHoc) => {
    setWizardState((prev) => ({ ...prev, recipeSource: source }));
  }, []);

  const handleRecipeFormDataChange = React.useCallback((formData: RecipeFormValues) => {
    setWizardState((prev) => ({ ...prev, recipeFormData: formData }));
  }, []);

  const handlePortionsChange = React.useCallback((participants: ParticipantPortion[], defaultPortion: string) => {
    setWizardState((prev) => ({ ...prev, participants, defaultPortion }));
  }, []);

  const handleCellsChange = React.useCallback((cells: CellCoord[]) => {
    setWizardState((prev) => ({ ...prev, selectedCells: cells }));
  }, []);

  const handleAutoPlaceChange = React.useCallback((enabled: boolean) => {
    setWizardState((prev) => ({ ...prev, autoPlaceEnabled: enabled }));
  }, []);

  // Render step content
  const renderStepContent = React.useCallback(() => {
    if (!plannerData.viewModel || !usersQuery.data) {
      return <div>Loading...</div>;
    }

    switch (currentStep) {
      case 'recipe':
        return (
          <RecipeEditorView
            mode={search.templateId ? 'fromTemplate' : 'adHoc'}
            formMode={search.templateId ? 'edit' : 'create'}
            templateId={search.templateId}
            initialData={wizardState.recipeFormData ?? undefined}
            onValidationChange={handleRecipeValidationChange}
            onChange={handleRecipeChange}
            onFormDataChange={handleRecipeFormDataChange}
            showImage={false}
            showCookidooName={false}
            cardTitle={t('recipes.planner.wizard.recipeCardTitle')}
          />
        );
      case 'portions':
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold">
                {t('recipes.planner.wizard.steps.portions')}
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                {t('recipes.planner.editor.portions.description', { defaultPortion: wizardState.defaultPortion })}
              </p>
            </CardHeader>
            <CardContent>
              <PortionsEditorView
                users={usersQuery.data}
                initialParticipants={wizardState.participants}
                defaultPortion={wizardState.defaultPortion}
                onChange={handlePortionsChange}
              />
            </CardContent>
          </Card>
        );
      case 'placement':
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold">
                {t('recipes.planner.wizard.steps.placement')}
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                {t('recipes.planner.wizard.placement.selectCellsHint')}
              </p>
            </CardHeader>
            <CardContent>
              <PlacementSelectorView
                days={plannerData.viewModel.days}
                slots={plannerData.viewModel.slots}
                selectedCells={wizardState.selectedCells}
                autoPlaceEnabled={wizardState.autoPlaceEnabled}
                onCellsChange={handleCellsChange}
                onAutoPlaceChange={handleAutoPlaceChange}
              />
            </CardContent>
          </Card>
        );
      default:
        return null;
    }
  }, [
    currentStep,
    plannerData.viewModel,
    usersQuery.data,
    search.templateId,
    wizardState.recipeFormData,
    wizardState.participants,
    wizardState.defaultPortion,
    wizardState.selectedCells,
    wizardState.autoPlaceEnabled,
    handleRecipeValidationChange,
    handleRecipeChange,
    handleRecipeFormDataChange,
    handlePortionsChange,
    handleCellsChange,
    handleAutoPlaceChange,
    t,
  ]);

  return (
    <Page>
      <PageHeader
        title={t('recipes.planner.wizard.title')}
        onBackClick={handleCancel}
        actions={pageActions}
      />

      {/* Step tabs */}
      <Tabs value={currentStep} onValueChange={(value) => goToStep(value as WizardStep)}>
        <TabsList className="w-full">
          <TabsTrigger value="recipe" className="flex-1">{t('recipes.planner.wizard.steps.recipe')}</TabsTrigger>
          <TabsTrigger value="portions" className="flex-1">{t('recipes.planner.wizard.steps.portions')}</TabsTrigger>
          <TabsTrigger value="placement" className="flex-1">{t('recipes.planner.wizard.steps.placement')}</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Step content */}
      <div className="min-h-[400px]">
        {renderStepContent()}
      </div>
    </Page>
  );
};
