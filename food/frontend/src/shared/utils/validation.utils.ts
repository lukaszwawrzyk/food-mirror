import type { HttpValidationError } from '../../api/gen/types.gen';

export const extractValidationErrors = (
  error: unknown,
): Record<string, string> => {
  if (!error || typeof error !== 'object') {
    return {};
  }

  const validationError = error as HttpValidationError;
  if (!Array.isArray(validationError.detail)) {
    return {};
  }

  return validationError.detail.reduce<Record<string, string>>((accumulator, current) => {
    const locations = Array.isArray(current.loc) ? current.loc : [];
    const filtered = locations.filter((segment) => typeof segment === 'string') as string[];
    const withoutSource = filtered[0] && ['body', 'query', 'path'].includes(filtered[0])
      ? filtered.slice(1)
      : filtered;
    const field = withoutSource.join('.') || filtered.at(-1);
    if (field) {
      accumulator[field] = current.msg;
    }
    return accumulator;
  }, {});
};
