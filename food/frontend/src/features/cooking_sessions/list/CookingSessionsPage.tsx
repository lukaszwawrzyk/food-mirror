import React from "react";

import type { CookingSessionView } from "../../../api/gen/types.gen";
import { useTranslation } from "../../../core/i18n";
import { Page, VStack, Grid } from "../../../shared/components/layout";
import { PageHeader } from "../../../shared/components/layout/PageHeader";
import { StateCard, EmptyStateCard, ListItemCard } from "../../../shared/components/cards";
import { Input } from "../../../shared/components/ui/input";
import { Label } from "../../../shared/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../shared/components/ui/select";
import { Spinner } from "../../../shared/components/ui/spinner";
import { useMealSlotsQuery } from "../../recipes/shared/services/referenceData.queries";
import { StopCookingSessionDialog } from "../shared/components/StopCookingSessionDialog";
import { CookingSessionListItem } from "./components/CookingSessionListItem";
import {
  useAbortCookingSession,
  useConfirmCookingSession,
  useCookingSessions,
} from "../services/cookingSessions.queries";
import { parseDecimalInput } from "../../units";
import { toast } from "sonner";
import { useDebouncedValue } from "../../../shared/hooks/useDebouncedValue";
import { useQuery } from "@tanstack/react-query";
import { searchRecipeTemplates } from "../../recipes/templates/services/templates.api";
import type { RecipeTemplateListItemViewOutput } from "../../../api/gen/types.gen";
import { Button } from "../../../shared/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../../../shared/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../../../shared/components/ui/command";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { cn } from "../../../shared/utils/cn.utils";

const DEFAULT_PAGE_SIZE = 50;

