import React from 'react';

import type { SessionViewModel } from '../types';
import { SessionItem } from './SessionItem';
import { VStack } from '../../../../../shared/components/layout';

interface SessionsListProps {
  sessions: SessionViewModel[];
  onRevoke: (session: SessionViewModel) => void;
  disableActions?: boolean;
}

export const SessionsList: React.FC<SessionsListProps> = ({
  sessions,
  onRevoke,
  disableActions = false,
}) => {
  return (
    <VStack>
      {sessions.map((session) => (
        <SessionItem
          key={session.id}
          session={session}
          onRevoke={onRevoke}
          disableActions={disableActions}
        />
      ))}
    </VStack>
  );
};
