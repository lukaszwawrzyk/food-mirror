import React from "react";
import { MoonStar } from "lucide-react";

import { Badge } from "./ui/badge";

interface OvernightBadgeProps {
  label: string;
  className?: string;
}

/**
 * Badge indicating the recipe requires overnight cooking.
 * Displays only an icon with a tooltip/title for context.
 */
export const OvernightBadge: React.FC<OvernightBadgeProps> = ({ label, className }) => {
  return (
    <Badge
      variant="secondary"
      className={`shrink-0 gap-1 px-2 py-0.5 text-xs font-semibold bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 ${className ?? ""}`}
      title={label}
      aria-label={label}
    >
      <MoonStar className="h-3.5 w-3.5" aria-hidden="true" />
    </Badge>
  );
};
