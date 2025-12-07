import React from 'react';
import { Link, useSearch } from '@tanstack/react-router';

import { AuthCard } from '../shared/components/AuthCard';
import { RegisterForm } from './components/RegisterForm';
import { Page } from '../../../../shared/components/layout/Page';
import { useTranslation } from '../../../../core/i18n';

export const RegisterPage: React.FC = () => {
  const search = useSearch({ from: '/register' });
  const { t } = useTranslation();

  return (
    <Page maxWidth="narrow">
      <AuthCard
        title={t('auth.register.title')}
        description={t('auth.register.description')}
      >
        <RegisterForm returnTo={search.returnTo} />
        <div className="mt-6 text-center text-sm text-muted-foreground">
          {t('auth.register.hasAccount')}{' '}
          <Link to="/login" search={{ returnTo: undefined }} className="font-semibold text-foreground hover:underline">
            {t('auth.register.signInLink')}
          </Link>
        </div>
      </AuthCard>
    </Page>
  );
};
