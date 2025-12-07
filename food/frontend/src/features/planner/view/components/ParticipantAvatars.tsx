import React from 'react';

import type { PlannerParticipantWithAvatar } from '../types';
import { ParticipantChip } from './ParticipantChip';

interface ParticipantAvatarsProps {
  participants: PlannerParticipantWithAvatar[];
  portionBadgeLabel: (portion: string) => string;
}

export const ParticipantAvatars: React.FC<ParticipantAvatarsProps> = ({
  participants,
  portionBadgeLabel,
}) => {
  if (participants.length === 0) {
    return null;
  }

  return (
    <div className="flex -space-x-2">
      {participants.map((participant, index) => (
        <ParticipantChip
          key={participant.entryId}
          participant={participant}
          portionBadgeLabel={portionBadgeLabel}
          zIndex={participants.length - index}
        />
      ))}
    </div>
  );
};
