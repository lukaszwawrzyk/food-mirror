import { useMediaQuery } from "./useMediaQuery";
import type { PageHeaderAction } from "../components/layout/PageHeader";

export const usePageHeaderActions = (actions: PageHeaderAction[]) => {
  const isMobile = useMediaQuery("(max-width: 640px)");

  const primaryAction = actions.find((action) => action.variant === "default");
  const otherActions = actions.filter((action) => action.variant !== "default");

  // On mobile, only primary action is visible, rest go to menu
  // Destructive actions are always in menu, regardless of screen size
  const visibleActions = isMobile
    ? []
    : otherActions.filter((action) => action.variant !== "destructive");
  const menuActions = isMobile
    ? otherActions
    : otherActions.filter((action) => action.variant === "destructive");

  return { primaryAction, visibleActions, menuActions, isMobile };
};
