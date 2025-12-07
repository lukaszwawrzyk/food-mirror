import React from 'react';

import type { DragData, DragModifiers, PlannerDragState } from './plannerDnd.types';

export interface PlannerDndContextValue {
  isEnabled: boolean;
  dragState: PlannerDragState;
  isProcessing: boolean;
  modifiers: DragModifiers;
}

const defaultValue: PlannerDndContextValue = {
  isEnabled: false,
  dragState: {
    activeId: null,
    data: null,
  },
  isProcessing: false,
  modifiers: { alt: false, ctrl: false, shift: false },
};

export const PlannerDndContext = React.createContext<PlannerDndContextValue>(defaultValue);

export const usePlannerDndContext = (): PlannerDndContextValue => React.useContext(PlannerDndContext);

export const isActiveDragId = (dragState: PlannerDragState, identifier: string): boolean =>
  dragState.activeId === identifier;

export const getActiveDragData = <T extends DragData['type']>(
  dragState: PlannerDragState,
  type: T,
) => {
  if (dragState.data?.type === type) {
    return dragState.data as Extract<DragData, { type: T }>;
  }
  return null;
};
