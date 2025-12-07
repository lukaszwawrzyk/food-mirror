import React from "react";

import { AuthContext } from "./AuthProvider";
import type { AuthContextValue } from "./AuthProvider";

export const useAuthContext = (): AuthContextValue => {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error("useAuthContext must be used within an AuthProvider");
  }
  return context;
};

export const useAuth = useAuthContext;
export type { AuthContextValue } from "./AuthProvider";
