import React from 'react';

interface ModalStateContextValue {
  isModalOpen: boolean;
  setModalOpen: (isOpen: boolean) => void;
}

const ModalStateContext = React.createContext<ModalStateContextValue | null>(null);

export const ModalStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isModalOpen, setModalOpen] = React.useState(false);

  const value = React.useMemo(() => ({ isModalOpen, setModalOpen }), [isModalOpen]);

  return <ModalStateContext.Provider value={value}>{children}</ModalStateContext.Provider>;
};

export const useModalState = (): ModalStateContextValue => {
  const context = React.useContext(ModalStateContext);
  if (!context) {
    throw new Error('useModalState must be used within ModalStateProvider');
  }
  return context;
};

