import React from "react";

import type { CookingSessionView } from "../../../../api/gen/types.gen";
import { useTranslation } from "../../../../core/i18n";
import { FormStack, HStack, VStack } from "../../../../shared/components/layout";
import { Button } from "../../../../shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../../shared/components/ui/dialog";
import { Input } from "../../../../shared/components/ui/input";
import { Label } from "../../../../shared/components/ui/label";
import { formatInputValue, parseDecimalInput } from "../../../units";
import { PortionControl } from "../../../cooking/components/PortionControl";

type StopDialogSubmit = {
  portions?: number | null;
  durationOverrideSec?: number | null;
};

interface StopCookingSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: CookingSessionView;
  defaultPortions?: number | null;
  isConfirming?: boolean;
  isAborting?: boolean;
  onConfirm: (data: StopDialogSubmit) => Promise<void> | void;
  onAbort: () => Promise<void> | void;
}

export const StopCookingSessionDialog: React.FC<
  StopCookingSessionDialogProps
> = ({
  open,
  onOpenChange,
  session,
  defaultPortions,
  isConfirming = false,
  isAborting = false,
  onConfirm,
  onAbort,
}) => {
  const { t } = useTranslation();

  const initialPortions = React.useMemo(() => {
    const fromSession =
      typeof session.portions === "string"
        ? parseDecimalInput(session.portions)
        : session.portions;
    return fromSession ?? defaultPortions ?? null;
  }, [defaultPortions, session.portions]);

  const initialPortionsFormatted = initialPortions ? formatInputValue(initialPortions) : "";
  const [portionsInput, setPortionsInput] = React.useState<string>(() => initialPortionsFormatted);
  const defaultDurationSec = React.useMemo(() => {
    if (session.durationOverrideSec !== null && session.durationOverrideSec !== undefined) {
      return session.durationOverrideSec;
    }
    if (session.effectiveDurationSec) return session.effectiveDurationSec;
    if (session.startedAt && !session.endedAt) {
      const started = new Date(session.startedAt);
      return Math.max(0, Math.round((Date.now() - started.getTime()) / 1000));
    }
    if (session.startedAt && session.endedAt) {
      const started = new Date(session.startedAt);
      const ended = new Date(session.endedAt);
      return Math.max(0, Math.round((ended.getTime() - started.getTime()) / 1000));
    }
    return null;
  }, [session.durationOverrideSec, session.effectiveDurationSec, session.startedAt, session.endedAt]);

  const [durationMinutes, setDurationMinutes] = React.useState<string>("");

  React.useEffect(() => {
    setDurationMinutes("");
  }, [session.id]);

  React.useEffect(() => {
    setPortionsInput(initialPortions ? formatInputValue(initialPortions) : "");
  }, [initialPortions]);

  React.useEffect(() => {
    if (session.durationOverrideSec == null) {
      setDurationMinutes("");
      return;
    }
    const minutes = Math.round(session.durationOverrideSec / 60);
    setDurationMinutes(formatInputValue(minutes));
  }, [session.durationOverrideSec]);

  const confirmLabel = session.inProgress
    ? t("cooking.sessions.stop.confirm")
    : t("cooking.sessions.stop.save");
  const confirmPendingLabel = session.inProgress
    ? t("cooking.sessions.stop.confirmPending")
    : t("cooking.sessions.stop.savePending");
  const hasExistingDurationOverride =
    session.durationOverrideSec !== null && session.durationOverrideSec !== undefined;

  const handleConfirm = async () => {
    const parsedPortions = parseDecimalInput(portionsInput);
    const parsedDuration = parseDecimalInput(durationMinutes);
    let durationOverride: number | null | undefined;

    if (parsedDuration === null) {
      durationOverride = hasExistingDurationOverride ? null : undefined;
    } else {
      const durationSeconds = Math.round(parsedDuration * 60);
      if (defaultDurationSec !== null && Math.round(defaultDurationSec) === durationSeconds) {
        durationOverride = hasExistingDurationOverride
          ? session.durationOverrideSec ?? durationSeconds
          : undefined;
      } else {
        durationOverride = durationSeconds;
      }
    }

    try {
      await onConfirm({
        portions: parsedPortions,
        durationOverrideSec: durationOverride,
      });
      onOpenChange(false);
    } catch {
      // keep dialog open, error handled by caller
    }
  };

  const handleAbort = async () => {
    try {
      await onAbort();
      onOpenChange(false);
    } catch {
      // keep dialog open, error handled by caller
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("cooking.sessions.stop.title")}</DialogTitle>
          <DialogDescription>
            {t("cooking.sessions.stop.description", {
              recipe: session.recipe?.name ?? t("common.unknown"),
            })}
          </DialogDescription>
        </DialogHeader>

        <FormStack>
          <PortionControl
            value={portionsInput}
            onChange={setPortionsInput}
            onReset={() => setPortionsInput(initialPortionsFormatted)}
            showReset={
              Boolean(initialPortions) &&
              portionsInput !== "" &&
              portionsInput !== initialPortionsFormatted
            }
            label={t("cooking.sessions.stop.portionsLabel")}
            resetLabel={t("cooking.plan.session.resetPortions")}
            decreaseLabel={t("cooking.plan.session.decrease")}
            increaseLabel={t("cooking.plan.session.increase")}
          />

          <VStack gap={2}>
            <Label htmlFor="durationOverride">
              {t("cooking.sessions.stop.durationLabel")}
            </Label>
            <HStack className="items-center gap-2">
              <Input
                id="durationOverride"
                inputMode="decimal"
                value={durationMinutes}
                onChange={(event) =>
                  setDurationMinutes(event.target.value.trimStart())
                }
                className="w-32 sm:w-40"
                placeholder={
                  defaultDurationSec !== null
                    ? `${Math.round(defaultDurationSec / 60)} ${t("common.minutesShort") ?? "min"}`
                    : t("cooking.sessions.stop.durationPlaceholder")
                }
              />
              {durationMinutes !== "" ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="h-10"
                  onClick={() => setDurationMinutes("")}
                >
                  {t("cooking.plan.session.resetPortions")}
                </Button>
              ) : null}
            </HStack>
            <p className="text-xs text-muted-foreground">
              {t("cooking.sessions.stop.durationHelper")}
            </p>
          </VStack>
        </FormStack>

        <DialogFooter className="gap-2">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isConfirming || isAborting}
          >
            {t("common.cancel")}
          </Button>
          <HStack>
            {session.inProgress ? (
              <Button
                variant="destructive"
                onClick={handleAbort}
                disabled={isAborting || isConfirming}
              >
                {isAborting
                  ? t("cooking.sessions.stop.abortPending")
                  : t("cooking.sessions.stop.abort")}
              </Button>
            ) : null}
            <Button
              onClick={handleConfirm}
              disabled={isConfirming || isAborting}
            >
              {isConfirming ? confirmPendingLabel : confirmLabel}
            </Button>
          </HStack>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};


