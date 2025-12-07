/**
 * Unit selection utilities for handling unit type + gramsPerUnit combinations.
 *
 * Units are represented as composite strings: "unitTypeId:gramsPerUnit"
 * For grams-only selection, use the GRAMS_SELECTION constant.
 */

import { parseDecimalInput, formatInputValue } from "./unitFormatters";

/**
 * Special value representing plain grams (no specific unit type).
 */
export const GRAMS_SELECTION = "grams";

/**
 * Represents a normalized unit option for selection.
 */
export interface UnitOption {
  unitTypeId: string;
  gramsPerUnit: number;
}

/**
 * Normalizes gramsPerUnit to a consistent numeric value.
 */
const normalizeGramsPerUnit = (gramsPerUnit: number | string): number => {
  if (typeof gramsPerUnit === "number") {
    if (!Number.isFinite(gramsPerUnit) || gramsPerUnit <= 0) {
      return 1;
    }
    return Number(gramsPerUnit.toFixed(3));
  }

  const parsed = parseDecimalInput(gramsPerUnit);
  if (parsed == null || parsed <= 0) {
    return 1;
  }

  return parsed;
};

/**
 * Builds a composite selection value from unitTypeId and gramsPerUnit.
 * Returns GRAMS_SELECTION if unitTypeId is null/undefined.
 *
 * @example
 * buildUnitSelectionValue('package', 200) // "package:200"
 * buildUnitSelectionValue(null, 1) // "grams"
 */
export const buildUnitSelectionValue = (
  unitTypeId: string | null | undefined,
  gramsPerUnit: number | string
): string => {
  if (!unitTypeId) {
    return GRAMS_SELECTION;
  }

  const normalizedGramsPerUnit = normalizeGramsPerUnit(gramsPerUnit);
  return `${unitTypeId}:${normalizedGramsPerUnit}`;
};

/**
 * Parses a composite selection value into unitTypeId and gramsPerUnit.
 *
 * @example
 * parseUnitSelectionValue("package:200") // { unitTypeId: "package", gramsPerUnit: 200 }
 * parseUnitSelectionValue("grams") // { unitTypeId: null, gramsPerUnit: 1 }
 */
export const parseUnitSelectionValue = (
  selection: string
): { unitTypeId: string | null; gramsPerUnit: number } => {
  if (!selection || selection === GRAMS_SELECTION) {
    return { unitTypeId: null, gramsPerUnit: 1 };
  }

  const [unitTypeId, gramsRaw] = selection.split(":");
  const parsedGrams = parseDecimalInput(gramsRaw);
  const normalizedGrams =
    parsedGrams == null || parsedGrams <= 0 ? 1 : parsedGrams;

  return {
    unitTypeId: unitTypeId && unitTypeId.length > 0 ? unitTypeId : null,
    gramsPerUnit: normalizedGrams,
  };
};

/**
 * Computes total grams from a quantity and unit selection.
 * Returns empty string if computation fails.
 *
 * @example
 * computeGramsFromQuantity("3", "package:200") // "600"
 * computeGramsFromQuantity("100", "grams") // "100"
 */
export const computeGramsFromQuantity = (
  quantity: string,
  unitSelection: string
): string => {
  const parsedQuantity = parseDecimalInput(quantity);
  if (parsedQuantity == null) {
    return "";
  }

  const { gramsPerUnit } = parseUnitSelectionValue(unitSelection);
  const gramsValue = parsedQuantity * gramsPerUnit;

  if (!Number.isFinite(gramsValue) || gramsValue <= 0) {
    return "";
  }

  return formatInputValue(gramsValue);
};

/**
 * Normalizes a list of unit options, removing duplicates and invalid entries.
 * Optionally preserves a current selection even if not in the original list.
 */
export const normalizeUnitOptions = (
  units:
    | { unitTypeId?: string | null; gramsPerUnit?: number | string | null }[]
    | undefined,
  currentSelection?: string
): UnitOption[] => {
  if (!units) return [];

  const seen = new Set<string>();
  const normalized: UnitOption[] = [];

  for (const unit of units) {
    const gramsPerUnit = parseDecimalInput(`${unit.gramsPerUnit ?? ""}`);
    if (!unit.unitTypeId || gramsPerUnit == null || gramsPerUnit <= 0) {
      continue;
    }
    const key = `${unit.unitTypeId}:${gramsPerUnit}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    normalized.push({
      unitTypeId: unit.unitTypeId,
      gramsPerUnit,
    });
  }

  // Preserve current selection if it's not in the normalized list
  if (currentSelection && currentSelection !== GRAMS_SELECTION) {
    const parsed = parseUnitSelectionValue(currentSelection);
    if (
      parsed.unitTypeId &&
      !normalized.some(
        (unit) =>
          unit.unitTypeId === parsed.unitTypeId &&
          Math.abs(unit.gramsPerUnit - parsed.gramsPerUnit) < 0.0001
      )
    ) {
      normalized.push({
        unitTypeId: parsed.unitTypeId,
        gramsPerUnit: parsed.gramsPerUnit,
      });
    }
  }

  return normalized;
};
