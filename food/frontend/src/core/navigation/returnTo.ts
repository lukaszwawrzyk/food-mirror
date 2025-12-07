export const getSafeReturnTo = (value?: string | null): string | undefined => {
  if (!value) {
    return undefined;
  }

  if (!value.startsWith('/') || value.startsWith('//')) {
    return undefined;
  }

  return value;
};
