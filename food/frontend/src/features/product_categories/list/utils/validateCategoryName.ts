import { collapseWhitespace, normalizeForCompare } from './nameNormalization';

export type CategoryNameErrorCode = 'required' | 'duplicate' | 'noChanges';

interface ValidateCategoryNameResult {
  isValid: boolean;
  error?: CategoryNameErrorCode;
  collapsed?: string;
}

export const validateNewName = (
  value: string,
  nameIndex: Map<string, string>,
): ValidateCategoryNameResult => {
  const collapsed = collapseWhitespace(value);

  if (!collapsed) {
    return { isValid: false, error: 'required' };
  }

  const normalized = normalizeForCompare(collapsed);

  if (nameIndex.has(normalized)) {
    return { isValid: false, error: 'duplicate' };
  }

  return { isValid: true, collapsed };
};

export const validateRename = (
  value: string,
  originalName: string,
  nameIndex: Map<string, string>,
): ValidateCategoryNameResult => {
  const collapsed = collapseWhitespace(value);

  if (!collapsed) {
    return { isValid: false, error: 'required' };
  }

  const normalized = normalizeForCompare(collapsed);
  const originalNormalized = normalizeForCompare(originalName);

  if (normalized === originalNormalized) {
    return { isValid: false, error: 'noChanges' };
  }

  const existingId = nameIndex.get(normalized);

  if (existingId) {
    return { isValid: false, error: 'duplicate' };
  }

  return { isValid: true, collapsed };
};
