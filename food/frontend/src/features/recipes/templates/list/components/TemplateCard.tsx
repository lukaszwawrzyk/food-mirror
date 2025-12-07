import React from 'react';
import { Link } from '@tanstack/react-router';

import { ListItemCard } from '../../../../../shared/components/cards';
import { CookidooBadge } from '../../../../../shared/components/CookidooBadge';
import { OvernightBadge } from '../../../../../shared/components/OvernightBadge';
import { HStack, VStack } from '../../../../../shared/components/layout';
import { cn } from '../../../../../shared/utils/cn.utils';
import type { TemplateListItemVM } from '../../shared/types';
import { AverageCookDurationBadge } from '../../shared/components/AverageCookDurationBadge';
import { NutrientsSummary } from '../../../../nutrients';
import { useTranslation } from '../../../../../core/i18n';

interface TemplateCardProps {
  template: TemplateListItemVM;
  detailLabel: string;
  onKeyDown?: (event: React.KeyboardEvent<HTMLDivElement>) => void;
}

export const TemplateCard = React.forwardRef<HTMLDivElement, TemplateCardProps>(
  ({ template, detailLabel, onKeyDown }, ref) => {
    const { t } = useTranslation();
    const buildImageSrc = (image?: { base64?: string | null; mimeType?: string | null } | null) =>
      image?.base64 && image?.mimeType ? `data:${image.mimeType};base64,${image.base64}` : null;

    const thumbnailUrl = buildImageSrc(template.thumbnail ?? null);

    return (
      <ListItemCard
        ref={ref}
        tabIndex={0}
        role="listitem"
        interactive
        onKeyDown={onKeyDown}
        className={cn('hover:shadow-md transition-shadow')}
      >
        <Link
          to="/recipes/templates/$templateId"
          params={{ templateId: template.id }}
        >
          <HStack gap={4} align="start">
            {thumbnailUrl ? (
              <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                <img
                  src={thumbnailUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </div>
            ) : null}
            <VStack gap={2} className="flex-1 min-w-0">
              <HStack gap={2} align="center" wrap className="items-center">
                <h3 className="text-lg font-semibold text-foreground">
                  {template.name}
                </h3>
                <AverageCookDurationBadge durationSeconds={template.averageCookDurationSec} />
                {template.overnightCook ? (
                  <OvernightBadge label={t('recipes.templates.form.overnightCookLabel')} />
                ) : null}
                {template.cookidooName ? (
                  <CookidooBadge label={t('recipes.templates.badges.cookidoo')} />
                ) : null}
              </HStack>
              <NutrientsSummary
                nutrients={template.nutrients}
                aria-label={detailLabel}
              />
            </VStack>
          </HStack>
        </Link>
      </ListItemCard>
    );
  },
);

TemplateCard.displayName = 'TemplateCard';
