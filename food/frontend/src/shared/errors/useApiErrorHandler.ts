import React from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";

import {
  useTranslation,
  type TranslateParams,
  type TranslationKey,
} from "../../core/i18n";

import { ApiError } from "./ApiError";
import { useApiErrorToast } from "./useApiErrorToast";

type SupportedForm<TFieldValues extends FieldValues> = Pick<
  UseFormReturn<TFieldValues>,
  "getValues" | "setError"
>;

interface UseApiErrorHandlerOptions {
  showToast?: boolean;
}

const isPrimitive = (
  value: unknown
): value is string | number | boolean | null | undefined =>
  typeof value === "string" ||
  typeof value === "number" ||
  typeof value === "boolean" ||
  value === null ||
  value === undefined;

const toTranslateParams = (
  params?: Record<string, unknown>
): TranslateParams | undefined => {
  if (!params) {
    return undefined;
  }

  return Object.entries(params).reduce<TranslateParams>(
    (accumulator, [key, value]) => {
      if (isPrimitive(value)) {
        accumulator[key] = value;
      }
      return accumulator;
    },
    {}
  );
};

export const useApiErrorHandler = <TFieldValues extends FieldValues>(
  form?: SupportedForm<TFieldValues>,
  options?: UseApiErrorHandlerOptions
) => {
  const { t } = useTranslation();
  const showApiError = useApiErrorToast();
  const shouldShowToast = options?.showToast ?? true;

  return React.useCallback(
    (error: unknown) => {
      let hasFieldError = false;

      if (form && error instanceof ApiError) {
        const values = form.getValues() as Record<string, unknown>;
        const trySetError = (candidate: string, message: string): boolean => {
          if (!candidate) {
            return false;
          }
          if (candidate in values) {
            form.setError(candidate as Path<TFieldValues>, { message });
            return true;
          }
          return false;
        };

        // Handle fieldErrors (from validation errors - field -> message mapping)
        if (error.fieldErrors) {
          Object.entries(error.fieldErrors).forEach(([key, message]) => {
            if (trySetError(key, message)) {
              hasFieldError = true;
              return;
            }

            const segments = key.split(".");
            const lastSegment = segments.at(-1);
            if (lastSegment && trySetError(lastSegment, message)) {
              hasFieldError = true;
              return;
            }

            const firstSegment = segments[0];
            if (trySetError(firstSegment, message)) {
              hasFieldError = true;
            }
          });
        }

        // Handle fields (from domain errors - list of field names, use translated messageKey)
        if (error.fields && error.messageKey) {
          const params = toTranslateParams(error.messageParams);
          const message = t(error.messageKey as TranslationKey, params);

          for (const field of error.fields) {
            if (trySetError(field, message)) {
              hasFieldError = true;
            }
          }
        }
      }

      // Only show toast if no field errors were set or showToast is explicitly true
      if (shouldShowToast && !hasFieldError) {
        showApiError(error);
      }
    },
    [form, shouldShowToast, showApiError, t]
  );
};
