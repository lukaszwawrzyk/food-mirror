import { useContext } from "react";

import { TranslationContext } from "./TranslationProvider";
import type { TranslationContextValue } from "./TranslationProvider";

export const useTranslation = (): TranslationContextValue => {
  const context = useContext(TranslationContext);
  if (!context) {
    throw new Error("useTranslation must be used within a TranslationProvider");
  }
  return context;
};

export type { TranslationContextValue } from "./TranslationProvider";
