import React from 'react';
import { Outlet } from '@tanstack/react-router';

import { useMobileLayout } from '../../hooks/useMobileLayout';
import { MobileNavigation } from './MobileNavigation';
import { Navigation } from './Navigation';

export const Layout: React.FC = () => {
  const isMobile = useMobileLayout();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navigation />
      <main className={isMobile ? 'flex-1 pb-16' : 'flex-1'}>
        <Outlet />
      </main>
      {isMobile ? <MobileNavigation /> : null}
    </div>
  );
};
