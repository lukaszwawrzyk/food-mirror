import React from "react";
import type { ComponentType } from "react";
import {
  BookOpen,
  CalendarDays,
  Clock3,
  Home,
  Library,
  Package,
  ShoppingCart,
  Store,
  Tags,
  Utensils,
  Warehouse,
} from "lucide-react";

import { useAuth } from "../auth/useAuth";
import { useTranslation, type TranslationKey } from "../i18n";

type NavigationPlacement = "desktop" | "mobile";

interface NavigationDefinition {
  to: string;
  labelKey: TranslationKey;
  requiresAuth?: boolean;
  icon?: ComponentType<React.SVGProps<SVGSVGElement>>;
  exact?: boolean;
  placement: NavigationPlacement[];
  children?: NavigationDefinition[];
}

export interface NavigationItem {
  to: string;
  label: string;
  exact?: boolean;
  icon?: ComponentType<React.SVGProps<SVGSVGElement>>;
  children?: NavigationItem[];
}

const NAVIGATION_DEFINITIONS: readonly NavigationDefinition[] = [
  {
    to: "/",
    labelKey: "navigation.home",
    exact: true,
    icon: Home,
    placement: ["desktop", "mobile"],
  },
  {
    to: "/cooking",
    labelKey: "navigation.cooking",
    requiresAuth: true,
    icon: Utensils,
    placement: ["desktop", "mobile"],
  },
  {
    to: "/planner",
    labelKey: "navigation.planner",
    requiresAuth: true,
    icon: CalendarDays,
    exact: false,
    placement: ["desktop", "mobile"],
  },
  {
    to: "/shopping",
    labelKey: "navigation.shopping",
    requiresAuth: true,
    icon: ShoppingCart,
    placement: ["desktop", "mobile"],
  },
  {
    to: "/catalog",
    labelKey: "navigation.catalog",
    requiresAuth: true,
    icon: Library,
    placement: ["desktop", "mobile"],
    children: [
      {
        to: "/recipes/templates",
        labelKey: "navigation.templates",
        requiresAuth: true,
        icon: BookOpen,
        placement: ["desktop", "mobile"],
      },
      {
        to: "/products",
        labelKey: "navigation.products",
        requiresAuth: true,
        icon: Package,
        placement: ["desktop", "mobile"],
      },
      {
        to: "/products/categories",
        labelKey: "navigation.categories",
        requiresAuth: true,
        icon: Tags,
        placement: ["desktop", "mobile"],
      },
      {
        to: "/products/storage-locations",
        labelKey: "navigation.storageLocations",
        requiresAuth: true,
        icon: Warehouse,
        placement: ["desktop", "mobile"],
      },
      {
        to: "/shops",
        labelKey: "navigation.shops" as TranslationKey,
        requiresAuth: true,
        icon: Store,
        placement: ["desktop", "mobile"],
      },
      {
        to: "/meal-slots",
        labelKey: "navigation.mealSlots",
        requiresAuth: true,
        icon: Clock3,
        placement: ["desktop", "mobile"],
      },
    ],
  },
];

const filterByPlacement = (
  items: readonly NavigationDefinition[],
  placement: NavigationPlacement,
  isAuthenticated: boolean,
  t: (key: TranslationKey) => string
): NavigationItem[] =>
  items
    .filter((item) => item.placement.includes(placement))
    .filter((item) => (item.requiresAuth ? isAuthenticated : true))
    .map((item) => ({
      to: item.to,
      label: t(item.labelKey),
      icon: item.icon,
      exact: item.exact,
      children: item.children
        ? filterByPlacement(item.children, placement, isAuthenticated, t)
        : undefined,
    }));

export const useNavigationItems = () => {
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation();

  return React.useMemo(
    () => ({
      desktop: filterByPlacement(
        NAVIGATION_DEFINITIONS,
        "desktop",
        isAuthenticated,
        t
      ),
      mobile: filterByPlacement(
        NAVIGATION_DEFINITIONS,
        "mobile",
        isAuthenticated,
        t
      ),
    }),
    [isAuthenticated, t]
  );
};
