export const collapseWhitespace = (value: string): string => value.trim().replace(/\s+/g, ' ');

export const normalizeForCompare = (value: string): string => collapseWhitespace(value).toLowerCase();
