import React from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { AlertTriangle, Monitor } from 'lucide-react';

import { ChipGroup, Page, VStack, HStack } from '../../../../shared/components/layout';
import { Button } from '../../../../shared/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../../shared/components/ui/card';
import { useTranslation } from '../../../../core/i18n';
import { useMediaQuery } from '../../../../shared/hooks/useMediaQuery';
import { InlineStatus } from '../../../../shared/components/feedback/InlineStatus';
import type { SessionViewModel } from './types';
import { useSessions } from './hooks/useSessions';
import {
  LogoutAllDialog,
  RevokeSessionDialog,
  SessionsList,
  SessionsTable,
} from './components';

const DESKTOP_MEDIA_QUERY = '(min-width: 1070px)';

export const SessionsPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isDesktop = useMediaQuery(DESKTOP_MEDIA_QUERY);

  const {
    sessions,
    isLoading,
    isFetching,
    isError,
    refetch,
    revokeSession,
    revokeMutationPending,
    logoutAll,
    logoutAllPending,
  } = useSessions();

  const [sessionToRevoke, setSessionToRevoke] = React.useState<SessionViewModel | null>(null);
  const [isLogoutAllDialogOpen, setLogoutAllDialogOpen] = React.useState(false);

  const handleRequestRevoke = React.useCallback((session: SessionViewModel) => {
    setSessionToRevoke(session);
  }, []);

  const handleCloseRevokeDialog = React.useCallback(() => {
    setSessionToRevoke(null);
  }, []);

  const handleConfirmRevoke = React.useCallback(async () => {
    if (!sessionToRevoke) {
      return;
    }
    try {
      await revokeSession(sessionToRevoke);
      setSessionToRevoke(null);
    } catch {
      // keep dialog open so the user can retry
    }
  }, [revokeSession, sessionToRevoke]);

  const handleOpenLogoutAllDialog = React.useCallback(() => {
    setLogoutAllDialogOpen(true);
  }, []);

  const handleCancelLogoutAll = React.useCallback(() => {
    setLogoutAllDialogOpen(false);
  }, []);

  const handleConfirmLogoutAll = React.useCallback(async () => {
    try {
      await logoutAll();
      setLogoutAllDialogOpen(false);
      navigate({ to: '/login', search: { returnTo: undefined } });
    } catch {
      // leave dialog open for retry
    }
  }, [logoutAll, navigate]);

  const renderContent = () => {
    if (isLoading) {
      return <InlineStatus message={t('sessions.states.loading')} />;
    }

    if (isError) {
      return (
        <VStack align="center" justify="center" className="py-10 text-center">
          <AlertTriangle className="h-10 w-10 text-destructive" aria-hidden="true" />
          <VStack gap={2}>
            <h3 className="text-lg font-semibold text-foreground">{t('sessions.states.errorTitle')}</h3>
            <p className="text-sm text-muted-foreground">{t('sessions.states.errorDescription')}</p>
          </VStack>
          <Button variant="outline" onClick={() => { void refetch(); }} disabled={isFetching}>
            {isFetching ? t('sessions.states.loading') : t('common.retry')}
          </Button>
        </VStack>
      );
    }

    if (!sessions || sessions.length === 0) {
      return (
        <VStack align="center" justify="center" className="py-10 text-center">
          <Monitor className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
          <VStack gap={2}>
            <h3 className="text-lg font-semibold text-foreground">{t('sessions.states.emptyTitle')}</h3>
            <p className="text-sm text-muted-foreground">{t('sessions.states.emptyDescription')}</p>
          </VStack>
        </VStack>
      );
    }

    return isDesktop ? (
      <SessionsTable
        sessions={sessions}
        onRevoke={handleRequestRevoke}
        disableActions={revokeMutationPending}
      />
    ) : (
      <SessionsList
        sessions={sessions}
        onRevoke={handleRequestRevoke}
        disableActions={revokeMutationPending}
      />
    );
  };

  return (
    <Page>
      <Card>
        <CardHeader>
          <HStack gap={4} align="center" justify="between" className="flex-col md:flex-row">
            <VStack gap={2}>
              <CardTitle>{t('sessions.header.title')}</CardTitle>
              <CardDescription>{t('sessions.header.description')}</CardDescription>
            </VStack>
            <ChipGroup>
              <Button variant="ghost" asChild>
                <Link to="/me">{t('sessions.header.backToProfile')}</Link>
              </Button>
              <Button variant="outline" onClick={handleOpenLogoutAllDialog} disabled={logoutAllPending}>
                {t('sessions.actions.logoutAll')}
              </Button>
            </ChipGroup>
          </HStack>
        </CardHeader>
        <CardContent>{renderContent()}</CardContent>
      </Card>

      <RevokeSessionDialog
        session={sessionToRevoke}
        isProcessing={revokeMutationPending}
        onConfirm={handleConfirmRevoke}
        onCancel={handleCloseRevokeDialog}
      />

      <LogoutAllDialog
        isOpen={isLogoutAllDialogOpen}
        isProcessing={logoutAllPending}
        onConfirm={handleConfirmLogoutAll}
        onCancel={handleCancelLogoutAll}
      />
    </Page>
  );
};
