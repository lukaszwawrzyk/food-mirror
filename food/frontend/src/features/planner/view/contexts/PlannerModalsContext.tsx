import React from 'react';
import type { PlannerMealVM } from '../types';

type ModalType = 'split' | 'delete' | 'deleteAll' | 'remove' | 'adjustPortions' | 'move' | null;

interface ModalState {
  type: ModalType;
  meal: PlannerMealVM | null;
  date: string | null;
  slotId: string | null;
}

interface PlannerModalsContextValue {
  modalState: ModalState;
  openModal: (type: ModalType, meal: PlannerMealVM, date: string, slotId: string) => void;
  closeModal: () => void;
}

const PlannerModalsContext = React.createContext<PlannerModalsContextValue | null>(null);

export const PlannerModalsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [modalState, setModalState] = React.useState<ModalState>({
    type: null,
    meal: null,
    date: null,
    slotId: null,
  });

  const openModal = React.useCallback((type: ModalType, meal: PlannerMealVM, date: string, slotId: string) => {
    setModalState({ type, meal, date, slotId });
  }, []);

  const closeModal = React.useCallback(() => {
    setModalState({ type: null, meal: null, date: null, slotId: null });
  }, []);

  const value = React.useMemo(() => ({ modalState, openModal, closeModal }), [modalState, openModal, closeModal]);

  return <PlannerModalsContext.Provider value={value}>{children}</PlannerModalsContext.Provider>;
};

export const usePlannerModals = (): PlannerModalsContextValue => {
  const context = React.useContext(PlannerModalsContext);
  if (!context) {
    throw new Error('usePlannerModals must be used within PlannerModalsProvider');
  }
  return context;
};

