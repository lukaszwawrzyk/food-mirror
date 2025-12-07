import React from 'react';
import { DndContext, MeasuringStrategy } from '@dnd-kit/core';

import type { CellCoord, UserView } from '../../../../api/gen/types.gen';
import { cn } from '../../../../shared/utils/cn.utils';
import { VStack } from '../../../../shared/components/layout';
import type { PlannerViewModel } from '../types';
import { PlannerDndContext } from '../dnd/plannerDnd.context';
import { usePlannerDnD } from '../dnd/usePlannerDnD';
import { useModalState } from '../contexts/ModalStateContext';

interface PlannerDnDLayerProps {
  className?: string;
  children: React.ReactNode;
  model: PlannerViewModel;
  fromDate: string;
  toDate: string;
  isDragEnabled: boolean;
  users: UserView[];
  onAdHocDrop?: (cell: CellCoord, options?: { shift?: boolean }) => void;
  onTemplateDrop?: (cell: CellCoord, templateId: string, options?: { shift?: boolean }) => void;
}

const getSlotName = (model: PlannerViewModel, slotId: string): string => {
  const slot = model.slots.find((item) => item.slotId === slotId);
  return slot?.slotName ?? slotId;
};

const resolveCellLabel = (
  model: PlannerViewModel,
  cell: CellCoord,
  fallbackDate: string,
): string => {
  const day = model.days.find((item) => item.dateIso === cell.date);
  const slotName = getSlotName(model, cell.slotId);
  const dayLabel = day?.fullLabel ?? day?.label ?? fallbackDate;
  return `${dayLabel} - ${slotName}`;
};

export const PlannerDnDLayer: React.FC<PlannerDnDLayerProps> = ({
  className,
  children,
  model,
  fromDate,
  toDate,
  isDragEnabled,
  users,
  onAdHocDrop,
  onTemplateDrop,
}) => {
  const { isModalOpen } = useModalState();
  const getCellLabel = React.useCallback(
    (cell: CellCoord) => resolveCellLabel(model, cell, cell.date),
    [model],
  );

  const dnd = usePlannerDnD({
    fromDate,
    toDate,
    getCellLabel,
    getDefaultUserIds: () => users.map((user) => user.id),
    onAdHocDrop,
    onTemplateDrop,
  });

  // Disable drag when modal is open
  const effectiveIsDragEnabled = isDragEnabled && !isModalOpen;

  const contextValue = React.useMemo(
    () => ({
      isEnabled: effectiveIsDragEnabled && !dnd.isProcessing,
      dragState: dnd.dragState,
      isProcessing: dnd.isProcessing,
      modifiers: dnd.modifiers,
    }),
    [dnd.dragState, dnd.isProcessing, dnd.modifiers, effectiveIsDragEnabled],
  );


  const layout = (
    <VStack gap={6} className={cn('xl:flex-row', className)}>{children}</VStack>
  );

  if (!isDragEnabled) {
    return (
      <PlannerDndContext.Provider value={contextValue}>
        {layout}
        {dnd.liveMessage ? <div aria-live="polite" className="sr-only">{dnd.liveMessage}</div> : null}
      </PlannerDndContext.Provider>
    );
  }

  return (
    <PlannerDndContext.Provider value={contextValue}>
      <DndContext
        sensors={dnd.sensors}
        collisionDetection={dnd.collisionDetection}
        measuring={{
          droppable: { strategy: MeasuringStrategy.Always },
          draggable: { strategy: MeasuringStrategy.Always },
        }}
        onDragStart={dnd.handleDragStart}
        onDragEnd={dnd.handleDragEnd}
        onDragCancel={dnd.handleDragCancel}
      >
        {layout}
      </DndContext>
      {dnd.liveMessage ? <div aria-live="polite" className="sr-only">{dnd.liveMessage}</div> : null}
    </PlannerDndContext.Provider>
  );
};
