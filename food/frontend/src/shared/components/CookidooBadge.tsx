import React from "react";

import { Badge } from "./ui/badge";

interface CookidooBadgeProps {
  label: string;
  className?: string;
}

/**
 * Badge indicating a recipe is linked to Thermomix/Cookidoo.
 * Shows "TM" text in a green styled badge (matching Thermomix branding).
 */
export const CookidooBadge: React.FC<CookidooBadgeProps> = ({ label, className }) => {
  return (
    <Badge
      variant="secondary"
      className={`shrink-0 text-xs px-2 py-0.5 font-semibold bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400 ${className ?? ""}`}
      title={label}
      aria-label={label}
    >
      TM
    </Badge>
  );
};
