import { redirect, ParsedLocation } from "@tanstack/react-router";

import { tokenStorage } from "./tokenStorage";

interface RequireAuthArgs {
  location: ParsedLocation;
}

export const requireAuth = ({ location }: RequireAuthArgs): void => {
  if (tokenStorage.hasSession()) {
    return;
  }

  // Convert search object back to query string
  const searchParams = new URLSearchParams();
  Object.entries(location.search || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      searchParams.append(key, String(value));
    }
  });
  const query = searchParams.toString();
  const returnTo = `${location.pathname}${query ? `?${query}` : ""}`;

  throw redirect({ to: "/login", search: { returnTo } });
};
