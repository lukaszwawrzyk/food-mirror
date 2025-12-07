import React from 'react';

import { useAuth } from '../../../core/auth/useAuth';
import { Page } from '../../../shared/components/layout/Page';
import { HeroSection } from './components/HeroSection';
import { FeaturesGrid } from './components/FeaturesGrid';
import { DashboardMockup } from './components/DashboardMockup';

export const HomePage: React.FC = () => {
  const { isAuthenticated, user } = useAuth();

  if (isAuthenticated) {
    return <DashboardMockup userName={user?.displayName ?? user?.email ?? ''} />;
  }

  return (
    <Page>
      <HeroSection isAuthenticated={isAuthenticated} />
      <FeaturesGrid />
    </Page>
  );
};
