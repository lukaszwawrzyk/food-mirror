import React from 'react';
import { Link } from '@tanstack/react-router';

import { Button } from '../../../../shared/components/ui/button';
import { ChipGroup } from '../../../../shared/components/layout';
import { useTranslation } from '../../../../core/i18n';

interface HeroSectionProps {
  isAuthenticated: boolean;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ isAuthenticated }) => {
  const { t } = useTranslation();

  const primaryCta = isAuthenticated
    ? { to: '/me', label: t('home.hero.authenticatedCta') }
    : { to: '/register', label: t('home.hero.primaryCta') };

  return (
    <section className="text-center">
      <div className="mb-6 text-7xl">🥗</div>
      <h1 className="mb-4 text-4xl font-bold text-foreground sm:text-5xl">
        {t('home.hero.title')}
      </h1>
      <p className="mx-auto mb-8 max-w-2xl text-lg text-muted-foreground">
        {t('home.hero.subtitle')}
      </p>

      <ChipGroup justify="center">
        <Link to={primaryCta.to}>
          <Button size="lg">{primaryCta.label}</Button>
        </Link>
        {!isAuthenticated ? (
          <Link to="/login" search={{ returnTo: undefined }}>
            <Button variant="outline" size="lg">
              {t('home.hero.secondaryCta')}
            </Button>
          </Link>
        ) : (
          <span className="self-center text-sm text-muted-foreground">{t('home.hero.authenticatedHint')}</span>
        )}
      </ChipGroup>
    </section>
  );
};
