import React from 'react';
import { Link, useSearch } from '@tanstack/react-router';

import { AuthCard } from '../shared/components/AuthCard';
import { LoginForm } from './components/LoginForm';
import { Page } from '../../../../shared/components/layout/Page';
import { useTranslation } from '../../../../core/i18n';

export const LoginPage: React.FC = () => {
  const search = useSearch({ from: '/login' });
  const { t } = useTranslation();

  return (
    <Page maxWidth="narrow">
      <AuthCard
        title={t('auth.login.title')}
        description={t('auth.login.description')}
      >
        <LoginForm returnTo={search.returnTo} />
        <div className="mt-6 text-center text-sm text-muted-foreground">
          {t('auth.login.noAccount')}{' '}
          <Link to="/register" search={{ returnTo: undefined }} className="font-semibold text-foreground hover:underline">
            {t('auth.login.createAccountLink')}
          </Link>
        </div>
      </AuthCard>
    </Page>
  );
};
