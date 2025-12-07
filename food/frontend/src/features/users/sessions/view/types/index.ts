import { format } from 'date-fns';

import type { UserSessionResponse } from '../../../../../api/gen/types.gen';

export type SessionStatus = 'current' | 'active' | 'revoked';

export interface SessionViewModel extends UserSessionResponse {
  issuedAtDate: Date;
  lastSeenAtDate: Date | null;
  refreshExpiresAtDate: Date;
  revokedAtDate: Date | null;
  status: SessionStatus;
  isCurrent: boolean;
  formattedIssuedAt: string;
  formattedLastSeenAt: string;
  formattedRefreshExpiresAt: string;
  formattedRevokedAt: string;
}

const FALLBACK_DATE = '—';

const parseDate = (value?: string | null): Date | null => {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const formatDateTime = (value: Date | null): string => {
  if (!value) {
    return FALLBACK_DATE;
  }

  try {
    return format(value, 'PPpp');
  } catch {
    return FALLBACK_DATE;
  }
};

export const createSessionViewModel = (
  dto: UserSessionResponse,
  currentSessionId?: string | null,
): SessionViewModel => {
  const issuedAtDate = parseDate(dto.issuedAt) ?? new Date(dto.issuedAt);
  const refreshExpiresAtDate = parseDate(dto.refreshExpiresAt) ?? new Date(dto.refreshExpiresAt);
  const lastSeenAtDate = parseDate(dto.lastSeenAt);
  const revokedAtDate = parseDate(dto.revokedAt);
  const isCurrent = currentSessionId === dto.id;
  const status: SessionStatus = revokedAtDate ? 'revoked' : isCurrent ? 'current' : 'active';

  return {
    ...dto,
    issuedAtDate,
    refreshExpiresAtDate,
    lastSeenAtDate,
    revokedAtDate,
    isCurrent,
    status,
    formattedIssuedAt: formatDateTime(issuedAtDate),
    formattedLastSeenAt: formatDateTime(lastSeenAtDate),
    formattedRefreshExpiresAt: formatDateTime(refreshExpiresAtDate),
    formattedRevokedAt: formatDateTime(revokedAtDate),
  };
};
