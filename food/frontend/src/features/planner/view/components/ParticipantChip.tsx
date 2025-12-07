import React from 'react';

import { Avatar, AvatarFallback, AvatarImage } from '../../../../shared/components/ui/avatar';
import { cn } from '../../../../shared/utils/cn.utils';
import type { PlannerParticipantWithAvatar } from '../types';

interface ParticipantChipProps {
  participant: PlannerParticipantWithAvatar;
  portionBadgeLabel: (portion: string) => string;
  zIndex: number;
}

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) {
    return '?';
  }
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const getFallbackColor = (name: string): string => {
  const normalized = name.trim().toLowerCase();
  if (!normalized) {
    return 'hsl(218 15% 60%)';
  }

  let hash = 0;
  for (let index = 0; index < normalized.length; index += 1) {
    hash = normalized.charCodeAt(index) + ((hash << 5) - hash);
  }

  const hue = Math.abs(hash) % 360;
  const saturation = 62;
  const lightness = 45;
  return `hsl(${hue} ${saturation}% ${lightness}%)`;
};

const isDefaultPortion = (portion: string): boolean => {
  const normalized = portion.trim();
  if (normalized === '1' || normalized === '1.0' || normalized === '1.00') {
    return true;
  }

  const parsed = Number.parseFloat(normalized.replace(',', '.'));
  if (Number.isFinite(parsed)) {
    return Math.abs(parsed - 1) < 0.001;
  }

  return false;
};

export const ParticipantChip: React.FC<ParticipantChipProps> = ({
  participant,
  portionBadgeLabel,
  zIndex,
}) => {
  const isDefault = isDefaultPortion(participant.portionLabel);
  const displayText = portionBadgeLabel(participant.portionLabel);
  const fallbackColor = React.useMemo(
    () => getFallbackColor(participant.displayName),
    [participant.displayName],
  );

  // Pure circle avatar for default portions
  if (isDefault) {
    return (
      <Avatar
        className="h-6 w-6 transition-all duration-150 hover:z-[999]"
        style={{ zIndex }}
        title={participant.displayName}
      >
        {participant.avatar?.dataBase64 ? (
          <AvatarImage
            src={`data:${participant.avatar.mimeType};base64,${participant.avatar.dataBase64}`}
            alt={participant.displayName}
          />
        ) : null}
        <AvatarFallback className="text-xs font-semibold text-white" style={{ backgroundColor: fallbackColor }}>
          {getInitials(participant.displayName)}
        </AvatarFallback>
      </Avatar>
    );
  }

  // Pill-shaped chip for non-default portions
  return (
    <div
      className={cn(
        'flex h-6 items-center rounded-full bg-secondary transition-all duration-150 hover:z-[999]',
      )}
      style={{ zIndex }}
      title={`${participant.displayName}: ${displayText}`}
    >
      <Avatar className="h-6 w-6">
        {participant.avatar?.dataBase64 ? (
          <AvatarImage
            src={`data:${participant.avatar.mimeType};base64,${participant.avatar.dataBase64}`}
            alt={participant.displayName}
          />
        ) : null}
        <AvatarFallback
          className="text-xs font-semibold text-white"
          style={{ backgroundColor: fallbackColor }}
        >
          {getInitials(participant.displayName)}
        </AvatarFallback>
      </Avatar>
      <span className="whitespace-nowrap pl-1 pr-2 text-xs font-medium text-secondary-foreground">
        {displayText}
      </span>
    </div>
  );
};
