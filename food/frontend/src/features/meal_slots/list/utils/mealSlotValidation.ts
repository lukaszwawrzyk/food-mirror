export type MealSlotValidationError =
  | 'nameRequired'
  | 'timeRequired'
  | 'duplicateName'
  | 'duplicateTime'
  | 'noChanges';

export interface ValidationResult {
  isValid: boolean;
  normalizedValue?: string;
  error?: MealSlotValidationError;
}

const collapseWhitespace = (value: string): string => value.trim().replace(/\s+/g, ' ');

export const normalizeTimeValue = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) {
    return '';
  }

  const [hours = '', minutes = ''] = trimmed.split(':');
  if (!hours || !minutes) {
    return '';
  }

  return `${hours.padStart(2, '0')}:${minutes.slice(0, 2).padStart(2, '0')}`;
};

export const formatTimeLabel = (value: string): string => {
  const normalized = normalizeTimeValue(value);
  return normalized || value;
};

interface ValidationOptions {
  currentId?: string;
  initialValue?: string;
}

export const validateMealSlotName = (
  value: string,
  nameIndex: Map<string, string>,
  { currentId, initialValue }: ValidationOptions = {},
): ValidationResult => {
  const normalized = collapseWhitespace(value);
  if (!normalized) {
    return { isValid: false, error: 'nameRequired' };
  }

  const initialNormalized = initialValue ? collapseWhitespace(initialValue) : null;
  if (initialNormalized && initialNormalized === normalized) {
    return { isValid: false, error: 'noChanges' };
  }

  const existingId = nameIndex.get(normalized.toLowerCase());
  if (existingId && existingId !== currentId) {
    return { isValid: false, error: 'duplicateName' };
  }

  return { isValid: true, normalizedValue: normalized };
};

export const validateMealSlotTime = (
  value: string,
  timeIndex: Map<string, string>,
  { currentId, initialValue }: ValidationOptions = {},
): ValidationResult => {
  const normalized = normalizeTimeValue(value);
  if (!normalized) {
    return { isValid: false, error: 'timeRequired' };
  }

  const initialNormalized = initialValue ? normalizeTimeValue(initialValue) : null;
  if (initialNormalized && initialNormalized === normalized) {
    return { isValid: false, error: 'noChanges' };
  }

  const existingId = timeIndex.get(normalized);
  if (existingId && existingId !== currentId) {
    return { isValid: false, error: 'duplicateTime' };
  }

  return { isValid: true, normalizedValue: normalized };
};
