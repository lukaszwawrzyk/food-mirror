import React from 'react';
import { AlertCircleIcon } from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '../../../../shared/components/ui/alert';
import { useTranslation } from '../../../../core/i18n';
import type { TranslationKey } from '../../../../core/i18n/TranslationProvider';
import { VStack } from '../../../../shared/components/layout';

interface NutritionWarningAlertProps {
  warnings: string[];
}

export const NutritionWarningAlert: React.FC<NutritionWarningAlertProps> = ({ warnings }) => {
  const { t } = useTranslation();

  if (warnings.length === 0) {
    return null;
  }

  return (
    <Alert className="border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-100">
      <AlertCircleIcon className="h-4 w-4" aria-hidden="true" />
      <AlertTitle>{t('products.warnings.title')}</AlertTitle>
      <AlertDescription>
        <VStack asChild>
          <ul className="list-disc pl-5">
            {warnings.map((warning) => (
              <li key={warning}>{t(`products.warnings.${warning}` as TranslationKey)}</li>
            ))}
          </ul>
        </VStack>
      </AlertDescription>
    </Alert>
  );
};
