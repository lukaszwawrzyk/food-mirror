import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import './index.css';

import { queryClient } from './core/query/queryClient';
import { AuthProvider } from './core/auth/AuthProvider';
import { TranslationProvider } from './core/i18n';
import { Toaster } from './shared/components/ui/sonner';
import { routeTree } from './routeTree.gen';
import { ThemeProvider } from './core/theme/ThemeProvider';
import { setupApiClient } from './api/apiClientSetup';

// Configure API client error interceptor
setupApiClient();

const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

const rootElement = document.getElementById('root')!;
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <StrictMode>
      <ThemeProvider>
        <TranslationProvider>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <RouterProvider router={router} />
              <Toaster />
            </AuthProvider>
          </QueryClientProvider>
        </TranslationProvider>
      </ThemeProvider>
    </StrictMode>,
  );
}
