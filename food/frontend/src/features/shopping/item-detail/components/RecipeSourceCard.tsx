import React from 'react';
import type { ImageView } from '../../../../api/gen/types.gen';
import { Card } from '../../../../shared/components/ui/card';
import { HStack, VStack } from '../../../../shared/components/layout';
import { Drumstick } from 'lucide-react';
import { formatDateRange } from '../utils/dateRange.utils';
import { groupContinuousDates } from '../utils/dateRange.utils';
import type { Locale } from 'date-fns';

interface RecipeSourceCardProps {
  recipeName: string;
  dates: string[];
  totalServings: number;
  totalGrams: number;
  locale: Locale;
  labels: {
    servings: string;
    quantity: string;
  };
  imageThumbnail?: ImageView | null;
}

const formatQuantity = (grams: number): string => {
  // Handle edge cases
  if (!isFinite(grams) || isNaN(grams)) {
    return '0 g';
  }
  
  if (grams >= 1000) {
    const kg = grams / 1000;
    return `${kg.toFixed(kg % 1 === 0 ? 0 : 1)} kg`;
  }
  return `${Math.round(grams)} g`;
};

const formatServings = (servings: number): string => {
  // Handle edge cases
  if (!isFinite(servings) || isNaN(servings)) {
    return '0';
  }
  
  if (servings % 1 === 0) {
    return servings.toString();
  }
  return servings.toFixed(1);
};

export const RecipeSourceCard: React.FC<RecipeSourceCardProps> = ({
  recipeName,
  dates,
  totalServings,
  totalGrams,
  locale,
  labels,
  imageThumbnail,
}) => {
  // Group dates into continuous ranges for display
  const dateRanges = React.useMemo(() => {
    if (dates.length === 0) {
      return [];
    }
    const groups = groupContinuousDates(dates);
    return groups.map(group => formatDateRange(group.startDate, group.endDate, locale));
  }, [dates, locale]);

  return (
    <Card padding="compact" shadow="default" className="w-full">
      <HStack gap={4} align="start">
        {imageThumbnail?.base64 && imageThumbnail?.mimeType ? (
          <img
            src={`data:${imageThumbnail.mimeType};base64,${imageThumbnail.base64}`}
            alt={recipeName}
            className="h-12 w-12 rounded-md object-cover flex-shrink-0"
          />
        ) : (
          <div className="h-12 w-12 rounded-md bg-muted flex items-center justify-center flex-shrink-0">
            <Drumstick className="h-6 w-6 text-muted-foreground" />
          </div>
        )}
        <VStack gap={2} className="flex-1 min-w-0">
          <h4 className="font-medium text-sm text-foreground">{recipeName}</h4>
          
          <div className="flex flex-col gap-1 text-xs text-muted-foreground">
            {dateRanges.map((range, idx) => (
              <div key={idx}>{range}</div>
            ))}
          </div>

          <div className="flex gap-4 text-xs">
            <div className="flex items-center gap-1">
              <span className="text-muted-foreground">{labels.servings}:</span>
              <span className="font-medium text-foreground">{formatServings(totalServings)}</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-muted-foreground">{labels.quantity}:</span>
              <span className="font-medium text-foreground">{formatQuantity(totalGrams)}</span>
            </div>
          </div>
        </VStack>
      </HStack>
    </Card>
  );
};

