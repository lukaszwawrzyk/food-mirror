import React from 'react';
import { toast } from 'sonner';

import { useTranslation, type TranslateParams, type TranslationKey } from '../../core/i18n';

import { ApiError } from './ApiError';

const isPrimitive = (value: unknown): value is string | number | boolean | null | undefined =>
  typeof value === 'string' ||
  typeof value === 'number' ||
  typeof value === 'boolean' ||
  value === null ||
  value === undefined;

const toTranslateParams = (params?: Record<string, unknown>): TranslateParams | undefined => {
  if (!params) {
    return undefined;
  }

  return Object.entries(params).reduce<TranslateParams>((accumulator, [key, value]) => {
    if (isPrimitive(value)) {
      accumulator[key] = value;
    }
    return accumulator;
  }, {});
};

export const useApiErrorToast = () => {
  const { t } = useTranslation();

  return React.useCallback(
    (error: unknown) => {
      if (error instanceof ApiError) {
        if (error.messageKey) {
          const params = toTranslateParams(error.messageParams);
          toast.error(t(error.messageKey as TranslationKey, params));
          return;
        }

        if (error.message) {
          toast.error(error.message);
          return;
        }
      }

      toast.error(t('internal.error'));
    },
    [t],
  );
};

