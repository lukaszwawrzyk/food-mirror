/**
 * Unified unit formatting utilities.
 *
 * Use these functions consistently across the app for formatting
 * quantities and gram values.
 */

/**
 * Formatter for displaying grams with max 2 decimal places.
 * Used for read-only displays and labels.
 */
const displayGramsFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

/**
 * Formatter for input values with max 3 decimal places.
 * Used for form inputs and calculations.
 */
const inputGramsFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 3,
  minimumFractionDigits: 0,
});

/**
 * Normalizes decimal input by replacing commas with dots.
 * Preserves user's input format preference (comma as decimal separator).
 */
export const normalizeDecimalInput = (value: string): string => {
  if (typeof value !== 'string') {
    return '';
  }
  return value.replace(/,/g, '.');
};

/**
 * Parses a string input to a number, handling comma/dot decimal separators.
 * Returns null if the input is empty or invalid.
 * Rounds to max 3 decimal places.
 */
export const parseDecimalInput = (value: string): number | null => {
  const normalized = normalizeDecimalInput(value).trim();
  if (!normalized) {
    return null;
  }

  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed)) {
    return null;
  }

  return Number(parsed.toFixed(3));
};

/**
 * Formats a number for display (max 2 decimal places).
 * Use for read-only displays, labels, summaries.
 */
export const formatDisplayValue = (value: number): string => {
  return displayGramsFormatter.format(value);
};

/**
 * Formats a number for input fields (max 3 decimal places).
 * Use for form values and calculations.
 */
export const formatInputValue = (value: number | string): string => {
  if (typeof value === 'string') {
    const parsed = parseDecimalInput(value);
    return parsed == null ? value : inputGramsFormatter.format(parsed);
  }

  if (!Number.isFinite(value)) {
    return '';
  }

  return inputGramsFormatter.format(value);
};

/**
 * Formats grams value with "g" suffix for display.
 * Example: 150.5 -> "150.5 g"
 */
export const formatGramsWithSuffix = (grams: number): string => {
  return `${displayGramsFormatter.format(grams)} g`;
};


