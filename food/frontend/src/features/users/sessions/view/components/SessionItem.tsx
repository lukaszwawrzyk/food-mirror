import React from 'react';
import { ShieldAlert } from 'lucide-react';

import { useTranslation } from '../../../../../core/i18n';
import { Badge } from '../../../../../shared/components/ui/badge';
import { Button } from '../../../../../shared/components/ui/button';
import { ListItemCard } from '../../../../../shared/components/cards';
import { cn } from '../../../../../shared/utils/cn.utils';
import type { SessionViewModel } from '../types';
import { HStack, VStack } from '../../../../../shared/components/layout';

interface SessionItemProps {
  session: SessionViewModel;
  onRevoke: (session: SessionViewModel) => void;
  disableActions?: boolean;
}

export const SessionItem: React.FC<SessionItemProps> = ({
  session,
  onRevoke,
  disableActions = false,
}) => {
  const { t } = useTranslation();

  const deviceLabel = session.userAgent ?? t('sessions.table.unknownDevice');

  const statusLabel = React.useMemo(() => {
    if (session.status === 'revoked') {
      return t('sessions.status.revokedWithTime', { timestamp: session.formattedRevokedAt });
    }
    if (session.status === 'current') {
      return t('sessions.status.current');
    }
    return t('sessions.status.active');
  }, [session.formattedRevokedAt, session.status, t]);

  const badgeVariant = session.status === 'revoked'
    ? 'destructive'
    : session.status === 'current'
      ? 'default'
      : 'secondary';

  const badgeLabel = React.useMemo(() => {
    if (session.status === 'revoked') {
      return t('sessions.status.revoked');
    }
    if (session.status === 'current') {
      return t('sessions.status.current');
    }
    return t('sessions.status.active');
  }, [session.status, t]);

  const handleRevoke = React.useCallback(() => {
    onRevoke(session);
  }, [onRevoke, session]);

  return (
    <ListItemCard
      className={cn(
        'transition-shadow',
        session.status === 'revoked' ? 'opacity-90' : undefined,
      )}
    >
      <HStack align="start" justify="between" className="flex-col sm:flex-row">
        <VStack gap={2}>
          <p className="text-base font-medium leading-6 text-foreground">{deviceLabel}</p>
          <p className="text-sm text-muted-foreground">{statusLabel}</p>
        </VStack>
        <Badge variant={badgeVariant} className="w-fit">
          {badgeLabel}
        </Badge>
      </HStack>
      <VStack className="mt-4" gap={2}>
        <HStack justify="between" align="start">
          <dt className="text-muted-foreground">{t('sessions.table.issued')}</dt>
          <dd className="font-medium text-foreground">{session.formattedIssuedAt}</dd>
        </HStack>
        <HStack justify="between" align="start">
          <dt className="text-muted-foreground">{t('sessions.table.lastSeen')}</dt>
          <dd className="font-medium text-foreground">{session.formattedLastSeenAt}</dd>
        </HStack>
        <HStack justify="between" align="start">
          <dt className="text-muted-foreground">{t('sessions.table.refreshExpires')}</dt>
          <dd className="font-medium text-foreground">{session.formattedRefreshExpiresAt}</dd>
        </HStack>
        {session.status === 'revoked' ? (
          <HStack justify="between" align="start" className="text-destructive">
            <dt>
              <HStack className="font-medium">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                {t('sessions.table.status')}
              </HStack>
            </dt>
            <dd className="font-medium">{session.formattedRevokedAt}</dd>
          </HStack>
        ) : null}
      </VStack>
      <Button
        className="mt-4 w-full sm:w-auto"
        variant="outline"
        disabled={session.isCurrent || session.status === 'revoked' || disableActions}
        onClick={handleRevoke}
      >
        {t('sessions.actions.revoke')}
      </Button>
    </ListItemCard>
  );
};
