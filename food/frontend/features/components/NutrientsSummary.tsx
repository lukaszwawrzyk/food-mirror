import React from 'react';

import { useTranslation } from '../../../core/i18n';
import { cn } from '../../utils/cn.utils';
import { formatCalories, formatMacro } from '../utils/nutrientFormatters';
import type { NutrientValues } from '../types/nutrients.types';

interface NutrientsSummaryProps extends React.HTMLAttributes<HTMLParagraphElement> {
  nutrients: NutrientValues;
}

export const NutrientsSummary: React.FC<NutrientsSummaryProps> = ({
  nutrients,
  className,
  ...props
}) => {
  const { t } = useTranslation();

  return (
    <p className={cn('text-sm text-muted-foreground', className)} {...props}>
      {t('shared.nutrients.summary', {
        kcal: formatCalories(nutrients.kcal),
        protein: formatMacro(nutrients.protein),
        fat: formatMacro(nutrients.fat),
        carbs: formatMacro(nutrients.carbs),
      })}
    </p>
  );
};
