import React from 'react';

import type { UserView } from '../../../../api/gen/types.gen';
import type { PlannerParticipantVM, PlannerParticipantWithAvatar } from '../types';
import { useAuth } from '../../../../core/auth/useAuth';

export const useParticipantAvatars = (
  participants: PlannerParticipantVM[],
  users: UserView[],
): PlannerParticipantWithAvatar[] => {
  const { user: currentUser } = useAuth();

  return React.useMemo(() => {
    const userMap = new Map(users.map((user) => [user.id, user]));

    const participantsWithAvatars = participants.map((participant) => {
      const user = userMap.get(participant.userId);
      return {
        ...participant,
        avatar: user?.avatar ?? null,
      };
    });

    // Sort: logged-in user first, then others alphabetically by displayName
    return participantsWithAvatars.sort((a, b) => {
      const aIsCurrentUser = currentUser && a.userId === currentUser.id;
      const bIsCurrentUser = currentUser && b.userId === currentUser.id;

      // If one is the current user, prioritize them
      if (aIsCurrentUser && !bIsCurrentUser) return -1;
      if (!aIsCurrentUser && bIsCurrentUser) return 1;

      // Otherwise, sort alphabetically by displayName
      return a.displayName.localeCompare(b.displayName);
    });
  }, [participants, users, currentUser]);
};
