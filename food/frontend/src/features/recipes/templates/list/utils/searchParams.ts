export interface TemplatesListSearchState {
  name: string | null;
  allowed_slot_id: string | null;
  ingredient_ids: string[];
}

export const DEFAULT_TEMPLATES_SEARCH_STATE: TemplatesListSearchState = {
  name: null,
  allowed_slot_id: null,
  ingredient_ids: [],
};

const MAX_NAME_LENGTH = 200;

const sanitizeName = (value: unknown): string | null => {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }

  return trimmed.length > MAX_NAME_LENGTH ? trimmed.slice(0, MAX_NAME_LENGTH) : trimmed;
};

const sanitizeSlotId = (value: unknown): string | null => {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const sanitizeIdArray = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? item : String(item ?? '')).trim())
      .filter((item) => item.length > 0);
  }

  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }

  return [];
};

export const parseTemplatesSearch = (
  search: Record<string, unknown>,
): TemplatesListSearchState => {
  return {
    name: sanitizeName(search.name),
    allowed_slot_id: sanitizeSlotId(search.allowed_slot_id ?? search.allowedSlotId),
    ingredient_ids: sanitizeIdArray(search.ingredient_ids ?? search.ingredientIds),
  };
};

export const mergeTemplatesSearch = (
  current: TemplatesListSearchState,
  updates: Partial<TemplatesListSearchState>,
): TemplatesListSearchState => {
  return {
    name: 'name' in updates ? sanitizeName(updates.name) : sanitizeName(current.name),
    allowed_slot_id: 'allowed_slot_id' in updates ? sanitizeSlotId(updates.allowed_slot_id) : sanitizeSlotId(current.allowed_slot_id),
    ingredient_ids: 'ingredient_ids' in updates ? sanitizeIdArray(updates.ingredient_ids) : sanitizeIdArray(current.ingredient_ids),
  };
};

export const toTemplatesSearchParams = (
  state: TemplatesListSearchState,
): Record<string, string | undefined> => ({
  name: state.name ?? undefined,
  allowed_slot_id: state.allowed_slot_id ?? undefined,
  ingredient_ids: state.ingredient_ids.length > 0 ? state.ingredient_ids.join(',') : undefined,
});
