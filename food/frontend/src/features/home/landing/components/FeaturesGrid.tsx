import React, { useMemo } from 'react';

import { Card } from '../../../../shared/components/ui/card';
import { Grid } from '../../../../shared/components/layout';
import { useTranslation } from '../../../../core/i18n';

export const FeaturesGrid: React.FC = () => {
  const { t } = useTranslation();

  const features = useMemo(
    () => [
      {
        icon: '✨',
        title: t('home.features.management.title'),
        description: t('home.features.management.description'),
      },
      {
        icon: '🏷️',
        title: t('home.features.categorisation.title'),
        description: t('home.features.categorisation.description'),
      },
      {
        icon: '💰',
        title: t('home.features.pricing.title'),
        description: t('home.features.pricing.description'),
      },
    ],
    [t],
  );

  return (
    <Grid gap={6} className="mb-16 md:grid-cols-3">
      {features.map((feature) => (
        <Card key={feature.title} padding="spacious" className="text-center">
          <div className="mb-3 text-4xl">{feature.icon}</div>
          <h3 className="mb-2 text-lg font-semibold text-foreground">{feature.title}</h3>
          <p className="text-sm text-muted-foreground">{feature.description}</p>
        </Card>
      ))}
    </Grid>
  );
};
