import type { Query } from "@tanstack/react-query";

export const categoryQueryMatcher = (query: Query) => {
  const key = query.queryKey?.[0];
  if (!key || typeof key !== "object") {
    return false;
  }

  return (
    (key as { _id?: string })._id === "listCategoriesApiProductsCategoriesGet"
  );
};
