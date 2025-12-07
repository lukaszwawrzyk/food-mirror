import React from "react";
import {
  PointerSensor,
  rectIntersection,
  pointerWithin,
  closestCenter,
  type UniqueIdentifier,
  type CollisionDetection,
  type DragCancelEvent,
  type DragEndEvent,
  type DragStartEvent,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

import type {
  CellCoord,
  LinkInfo,
  TileIdentifier,
} from "../../../../api/gen/types.gen";
import { useTranslation, type TranslationKey } from "../../../../core/i18n";
import { useApiErrorToast } from "../../../../shared/errors/useApiErrorToast";
import { usePlanFromTemplate } from "../hooks/usePlanFromTemplate";
import { useMoveTile } from "../dnd/hooks/useMoveTile";
import { useSwapTiles } from "../dnd/hooks/useSwapTiles";
import { useCopyTile } from "../dnd/hooks/useCopyTile";
import type {
  DragData,
  DragModifiers,
  DropZoneData,
  PlannerDragState,
  TemplateDragData,
} from "./plannerDnd.types";

// Keyboard DnD disabled; keep a constant here only if re-enabled.

// Keyboard DnD disabled for now

const defaultDragState: PlannerDragState = {
  activeId: null,
  data: null,
};

interface UsePlannerDnDOptions {
  fromDate: string;
  toDate: string;
  getCellLabel: (cell: CellCoord) => string;
  getDefaultUserIds: () => string[];
  onAdHocDrop?: (cell: CellCoord, options?: { shift?: boolean }) => void;
  onTemplateDrop?: (cell: CellCoord, templateId: string, options?: { shift?: boolean }) => void;
}

interface UsePlannerDnDResult {
  sensors: ReturnType<typeof useSensors>;
  collisionDetection: CollisionDetection;
  modifiers: DragModifiers;
  dragState: PlannerDragState;
  liveMessage: string | null;
  isProcessing: boolean;
  handleDragStart: (event: DragStartEvent) => void;
  handleDragEnd: (event: DragEndEvent) => void;
  handleDragCancel: (event: DragCancelEvent) => void;
}

const isTemplateAllowedOnSlot = (
  template: TemplateDragData,
  slotId: string
): boolean => {
  if (!template.allowedSlotIds || template.allowedSlotIds.length === 0) {
    return true;
  }
  return template.allowedSlotIds.includes(slotId);
};

const buildLinkInfo = (
  mode: LinkInfo["mode"],
  fromDate: string,
  toDate: string
): LinkInfo => ({
  mode,
  start: fromDate,
  end: toDate,
});

export const usePlannerDnD = ({
  fromDate,
  toDate,
  getCellLabel,
  getDefaultUserIds,
  onAdHocDrop,
  onTemplateDrop,
}: UsePlannerDnDOptions): UsePlannerDnDResult => {
  const { t } = useTranslation();
  const showApiErrorToast = useApiErrorToast();
  const queryClient = useQueryClient();

  const planFromTemplateMutation = usePlanFromTemplate();
  const moveTileMutation = useMoveTile();
  const swapTilesMutation = useSwapTiles();
  const copyTileMutation = useCopyTile();

  const plannerQueryKey = React.useMemo(
    () => ["planner", { fromDate, toDate }] as const,
    [fromDate, toDate]
  );

  const [dragState, setDragState] =
    React.useState<PlannerDragState>(defaultDragState);
  const dragStateRef = React.useRef(dragState);
  React.useEffect(() => {
    dragStateRef.current = dragState;
  }, [dragState]);
  const [modifiers, setModifiers] = React.useState<DragModifiers>({
    alt: false,
    ctrl: false,
    shift: false,
  });
  const [liveMessage, setLiveMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!liveMessage) {
      return;
    }
    const timeout = window.setTimeout(() => setLiveMessage(null), 1500);
    return () => window.clearTimeout(timeout);
  }, [liveMessage]);

  const modifiersRef = React.useRef(modifiers);
  React.useEffect(() => {
    modifiersRef.current = modifiers;
  }, [modifiers]);

  React.useEffect(() => {
    const updateModifiers = (event: KeyboardEvent) => {
      // Only track modifiers when actively dragging
      if (dragStateRef.current.activeId === null) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const newModifiers = {
        alt: event.altKey,
        ctrl: event.ctrlKey || event.metaKey,
        shift: event.shiftKey,
      };

      // Only update if modifiers actually changed
      if (
        newModifiers.alt !== modifiersRef.current.alt ||
        newModifiers.ctrl !== modifiersRef.current.ctrl ||
        newModifiers.shift !== modifiersRef.current.shift
      ) {
        setModifiers(newModifiers);
      }
    };

    const resetModifiers = () => {
      // Only reset if not already reset
      if (
        modifiersRef.current.alt ||
        modifiersRef.current.ctrl ||
        modifiersRef.current.shift
      ) {
        setModifiers({ alt: false, ctrl: false, shift: false });
      }
    };

    window.addEventListener("keydown", updateModifiers);
    window.addEventListener("keyup", updateModifiers);
    window.addEventListener("blur", resetModifiers);

    return () => {
      window.removeEventListener("keydown", updateModifiers);
      window.removeEventListener("keyup", updateModifiers);
      window.removeEventListener("blur", resetModifiers);
    };
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    })
  );

  const invalidatePlanner = React.useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: plannerQueryKey });
  }, [plannerQueryKey, queryClient]);

  const resetDragState = React.useCallback(() => {
    setDragState(defaultDragState);
  }, []);

  const announce = React.useCallback(
    (key: TranslationKey, params: Record<string, string>) => {
      setLiveMessage(t(key, params));
    },
    [t]
  );

  const handleDragStart = React.useCallback((event: DragStartEvent) => {
    const activeId = String(event.active.id);
    const data = (event.active.data.current as DragData | undefined) ?? null;

    setDragState({
      activeId,
      data,
    });
  }, []);

  const handleDragCancel = React.useCallback(
    (_event?: DragCancelEvent) => {
      resetDragState();
    },
    [resetDragState]
  );

  const handleDragEnd = React.useCallback(
    async (event: DragEndEvent) => {
      const source = event.active.data.current as DragData | undefined;
      const target = event.over?.data.current as DropZoneData | undefined;

      resetDragState();

      if (!source || !target) {
        return;
      }

      try {
        if (source.type === "adHoc") {
          // Navigate to recipe editor with cell context
          onAdHocDrop?.(target.cell, { shift: modifiers.shift });
          return;
        }

        if (source.type === "template") {
          if (!isTemplateAllowedOnSlot(source, target.cell.slotId)) {
            toast.error(t("recipes.planner.dnd.invalidSlot"));
            return;
          }

          // If shift is pressed, navigate to recipe editor for portion assignment
          if (modifiers.shift) {
            onTemplateDrop?.(target.cell, source.templateId, { shift: true });
            return;
          }

          const linkMode: LinkInfo["mode"] = modifiers.alt
            ? "linked"
            : modifiers.ctrl
              ? "independent"
              : "auto";

          const userIds = getDefaultUserIds();
          if (userIds.length === 0) {
            toast.error(t("recipes.planner.dnd.errors.noParticipants"));
            return;
          }

          await planFromTemplateMutation.mutateAsync({
            source: { templateId: source.templateId },
            placement: { type: "cells" as const, cells: [target.cell] },
            participants: userIds.map((userId) => ({ userId, portion: null })),
            defaultPortion: "1.00",
            linkInfo: buildLinkInfo(linkMode, fromDate, toDate),
          });

          const successKey: TranslationKey = target.hasExistingMeal
            ? "recipes.planner.dnd.planReplaceSuccess"
            : "recipes.planner.dnd.planAddSuccess";
          toast.success(t(successKey));
          announce("recipes.planner.dnd.ariaPlanned", {
            template: source.templateName,
            target: getCellLabel(target.cell),
          });
          await invalidatePlanner();
          return;
        }

        const sameCell =
          source.sourceCell.date === target.cell.date &&
          source.sourceCell.slotId === target.cell.slotId;
        if (sameCell && !modifiers.alt && !modifiers.ctrl) {
          return;
        }

        const sourceTile: TileIdentifier = {
          cell: source.sourceCell,
          recipeId: source.recipeId,
        };

        if (modifiers.alt || modifiers.ctrl) {
          const copyMode: LinkInfo["mode"] = modifiers.alt
            ? "linked"
            : "independent";

          await copyTileMutation.mutateAsync({
            sourceTile,
            targetCell: target.cell,
            linkInfo: buildLinkInfo(copyMode, fromDate, toDate),
          });

          const successKey: TranslationKey = modifiers.alt
            ? "recipes.planner.dnd.copyLinkedSuccess"
            : "recipes.planner.dnd.copyIndependentSuccess";
          toast.success(t(successKey));
          announce("recipes.planner.dnd.ariaCopied", {
            source: getCellLabel(source.sourceCell),
            target: getCellLabel(target.cell),
          });
          await invalidatePlanner();
          return;
        }

        if (target.hasExistingMeal) {
          await swapTilesMutation.mutateAsync({
            sourceTile,
            targetCell: target.cell,
          });

          toast.success(t("recipes.planner.dnd.swapSuccess"));
          announce("recipes.planner.dnd.ariaSwapped", {
            source: getCellLabel(source.sourceCell),
            target: getCellLabel(target.cell),
          });
          await invalidatePlanner();
          return;
        }

        await moveTileMutation.mutateAsync({
          sourceTile,
          targetCell: target.cell,
        });

        toast.success(t("recipes.planner.dnd.moveSuccess"));
        announce("recipes.planner.dnd.ariaMoved", {
          source: getCellLabel(source.sourceCell),
          target: getCellLabel(target.cell),
        });
        await invalidatePlanner();
      } catch (error) {
        showApiErrorToast(error as Error);
        // Invalidate planner on any error to ensure UI is in sync
        await invalidatePlanner();
      }
    },
    [
      announce,
      copyTileMutation,
      fromDate,
      getCellLabel,
      getDefaultUserIds,
      invalidatePlanner,
      modifiers.alt,
      modifiers.ctrl,
      modifiers.shift,
      moveTileMutation,
      onAdHocDrop,
      onTemplateDrop,
      planFromTemplateMutation,
      resetDragState,
      showApiErrorToast,
      swapTilesMutation,
      t,
      toDate,
    ]
  );

  // Custom collision detection for planner grid with DOM fallback
  const collisionDetection: CollisionDetection = (args) => {
    const pointer = args.pointerCoordinates;

    // Filter droppables to only those valid for the current drag source
    const droppableIds: UniqueIdentifier[] = Array.from(
      args.droppableContainers
    )
      .filter((container) => {
        if (container.disabled) return false;
        const data = container.data?.current as DropZoneData | undefined;
        const activeData = dragState.data as DragData | null;
        if (!data) return false;
        if (activeData && activeData.type === "template") {
          return isTemplateAllowedOnSlot(activeData, data.cell.slotId);
        }
        return true;
      })
      .map((c) => c.id);

    // Helper to filter collisions by allowed ids
    const filterCollisions = (
      list: Array<{ id: UniqueIdentifier; data?: unknown }>
    ) => list.filter((c) => droppableIds.includes(c.id));

    // For pointer-based drags
    if (pointer) {
      const byPointer = filterCollisions(pointerWithin(args));
      if (byPointer.length > 0) {
        return byPointer as any;
      }

      const byRect = filterCollisions(rectIntersection(args));
      if (byRect.length > 0) {
        return byRect as any;
      }

      // DOM hit-test fallback: use real DOM rects when dnd-kit measurements fail
      const els = Array.from(
        document.querySelectorAll("[data-droppable-id]")
      ) as HTMLElement[];
      const strictCandidates = els
        .map((el) => ({
          id: el.getAttribute("data-droppable-id") as string,
          rect: el.getBoundingClientRect(),
        }))
        .filter((c) => !!c.id && droppableIds.includes(c.id))
        .filter(
          (c) =>
            pointer.x >= c.rect.left &&
            pointer.x <= c.rect.left + c.rect.width &&
            pointer.y >= c.rect.top &&
            pointer.y <= c.rect.top + c.rect.height
        );

      if (strictCandidates.length > 0) {
        const ranked = strictCandidates
          .map((c) => {
            const cx = c.rect.left + c.rect.width / 2;
            const cy = c.rect.top + c.rect.height / 2;
            const dx = Math.abs(pointer.x - cx);
            const dy = Math.abs(pointer.y - cy);
            return { id: c.id, score: dx + dy };
          })
          .sort((a, b) => a.score - b.score)
          .map((r) => ({ id: r.id }));
        return ranked as any;
      }

      return [] as any;
    }

    // For keyboard drags, use closest center
    return filterCollisions(closestCenter(args)) as any;
  };

  const isProcessing =
    planFromTemplateMutation.isPending ||
    moveTileMutation.isPending ||
    swapTilesMutation.isPending ||
    copyTileMutation.isPending;

  return {
    sensors,
    collisionDetection,
    modifiers,
    dragState,
    liveMessage,
    isProcessing,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
  };
};
