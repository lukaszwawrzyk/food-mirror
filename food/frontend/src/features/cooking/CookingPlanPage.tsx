import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { addDays, format, startOfDay, type Locale } from 'date-fns';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';

import { getCookingPlanApiCookingPlanGet } from '../../api/gen/sdk.gen';
import type { CookingSessionView, CookingTaskViewOutput, MealSlot } from '../../api/gen/types.gen';
import { useTranslation } from '../../core/i18n';
import { Page, VStack, HStack } from '../../shared/components/layout';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../shared/components/ui/tabs';
import { Button, IconActionButton, Spinner } from '../../shared/components/ui';
import { Popover, PopoverContent, PopoverTrigger } from '../../shared/components/ui/popover';
import { Calendar } from '../../shared/components/ui/calendar';
import { StateCard, EmptyStateCard } from '../../shared/components/cards';
import { CookingSessionCard } from './components/CookingSessionCard';
import { useMealSlotsQuery } from '../recipes/shared/services/referenceData.queries';
import { useUnitTypes } from '../units';
import { useAllCategories } from '../product_categories';
import {
  useAbortCookingSession,
  useConfirmCookingSession,
  useCookingSessions,
  useStartCookingSession,
} from '../cooking_sessions/services/cookingSessions.queries';
import { StopCookingSessionDialog } from '../cooking_sessions';
import { useNavigate } from '@tanstack/react-router';

type CookingSessionVM = CookingTaskViewOutput & {
  slotTime: string | null;
};

const normalizeSession = (session: CookingTaskViewOutput, mealSlotsMap: Map<string, MealSlot>): CookingSessionVM => {
  const slotFromMap = mealSlotsMap.get(session.slotId);

  return {
    ...session,
    slotTime: slotFromMap?.timeOfDay ?? null,
  };
};

type TabDefinition = { id: string; label: string };

const filterSessionsBySlot = (sessions: CookingSessionVM[], slotId: string) => {
  return sessions.filter((session) => session.slotId === slotId);
};

const buildSessionKey = (cookDate: string, mealSlotId: string, recipeId: string) =>
  `${cookDate}|${mealSlotId}|${recipeId}`;

