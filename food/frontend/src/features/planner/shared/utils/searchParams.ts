export interface PlannerSearchState {
  from_date: string | null;
  to_date: string | null;
}

const isIsoDate = (value: string): boolean => {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
};

export const parsePlannerSearch = (search: Record<string, unknown>): PlannerSearchState => {
  const fromRaw = typeof search.from_date === 'string' ? search.from_date : null;
  const toRaw = typeof search.to_date === 'string' ? search.to_date : null;

  return {
    from_date: fromRaw && isIsoDate(fromRaw) ? fromRaw : null,
    to_date: toRaw && isIsoDate(toRaw) ? toRaw : null,
  };
};

export const mergePlannerSearch = (
  current: PlannerSearchState,
  updates: Partial<PlannerSearchState>,
): PlannerSearchState => ({
  from_date: updates.from_date ?? current.from_date ?? null,
  to_date: updates.to_date ?? current.to_date ?? null,
});
