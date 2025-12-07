import { collapseWhitespace, normalizeForCompare } from './nameNormalization';

export type LocationValidationError = 'required' | 'duplicate' | 'noChanges';

interface ValidateLocationNameResult {
  isValid: boolean;
  error?: LocationValidationError;
  normalizedValue?: string;
}

interface ValidationContext {
  currentId: string;
  initialValue: string;
}

export const validateLocationName = (
  value: string,
  nameIndex: Map<string, string>,
  context: ValidationContext,
): ValidateLocationNameResult => {
  const collapsed = collapseWhitespace(value);

  if (!collapsed) {
    return { isValid: false, error: 'required' };
  }

  const normalized = normalizeForCompare(collapsed);
  const originalNormalized = normalizeForCompare(context.initialValue);

  if (normalized === originalNormalized) {
    return { isValid: false, error: 'noChanges' };
  }

  const existingId = nameIndex.get(normalized);

  if (existingId && existingId !== context.currentId) {
    return { isValid: false, error: 'duplicate' };
  }

  return { isValid: true, normalizedValue: collapsed };
};

export const validateNewLocationName = (
  value: string,
  nameIndex: Map<string, string>,
): ValidateLocationNameResult => {
  const collapsed = collapseWhitespace(value);

  if (!collapsed) {
    return { isValid: false, error: 'required' };
  }

  const normalized = normalizeForCompare(collapsed);

  if (nameIndex.has(normalized)) {
    return { isValid: false, error: 'duplicate' };
  }

  return { isValid: true, normalizedValue: collapsed };
};
