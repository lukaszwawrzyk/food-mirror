import React from "react";
import { format } from "date-fns";
import {
  Calendar,
  ChefHat,
  Clock,
  MoreVertical,
  Trash2,
  UtensilsCrossed,
  Users,
  CheckCircle2,
  Timer,
  Pencil,
} from "lucide-react";

import type { CookingSessionView } from "../../../../api/gen/types.gen";
import { useTranslation } from "../../../../core/i18n";
import { ListItemCard } from "../../../../shared/components/cards";
import { VStack, HStack } from "../../../../shared/components/layout";
import { Badge } from "../../../../shared/components/ui/badge";
import { Button } from "../../../../shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../../../shared/components/ui/dropdown-menu";
import { cn } from "../../../../shared/utils/cn.utils";

const formatDuration = (seconds: number) => {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes === 0
    ? `${hours}h`
    : `${hours}h ${remainingMinutes}m`;
};

const StatusBadge: React.FC<{ inProgress: boolean; label: string }> = ({
  inProgress,
  label,
}) => (
  <Badge
    variant={inProgress ? "secondary" : "outline"}
    className={cn(
      "inline-flex items-center gap-2 px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0",
      inProgress ? "text-primary" : "text-muted-foreground"
    )}
  >
    {inProgress ? (
      <Timer className="h-3.5 w-3.5" />
    ) : (
      <CheckCircle2 className="h-3.5 w-3.5" />
    )}
    {label}
  </Badge>
);

const SessionStat: React.FC<{
  icon: React.ElementType;
  label: string;
  value: string | number;
  suffix?: string;
}> = ({ icon: Icon, label, value, suffix }) => (
  <VStack gap={2} className="min-w-[88px] sm:min-w-[120px]">
    <HStack className="items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
      <Icon className="h-3.5 w-3.5" />
      <span className="truncate">{label}</span>
    </HStack>
    <HStack className="items-baseline gap-1 text-sm font-semibold text-foreground">
      <span className="text-base">{value}</span>
      {suffix ? (
        <span className="text-xs font-normal text-muted-foreground">
          {suffix}
        </span>
      ) : null}
    </HStack>
  </VStack>
);

interface ActionMenuProps {
  session: CookingSessionView;
  isInProgress: boolean;
  onStop?: (session: CookingSessionView) => void;
  onEdit?: (session: CookingSessionView) => void;
  onDelete?: (session: CookingSessionView) => void;
  isBusy?: boolean;
  stopLabel: string;
  editLabel: string;
  deleteLabel: string;
}

