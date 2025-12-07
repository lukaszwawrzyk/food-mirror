import React from 'react';
import { CalendarIcon, ClockIcon, Drumstick, ExternalLink, Loader2, MoreVertical, SparklesIcon } from 'lucide-react';

import type { EatingPlanRecipeTemplateViewOutput } from '../../../../../api/gen/types.gen';
import { ListItemCard } from '../../../../../shared/components/cards';
import { CookidooBadge } from '../../../../../shared/components/CookidooBadge';
import { OvernightBadge } from '../../../../../shared/components/OvernightBadge';
import { Button } from '../../../../../shared/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../../../shared/components/ui/dropdown-menu';
import { VStack } from '../../../../../shared/components/layout';
import { cn } from '../../../../../shared/utils/cn.utils';
import { formatRelativeTime } from '../../../../../shared/utils/date.utils';
import { useTranslation } from '../../../../../core/i18n';
import { formatAverageCookDuration } from './AverageCookDurationBadge';

interface PlannerTemplateRendererProps {
  template: EatingPlanRecipeTemplateViewOutput;
  miniSelectorLabel: string;
  autoPlaceLabel: string;
  previewLabel: string;
  onOpenMiniSelector?: (template: EatingPlanRecipeTemplateViewOutput) => void;
  onQuickAutoPlace?: (template: EatingPlanRecipeTemplateViewOutput) => void;
  onPreview?: (template: EatingPlanRecipeTemplateViewOutput) => void;
  isMiniSelectorActive?: boolean;
  isAutoPlacePending?: boolean;
}

export const PlannerTemplateRenderer: React.FC<PlannerTemplateRendererProps> = ({
  template,
  miniSelectorLabel,
  autoPlaceLabel,
  previewLabel,
  onOpenMiniSelector,
  onQuickAutoPlace,
  onPreview,
  isMiniSelectorActive = false,
  isAutoPlacePending = false,
}) => {
  const { t, dateFnsLocale } = useTranslation();

  const lastEatenTime = template.lastEatenAt
    ? formatRelativeTime(template.lastEatenAt, dateFnsLocale)
    : t('recipes.planner.library.lastEatenNever');
  const cookDurationLabel = formatAverageCookDuration(template.averageCookDurationSec);

  const buildImageSrc = (image?: { base64?: string | null; mimeType?: string | null } | null) =>
    image?.base64 && image?.mimeType ? `data:${image.mimeType};base64,${image.base64}` : null;

  const thumbnailUrl = buildImageSrc(template.thumbnail ?? null);
  const menuAriaLabel = t('recipes.planner.library.actions.menuAria', { name: template.name });

  return (
    <ListItemCard
      className={cn(
        'p-0 transition',
        isMiniSelectorActive && 'border-primary/60 shadow-sm ring-1 ring-primary/20',
      )}
      role="listitem"
    >
      <div className="flex gap-0 overflow-hidden items-stretch">
        {/* Column 1: Thumbnail - flush, fills height */}
        {thumbnailUrl ? (
          <div className="relative w-16 flex-shrink-0 overflow-hidden rounded-tl-lg bg-muted self-stretch">
            <img
              src={thumbnailUrl}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
        ) : null}

        {/* Column 2: Content - flex container with centered items */}
        <div className="relative flex-1 flex items-center p-3 min-w-0">
            <VStack gap={2} className="min-w-0 flex-1">
            {/* Title - allow wrap */}
            <span className="text-sm font-semibold text-foreground">{template.name}</span>

            {/* Chips/Badges */}
              <div className="flex w-full items-center gap-2 text-xs">
                <div className="inline-flex items-center gap-3 text-muted-foreground whitespace-nowrap">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <Drumstick className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{lastEatenTime}</span>
                  </span>
                  {cookDurationLabel ? (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      <ClockIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{cookDurationLabel}</span>
                    </span>
                  ) : null}
                </div>

                <div className="ml-auto inline-flex items-center gap-2 justify-end shrink-0">
                  {template.overnightCook ? (
                    <OvernightBadge label={t('recipes.templates.form.overnightCookLabel')} />
                  ) : null}
                  {template.cookidooName ? (
                    <CookidooBadge label={t('recipes.templates.badges.cookidoo')} />
                  ) : null}
                </div>
              </div>
          </VStack>

          {/* Actions menu - pinned to top right */}
          <div className="absolute right-2 top-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="h-6 w-6"
                  aria-label={menuAriaLabel}
                  onPointerDown={(event) => {
                    event.stopPropagation();
                  }}
                  onClick={(event) => {
                    event.stopPropagation();
                  }}
                >
                  {isAutoPlacePending ? (
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-hidden="true" />
                  ) : (
                    <MoreVertical className="h-4 w-4" aria-hidden="true" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem
                  onSelect={() => {
                    onOpenMiniSelector?.(template);
                  }}
                >
                  <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  {miniSelectorLabel}
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={isAutoPlacePending}
                  onSelect={() => {
                    onQuickAutoPlace?.(template);
                  }}
                >
                  {isAutoPlacePending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-muted-foreground" aria-hidden="true" />
                  ) : (
                    <SparklesIcon className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  )}
                  {autoPlaceLabel}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    onPreview?.(template);
                  }}
                >
                  <ExternalLink className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  {previewLabel}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </ListItemCard>
  );
};