export const CookingPlanPage: React.FC = () => {
  const { t, dateFnsLocale } = useTranslation();
  const navigate = useNavigate({ from: '/cooking' });
  const [selectedDate, setSelectedDate] = React.useState<Date>(() => startOfDay(new Date()));
  const [selectedSlot, setSelectedSlot] = React.useState<string | null>(null);

  const dateParam = React.useMemo(() => format(selectedDate, 'yyyy-MM-dd'), [selectedDate]);
  const todayIso = React.useMemo(() => format(startOfDay(new Date()), 'yyyy-MM-dd'), []);

  const planQuery = useQuery<CookingTaskViewOutput[]>({
    queryKey: ['cooking-plan', dateParam],
    queryFn: async () => {
      const { data } = await getCookingPlanApiCookingPlanGet({
        query: { from_date: dateParam, to_date: dateParam },
        throwOnError: true,
      });
      return data ?? [];
    },
  });

  const cookingSessionsQuery = useCookingSessions({
    dateFrom: dateParam,
    dateTo: dateParam,
    page: 1,
    pageSize: 100,
  });

  const startCookingSession = useStartCookingSession();
  const confirmCookingSession = useConfirmCookingSession();
  const abortCookingSession = useAbortCookingSession();

  const mealSlotsQuery = useMealSlotsQuery();
  const unitTypesQuery = useUnitTypes();
  const categoriesQuery = useAllCategories();

  const mealSlotsMap = React.useMemo(
    () =>
      new Map<string, MealSlot>(
        (mealSlotsQuery.data ?? []).map((slot) => [slot.id, slot])
      ),
    [mealSlotsQuery.data]
  );

  const sessions = React.useMemo(
    () => planQuery.data ?? [],
    [planQuery.data]
  );
  const sessionVMs = React.useMemo(
    () => sessions.map((session) => normalizeSession(session, mealSlotsMap)),
    [sessions, mealSlotsMap]
  );

  const sessionIndex = React.useMemo(() => {
    const map = new Map<string, CookingSessionView>();
    (cookingSessionsQuery.data?.items ?? []).forEach((item) => {
      const recipeId = item.recipe?.id;
      if (!recipeId) return;
      map.set(buildSessionKey(item.cookDate, item.mealSlotId, recipeId), item);
    });
    return map;
  }, [cookingSessionsQuery.data]);

  const [stopTarget, setStopTarget] = React.useState<{
    session: CookingSessionView;
    portion: number | null;
  } | null>(null);
  const [activeActionKey, setActiveActionKey] = React.useState<string | null>(null);

  const isMutating =
    startCookingSession.isPending ||
    confirmCookingSession.isPending ||
    abortCookingSession.isPending;

  const tabs = React.useMemo<TabDefinition[]>(() => {
    const slots = mealSlotsQuery.data ?? [];
    return slots.map((slot) => ({
      id: slot.id,
      label: slot.name,
    }));
  }, [mealSlotsQuery.data]);

  React.useEffect(() => {
    const slots = mealSlotsQuery.data ?? [];
    if (slots.length === 0) {
      return;
    }

    const pickClosestSlot = () => {
      const now = new Date();
      const targetDateIso = format(selectedDate, 'yyyy-MM-dd');
      if (targetDateIso !== todayIso) {
        return slots[0]?.id;
      }

      const withDistances = slots.map((slot) => {
        const [hours, minutes, seconds] = (slot.timeOfDay ?? '00:00:00').split(':').map(Number);
        const slotDate = new Date(selectedDate);
        slotDate.setHours(hours || 0, minutes || 0, seconds || 0, 0);
        return {
          id: slot.id,
          distance: Math.abs(slotDate.getTime() - now.getTime()),
        };
      });

      withDistances.sort((a, b) => a.distance - b.distance);
      return withDistances[0]?.id ?? slots[0]?.id;
    };

    const nextSlot = selectedSlot && slots.some((slot) => slot.id === selectedSlot)
      ? selectedSlot
      : pickClosestSlot();

    if (nextSlot && nextSlot !== selectedSlot) {
      setSelectedSlot(nextSlot);
    }
  }, [mealSlotsQuery.data, selectedDate, selectedSlot, todayIso]);

  const handleStartCooking = React.useCallback(
    async (task: CookingSessionVM, portion: number) => {
      const key = buildSessionKey(task.cookDate, task.slotId, task.recipe.id);
      setActiveActionKey(key);
      try {
        await startCookingSession.mutateAsync({
          coords: {
            cookDate: task.cookDate,
            mealSlotId: task.slotId,
            recipeId: task.recipe.id,
          },
          portions: portion,
        });
        toast.success(t('cooking.sessions.toasts.started'));
      } finally {
        setActiveActionKey(null);
      }
    },
    [startCookingSession, t]
  );

  const handleStopCooking = React.useCallback(
    (cookingSession: CookingSessionView, portion: number) => {
      setStopTarget({ session: cookingSession, portion });
    },
    []
  );

  const handleConfirmStop = React.useCallback(
    async (data: { portions?: number | null; durationOverrideSec?: number | null }) => {
      if (!stopTarget) return;
      const recipeId = stopTarget.session.recipe?.id;
      const actionKey = recipeId
        ? buildSessionKey(stopTarget.session.cookDate, stopTarget.session.mealSlotId, recipeId)
        : stopTarget.session.id;
      setActiveActionKey(actionKey);
      try {
        await confirmCookingSession.mutateAsync({
          sessionId: stopTarget.session.id,
          endedAt: new Date().toISOString(),
          durationOverrideSec: data.durationOverrideSec ?? undefined,
          portions: data.portions ?? undefined,
        });
        toast.success(t('cooking.sessions.toasts.confirmed'));
        setStopTarget(null);
      } finally {
        setActiveActionKey(null);
      }
    },
    [confirmCookingSession, stopTarget, t]
  );

  const handleAbort = React.useCallback(async () => {
    if (!stopTarget) return;
    const recipeId = stopTarget.session.recipe?.id;
    const actionKey = recipeId
      ? buildSessionKey(stopTarget.session.cookDate, stopTarget.session.mealSlotId, recipeId)
      : stopTarget.session.id;
    setActiveActionKey(actionKey);
    try {
      await abortCookingSession.mutateAsync({ sessionId: stopTarget.session.id });
      toast.success(t('cooking.sessions.toasts.aborted'));
      setStopTarget(null);
    } finally {
      setActiveActionKey(null);
    }
  }, [abortCookingSession, stopTarget, t]);

  const handleDeleteCooking = React.useCallback(
    async (session: CookingSessionView) => {
      const recipeId = session.recipe?.id;
      const actionKey = recipeId
        ? buildSessionKey(session.cookDate, session.mealSlotId, recipeId)
        : session.id;
      setActiveActionKey(actionKey);
      try {
        await abortCookingSession.mutateAsync({ sessionId: session.id });
        toast.success(t('cooking.sessions.toasts.aborted'));
      } finally {
        setActiveActionKey(null);
      }
    },
    [abortCookingSession, t]
  );

  const handleChangeDate = React.useCallback((next: Date) => {
    setSelectedDate(startOfDay(next));
  }, []);

  const renderSessions = React.useCallback(
    (slotId: string) => {
      const tabSessions = filterSessionsBySlot(sessionVMs, slotId);
      if (tabSessions.length === 0) {
        return (
          <EmptyStateCard>
            <VStack gap={2} className="text-center">
              <p className="text-base font-semibold text-foreground">
                {t('cooking.plan.states.emptyTitle')}
              </p>
              <p className="text-sm text-muted-foreground">
                {t('cooking.plan.states.emptyDescription')}
              </p>
            </VStack>
          </EmptyStateCard>
        );
      }

      return (
        <VStack gap={4}>
          {tabSessions.map((session) => (
            <CookingSessionCard
              key={`${session.cookDate}-${session.recipe.id}-${session.slotId}`}
              cookingSession={sessionIndex.get(
                buildSessionKey(session.cookDate, session.slotId, session.recipe.id)
              )}
              session={session}
              unitTypes={unitTypesQuery.data ?? []}
              categories={categoriesQuery.categories ?? []}
              onStart={(portion) => handleStartCooking(session, portion)}
              onStop={(persisted, portion) => handleStopCooking(persisted, portion)}
              onDelete={(persisted) => handleDeleteCooking(persisted)}
              isActionPending={
                isMutating ||
                activeActionKey === buildSessionKey(session.cookDate, session.slotId, session.recipe.id)
              }
            />
          ))}
        </VStack>
      );
    },
    [
      sessionVMs,
      t,
      unitTypesQuery.data,
      categoriesQuery.categories,
      sessionIndex,
      handleStartCooking,
      handleStopCooking,
      isMutating,
      activeActionKey,
    ]
  );

  return (
    <Page>
      <PageHeader
        title={t('cooking.plan.title')}
        description={t('cooking.plan.description')}
        leadingContent={
          <Button variant="secondary" onClick={() => navigate({ to: '/cooking/sessions' })}>
            {t('navigation.cookingSessions')}
          </Button>
        }
      />

      <VStack gap={4}>
        <DaySelector
          date={selectedDate}
          locale={dateFnsLocale}
          onChange={handleChangeDate}
          label={t('cooking.plan.daySelector.label')}
          previousLabel={t('cooking.plan.daySelector.previous')}
          nextLabel={t('cooking.plan.daySelector.next')}
          todayLabel={t('cooking.plan.daySelector.today')}
          openCalendarLabel={t('cooking.plan.daySelector.openCalendar')}
        />

        {planQuery.isPending ? (
          <StateCard
            title={t('cooking.plan.states.loading')}
            icon={<Spinner className="h-5 w-5 text-muted-foreground" />}
          />
        ) : planQuery.isError ? (
          <StateCard
            title={t('cooking.plan.states.errorTitle')}
            description={t('cooking.plan.states.errorDescription')}
          />
        ) : (
          <Tabs value={selectedSlot ?? undefined} onValueChange={setSelectedSlot}>
            <TabsList className="w-full flex-wrap gap-2 overflow-visible bg-muted/60 rounded-lg p-1">
              {tabs.map((tab) => (
                <TabsTrigger key={tab.id} value={tab.id} className="whitespace-nowrap px-3">
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {tabs.map((tab) => (
              <TabsContent key={tab.id} value={tab.id} className="mt-4">
                {renderSessions(tab.id)}
              </TabsContent>
            ))}
          </Tabs>
        )}
      </VStack>

      {stopTarget ? (
        <StopCookingSessionDialog
          open={Boolean(stopTarget)}
          onOpenChange={(open) => {
            if (!open) setStopTarget(null);
          }}
          session={stopTarget.session}
          defaultPortions={stopTarget.portion}
          onConfirm={handleConfirmStop}
          onAbort={handleAbort}
          isConfirming={confirmCookingSession.isPending}
          isAborting={abortCookingSession.isPending}
        />
      ) : null}
    </Page>
  );
};

interface DaySelectorProps {
  date: Date;
  locale: Locale;
  onChange: (date: Date) => void;
  label: string;
  previousLabel: string;
  nextLabel: string;
  todayLabel: string;
  openCalendarLabel: string;
}

const DaySelector: React.FC<DaySelectorProps> = ({
  date,
  locale,
  onChange,
  label,
  previousLabel,
  nextLabel,
  todayLabel,
  openCalendarLabel,
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const formattedDate = React.useMemo(
    () => format(date, 'PPP', { locale }),
    [date, locale]
  );
  const weekdayLabel = React.useMemo(
    () => format(date, 'EEEE', { locale }),
    [date, locale]
  );

  const handleSelectDate = React.useCallback(
    (next: Date | undefined) => {
      if (!next) return;
      onChange(startOfDay(next));
      setIsOpen(false);
    },
    [onChange]
  );

  return (
    <div className="rounded-lg border bg-card p-3">
      <HStack className="items-center justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </p>
          <p className="text-lg font-semibold text-foreground">{weekdayLabel}</p>
        </div>

        <HStack className="items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            className="font-semibold"
            onClick={() => onChange(startOfDay(new Date()))}
          >
            {todayLabel}
          </Button>

          <IconActionButton
            variant="outline"
            onClick={() => onChange(addDays(date, -1))}
            aria-label={previousLabel}
            iconSize="xl"
          >
            <ChevronLeft className="h-4 w-4" />
          </IconActionButton>

          <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="min-w-[200px] justify-start gap-2 text-sm"
                aria-label={openCalendarLabel}
              >
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
                <span className="truncate">{formattedDate}</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="p-0" align="end">
              <Calendar
                mode="single"
                selected={date}
                onSelect={handleSelectDate}
                autoFocus
                locale={locale}
              />
            </PopoverContent>
          </Popover>

          <IconActionButton
            variant="outline"
            onClick={() => onChange(addDays(date, 1))}
            aria-label={nextLabel}
            iconSize="xl"
          >
            <ChevronRight className="h-4 w-4" />
          </IconActionButton>
        </HStack>
      </HStack>
    </div>
  );
};
