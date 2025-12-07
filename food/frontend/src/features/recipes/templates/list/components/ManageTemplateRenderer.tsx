import React from 'react';

import type { RecipeTemplateListItemViewOutput } from '../../../../../api/gen/types.gen';
import { TemplateCard } from './TemplateCard';
import type { TemplateListItemVM } from '../../shared/types';
import { mapTemplateToViewModel } from '../../services/templates.queries';

interface ManageTemplateRendererProps {
  template: RecipeTemplateListItemViewOutput;
  detailLabel: string;
  onKeyDown?: (event: React.KeyboardEvent<HTMLDivElement>) => void;
}

export const ManageTemplateRenderer = React.forwardRef<
  HTMLDivElement,
  ManageTemplateRendererProps
>(({ template, detailLabel, onKeyDown }, ref) => {
  const viewModel = React.useMemo<TemplateListItemVM>(() => mapTemplateToViewModel(template), [template]);

  return (
    <TemplateCard
      ref={ref}
      template={viewModel}
      detailLabel={detailLabel}
      onKeyDown={onKeyDown}
    />
  );
});

ManageTemplateRenderer.displayName = 'ManageTemplateRenderer';