const ActionMenu: React.FC<ActionMenuProps> = ({
  session,
  isInProgress,
  onStop,
  onEdit,
  onDelete,
  isBusy,
  stopLabel,
  editLabel,
  deleteLabel,
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-9 w-9"
        disabled={isBusy}
      >
        <MoreVertical className="h-4 w-4" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-48">
      {isInProgress && onStop ? (
        <>
          <DropdownMenuItem
            onSelect={() => onStop(session)}
            disabled={isBusy}
            className="gap-2"
          >
            <Timer className="h-4 w-4 text-primary" />
            <span>{stopLabel}</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
        </>
      ) : null}
      {!isInProgress && onEdit ? (
        <DropdownMenuItem
          onSelect={() => onEdit(session)}
          disabled={isBusy}
          className="gap-2"
        >
          <Pencil className="h-4 w-4 text-muted-foreground" />
          <span>{editLabel}</span>
        </DropdownMenuItem>
      ) : null}
      {onDelete ? (
        <>
          {!isInProgress && onEdit ? <DropdownMenuSeparator /> : null}
          <DropdownMenuItem
            onSelect={() => onDelete(session)}
            disabled={isBusy}
            className="gap-2 text-destructive focus:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
            <span>{deleteLabel}</span>
          </DropdownMenuItem>
        </>
      ) : null}
    </DropdownMenuContent>
  </DropdownMenu>
);

interface CookingSessionListItemProps {
  session: CookingSessionView;
  mealSlotName?: string;
  onStop?: (session: CookingSessionView) => void;
  onEdit?: (session: CookingSessionView) => void;
  onDelete?: (session: CookingSessionView) => void;
  isBusy?: boolean;
}

export const CookingSessionListItem: React.FC<CookingSessionListItemProps> = ({
  session,
  mealSlotName,
  onStop,
  onEdit,
  onDelete,
  isBusy = false,
}) => {
  const { t, dateFnsLocale } = useTranslation();
  const isInProgress = session.inProgress;
  const thumbnailSrc = React.useMemo(() => {
    const image = session.recipe.imageThumbnail ?? session.recipe.imageFull ?? null;
    if (!image?.base64 || !image?.mimeType) return null;
    return `data:${image.mimeType};base64,${image.base64}`;
  }, [session.recipe.imageFull, session.recipe.imageThumbnail]);
  const durationLabel = React.useMemo(() => {
    if (isInProgress && session.startedAt) {
      const started = new Date(session.startedAt);
      const seconds = Math.max(0, Math.round((Date.now() - started.getTime()) / 1000));
      return formatDuration(seconds);
    }
    if (session.effectiveDurationSec) {
      return formatDuration(session.effectiveDurationSec);
    }
    if (session.startedAt && session.endedAt) {
      const started = new Date(session.startedAt);
      const ended = new Date(session.endedAt);
      const seconds = Math.max(0, Math.round((ended.getTime() - started.getTime()) / 1000));
      return formatDuration(seconds);
    }
    return null;
  }, [isInProgress, session.effectiveDurationSec, session.startedAt, session.endedAt]);

  const portionsLabel = React.useMemo(() => {
    if (session.portions == null) return null;
    const numeric = Number(session.portions);
    if (!Number.isNaN(numeric) && Number.isFinite(numeric)) {
      return Number.isInteger(numeric) ? numeric.toString() : numeric.toString().replace(/(\.\d*?[1-9])0+$/u, "$1");
    }
    return session.portions;
  }, [session.portions]);

  const cookDateLabel = format(new Date(session.cookDate), "PP", { locale: dateFnsLocale });

  return (
    <ListItemCard className="relative p-4 sm:p-5">
      <VStack gap={4} className="pr-5 sm:pr-14">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
          <HStack className="items-center gap-3 min-w-0 flex-1">
            <div className="h-12 w-12 overflow-hidden rounded-xl bg-muted text-muted-foreground">
              {thumbnailSrc ? (
                <img
                  src={thumbnailSrc}
                  alt={session.recipe?.name ?? t("common.unknown")}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <ChefHat className="h-6 w-6" />
                </div>
              )}
            </div>
            <VStack gap={2} className="min-w-0">
              <p className="text-base sm:text-lg font-semibold leading-tight text-foreground truncate">
                {session.recipe?.name ?? t("common.unknown")}
              </p>
              <HStack className="flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <HStack className="items-center gap-1.5">
                  <Calendar className="h-4 w-4" />
                  <span className="truncate">{cookDateLabel}</span>
                </HStack>
                <span className="hidden sm:inline text-muted-foreground">•</span>
                <HStack className="items-center gap-1.5">
                  <UtensilsCrossed className="h-4 w-4" />
                  <span className="truncate">
                    {mealSlotName ?? t("common.unknown")}
                  </span>
                </HStack>
              </HStack>
            </VStack>
          </HStack>

          <HStack className="flex-1 items-center gap-3 sm:gap-6 sm:ml-auto flex-nowrap min-w-0">
            {durationLabel ? (
              <SessionStat
                icon={Clock}
                label={t("cooking.sessions.meta.duration")}
                value={durationLabel}
              />
            ) : null}
            {portionsLabel ? (
              <SessionStat
                icon={Users}
                label={t("cooking.sessions.meta.portions")}
                value={portionsLabel}
              />
            ) : null}
            <StatusBadge
              inProgress={isInProgress}
              label={
                isInProgress
                  ? t("cooking.sessions.status.inProgress")
                  : t("cooking.sessions.status.completed")
              }
            />
          </HStack>
        </div>
      </VStack>

      <div className="absolute right-2 top-2 sm:right-3 sm:top-3">
        <ActionMenu
          session={session}
          isInProgress={isInProgress}
          onStop={onStop}
          onEdit={onEdit}
          onDelete={onDelete}
          isBusy={isBusy}
          stopLabel={t("cooking.sessions.actions.stop")}
          editLabel={t("cooking.sessions.actions.edit")}
          deleteLabel={t("cooking.sessions.actions.delete")}
        />
      </div>
    </ListItemCard>
  );
};


