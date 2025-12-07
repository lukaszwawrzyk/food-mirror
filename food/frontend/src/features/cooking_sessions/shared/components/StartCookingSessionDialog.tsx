import React from "react";
import { format, startOfDay } from "date-fns";

import { getCookingPlanApiCookingPlanGet } from "../../../../api/gen/sdk.gen";
import type {
  CookingTaskViewOutput,
  StartCookingSessionRequest,
} from "../../../../api/gen/types.gen";
import { useTranslation } from "../../../../core/i18n";
import { useMealSlotsQuery } from "../../../recipes/shared/services/referenceData.queries";
import { Button } from "../../../../shared/components/ui/button";
import { Label } from "../../../../shared/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../../shared/components/ui/dialog";
import { Input } from "../../../../shared/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../../shared/components/ui/select";
import { Spinner } from "../../../../shared/components/ui/spinner";
import { EmptyStateCard, StateCard } from "../../../../shared/components/cards";
import { VStack, HStack, FormStack } from "../../../../shared/components/layout";
import { useQuery } from "@tanstack/react-query";
import { parseDecimalInput, formatInputValue } from "../../../units";

type StartDialogTaskOption = {
  id: string;
  slotId: string;
  recipeId: string;
  label: string;
  basePortions: number | null;
};

interface StartCookingSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (request: StartCookingSessionRequest) => Promise<void>;
}

const dateToInput = (date: Date) => format(date, "yyyy-MM-dd");

export const StartCookingSessionDialog: React.FC<
  StartCookingSessionDialogProps
> = ({ open, onOpenChange, onSubmit }) => {
  const { t } = useTranslation();
  const [selectedDate, setSelectedDate] = React.useState<string>(() =>
    dateToInput(startOfDay(new Date()))
  );
  const mealSlotsQuery = useMealSlotsQuery();

  const planQuery = useQuery<CookingTaskViewOutput[]>({
    queryKey: ["cooking-plan", selectedDate],
    queryFn: async () => {
      const { data } = await getCookingPlanApiCookingPlanGet({
        query: { from_date: selectedDate, to_date: selectedDate },
        throwOnError: true,
      });
      return data ?? [];
    },
    enabled: open,
    staleTime: 30_000,
  });

  const mealSlotNames = React.useMemo(() => {
    const map = new Map<string, string>();
    (mealSlotsQuery.data ?? []).forEach((slot) => map.set(slot.id, slot.name));
    return map;
  }, [mealSlotsQuery.data]);

  const taskOptions = React.useMemo<StartDialogTaskOption[]>(() => {
    const tasks = planQuery.data ?? [];
    return tasks.map((task, index) => {
      const portions = parseDecimalInput(task.portions) ?? null;
      return {
        id: `${task.slotId}-${task.recipe.id}-${index}`,
        slotId: task.slotId,
        recipeId: task.recipe.id,
        label: `${mealSlotNames.get(task.slotId) ?? t("common.unknown")} • ${
          task.recipe.name
        }`,
        basePortions: portions,
      };
    });
  }, [mealSlotNames, planQuery.data, t]);

  const [selectedTaskId, setSelectedTaskId] = React.useState<string | null>(
    null
  );

  React.useEffect(() => {
    if (taskOptions.length === 0) {
      setSelectedTaskId(null);
      return;
    }
    setSelectedTaskId(taskOptions[0].id);
  }, [taskOptions]);

  const selectedTask = React.useMemo(
    () => taskOptions.find((option) => option.id === selectedTaskId),
    [selectedTaskId, taskOptions]
  );

  const [portionsInput, setPortionsInput] = React.useState<string>("");

  React.useEffect(() => {
    if (!selectedTask) {
      setPortionsInput("");
      return;
    }
    const base = selectedTask.basePortions;
    setPortionsInput(base ? formatInputValue(base) : "");
  }, [selectedTask]);

  const handleSubmit = async () => {
    if (!selectedTask) return;
    const parsedPortions = parseDecimalInput(portionsInput);

    try {
      await onSubmit({
        coords: {
          cookDate: selectedDate,
          mealSlotId: selectedTask.slotId,
          recipeId: selectedTask.recipeId,
        },
        portions: parsedPortions,
      });
      onOpenChange(false);
    } catch {
      // errors are surfaced via toasts in the caller
    }
  };

  const renderContent = () => {
    if (planQuery.isPending) {
      return (
        <StateCard
          title={t("cooking.sessions.start.loading")}
          icon={<Spinner className="h-5 w-5 text-muted-foreground" />}
        />
      );
    }

    if (planQuery.isError) {
      return (
        <StateCard
          title={t("cooking.sessions.start.errorTitle")}
          description={t("cooking.sessions.start.errorDescription")}
        />
      );
    }

    if (taskOptions.length === 0) {
      return (
        <EmptyStateCard>
          {t("cooking.sessions.start.emptyForDate", { date: selectedDate })}
        </EmptyStateCard>
      );
    }

    return (
      <FormStack>
        <VStack gap={2}>
          <Label htmlFor="session-date">
            {t("cooking.sessions.start.dateLabel")}
          </Label>
          <Input
            id="session-date"
            type="date"
            value={selectedDate}
            onChange={(event) =>
              setSelectedDate(
                event.target.value || dateToInput(startOfDay(new Date()))
              )
            }
          />
        </VStack>

        <VStack gap={2}>
          <Label htmlFor="session-task">
            {t("cooking.sessions.start.taskLabel")}
          </Label>
          <Select
            value={selectedTaskId ?? undefined}
            onValueChange={(value) => setSelectedTaskId(value)}
          >
            <SelectTrigger id="session-task">
              <SelectValue
                placeholder={t("cooking.sessions.start.taskPlaceholder")}
              />
            </SelectTrigger>
            <SelectContent>
              {taskOptions.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </VStack>

        <VStack gap={2}>
          <Label htmlFor="session-portions">
            {t("cooking.sessions.start.portionsLabel")}
          </Label>
          <Input
            id="session-portions"
            inputMode="decimal"
            value={portionsInput}
            onChange={(event) => setPortionsInput(event.target.value)}
            placeholder={t("cooking.sessions.start.portionsPlaceholder")}
          />
        </VStack>
      </FormStack>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("cooking.sessions.start.title")}</DialogTitle>
          <DialogDescription>
            {t("cooking.sessions.start.description")}
          </DialogDescription>
        </DialogHeader>

        {renderContent()}

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <HStack>
            <Button onClick={handleSubmit} disabled={!selectedTask}>
              {t("cooking.sessions.start.submit")}
            </Button>
          </HStack>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};