export const CookingSessionsPage: React.FC = () => {
  const { t } = useTranslation();
  const [filters, setFilters] = React.useState({
    dateFrom: "",
    dateTo: "",
    mealSlotId: "all",
    recipeTemplateId: "",
    recipeTemplateName: "",
  });

  const mealSlotsQuery = useMealSlotsQuery();

  const queryParams = React.useMemo(
    () => ({
      dateFrom: filters.dateFrom || undefined,
      dateTo: filters.dateTo || undefined,
      mealSlotId: filters.mealSlotId === "all" ? undefined : filters.mealSlotId || undefined,
      recipeTemplateId: filters.recipeTemplateId || undefined,
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
    }),
    [filters]
  );

  const sessionsQuery = useCookingSessions(queryParams);

  const confirmSession = useConfirmCookingSession();
  const abortSession = useAbortCookingSession();

  const mealSlotNames = React.useMemo(() => {
    const map = new Map<string, string>();
    (mealSlotsQuery.data ?? []).forEach((slot) => map.set(slot.id, slot.name));
    return map;
  }, [mealSlotsQuery.data]);

  const [stopTarget, setStopTarget] = React.useState<CookingSessionView | null>(null);

  const handleStopConfirm = async (data: {
    portions?: number | null;
    durationOverrideSec?: number | null;
  }) => {
    if (!stopTarget) return;
    const endedAt = stopTarget.inProgress ? new Date().toISOString() : stopTarget.endedAt ?? new Date().toISOString();
    await confirmSession.mutateAsync({
      sessionId: stopTarget.id,
      endedAt,
      durationOverrideSec: data.durationOverrideSec ?? undefined,
      portions: data.portions ?? undefined,
    });
    toast.success(t("cooking.sessions.toasts.confirmed"));
    setStopTarget(null);
  };

  const handleAbort = async (target?: CookingSessionView) => {
    const session = target ?? stopTarget;
    if (!session) return;
    await abortSession.mutateAsync({ sessionId: session.id });
    toast.success(t("cooking.sessions.toasts.aborted"));
    if (!target) {
      setStopTarget(null);
    }
  };

  const handleEdit = (session: CookingSessionView) => {
    setStopTarget(session);
  };

  const isMutating = confirmSession.isPending || abortSession.isPending;

  const [templateSearch, setTemplateSearch] = React.useState("");
  const debouncedTemplateSearch = useDebouncedValue(templateSearch, { delay: 300 });
  const [isTemplateOpen, setIsTemplateOpen] = React.useState(false);

  const templatesQuery = useQuery({
    queryKey: ["recipe-templates-search", debouncedTemplateSearch],
    queryFn: async () =>
      searchRecipeTemplates({
        page: 1,
        pageSize: 20,
        text: debouncedTemplateSearch || undefined,
      }),
    enabled: isTemplateOpen,
    staleTime: 30_000,
  });

  const templateOptions = templatesQuery.data?.items ?? [];

  const handleTemplateSelect = (template: RecipeTemplateListItemViewOutput) => {
    setFilters((prev) => ({
      ...prev,
      recipeTemplateId: template.templateId,
      recipeTemplateName: template.name,
    }));
    setIsTemplateOpen(false);
  };

  const handleTemplateClear = () => {
    setFilters((prev) => ({
      ...prev,
      recipeTemplateId: "",
      recipeTemplateName: "",
    }));
    setIsTemplateOpen(false);
    setTemplateSearch("");
  };

  const renderContent = () => {
    if (sessionsQuery.isPending) {
      return (
        <StateCard
          title={t("cooking.sessions.states.loading")}
          icon={<Spinner className="h-5 w-5 text-muted-foreground" />}
        />
      );
    }

    if (sessionsQuery.isError) {
      return (
        <StateCard
          title={t("cooking.sessions.states.errorTitle")}
          description={t("cooking.sessions.states.errorDescription")}
        />
      );
    }

    const sessions = sessionsQuery.data?.items ?? [];
    if (sessions.length === 0) {
      return (
        <EmptyStateCard>
          {t("cooking.sessions.states.empty")}
        </EmptyStateCard>
      );
    }

    return (
      <VStack gap={4}>
        {sessions.map((session) => (
          <CookingSessionListItem
            key={session.id}
            session={session}
            mealSlotName={mealSlotNames.get(session.mealSlotId) ?? undefined}
            onStop={setStopTarget}
            onEdit={handleEdit}
            onDelete={(s) => handleAbort(s)}
            isBusy={isMutating}
          />
        ))}
      </VStack>
    );
  };

  return (
    <Page>
      <PageHeader
        title={t("cooking.sessions.page.title")}
        description={t("cooking.sessions.page.description")}
      />

      <VStack gap={4}>
        <ListItemCard className="p-4 sm:p-5">
          <Grid className="w-full grid-cols-1 md:grid-cols-2 xl:grid-cols-4">
            <VStack gap={2}>
              <Label htmlFor="sessions-from">
                {t("cooking.sessions.filters.from")}
              </Label>
              <Input
                id="sessions-from"
                type="date"
                value={filters.dateFrom}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, dateFrom: event.target.value }))
                }
              />
            </VStack>

            <VStack gap={2}>
              <Label htmlFor="sessions-to">
                {t("cooking.sessions.filters.to")}
              </Label>
              <Input
                id="sessions-to"
                type="date"
                value={filters.dateTo}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, dateTo: event.target.value }))
                }
              />
            </VStack>

            <VStack gap={2}>
              <Label htmlFor="sessions-meal-slot">
                {t("cooking.sessions.filters.mealSlot")}
              </Label>
              <Select
                value={filters.mealSlotId ?? "all"}
                onValueChange={(value) =>
                  setFilters((prev) => ({ ...prev, mealSlotId: value }))
                }
              >
                <SelectTrigger id="sessions-meal-slot" className="w-full">
                  <SelectValue
                    placeholder={t("cooking.sessions.filters.mealSlotPlaceholder")}
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("cooking.sessions.filters.anySlot")}</SelectItem>
                  {(mealSlotsQuery.data ?? []).map((slot) => (
                    <SelectItem key={slot.id} value={slot.id}>
                      {slot.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </VStack>

            <VStack gap={2}>
              <Label htmlFor="sessions-template">
                {t("cooking.sessions.filters.template")}
              </Label>
              <Popover open={isTemplateOpen} onOpenChange={setIsTemplateOpen}>
                <PopoverTrigger asChild>
                  <Button
                    id="sessions-template"
                    type="button"
                    variant="outline"
                    className="w-full justify-between"
                  >
                    <span
                      className={cn(
                        "truncate text-left",
                        !filters.recipeTemplateId && "text-muted-foreground"
                      )}
                    >
                      {filters.recipeTemplateName ||
                        t("cooking.sessions.filters.templatePlaceholder")}
                    </span>
                    {templatesQuery.isFetching ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[320px] p-0" align="start">
                  <Command shouldFilter={false}>
                    <CommandInput
                      value={templateSearch}
                      onValueChange={setTemplateSearch}
                      placeholder={t("cooking.sessions.filters.templateSearchPlaceholder")}
                    />
                    <CommandList>
                      <CommandEmpty>
                        {templateOptions.length === 0
                          ? t("cooking.sessions.filters.templateEmpty")
                          : t("cooking.sessions.filters.templateNoMatch")}
                      </CommandEmpty>
                      {filters.recipeTemplateId ? (
                        <CommandGroup>
                          <CommandItem
                            value="clear-template"
                            onSelect={handleTemplateClear}
                          >
                            {t("cooking.sessions.filters.templateClear")}
                          </CommandItem>
                        </CommandGroup>
                      ) : null}
                      <CommandGroup>
                        {templateOptions.map((option) => (
                          <CommandItem
                            key={option.templateId}
                            value={option.templateId}
                            onSelect={() => handleTemplateSelect(option)}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                filters.recipeTemplateId === option.templateId
                                  ? "opacity-100"
                                  : "opacity-0"
                              )}
                            />
                            <span className="truncate">{option.name}</span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </VStack>
          </Grid>
        </ListItemCard>

        {renderContent()}
      </VStack>

      {stopTarget ? (
        <StopCookingSessionDialog
          open={Boolean(stopTarget)}
          onOpenChange={(open) => {
            if (!open) setStopTarget(null);
          }}
          session={stopTarget}
          defaultPortions={parseDecimalInput(stopTarget.portions ?? "")}
          onConfirm={handleStopConfirm}
          onAbort={handleAbort}
          isConfirming={confirmSession.isPending}
          isAborting={abortSession.isPending}
        />
      ) : null}
    </Page>
  );
};


