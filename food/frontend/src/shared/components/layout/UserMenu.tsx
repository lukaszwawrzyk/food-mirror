import React from 'react';
import { Link } from '@tanstack/react-router';
import { Moon, Sun } from 'lucide-react';

import type { UserProfile } from '../../../api/gen/types.gen';
import { useTranslation } from '../../../core/i18n';
import { useTheme } from '../../../core/theme/useTheme';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { Spinner } from '../ui/spinner';
import { Switch } from '../ui/switch';
import { HStack } from './HStack';

const getAvatarSrc = (avatar?: { dataBase64?: string | null; mimeType?: string | null }): string | undefined => {
  if (!avatar?.dataBase64 || !avatar.mimeType) {
    return undefined;
  }
  return `data:${avatar.mimeType};base64,${avatar.dataBase64}`;
};

interface UserMenuProps {
  user: UserProfile;
  onLogout: () => Promise<void> | void;
  isProcessing?: boolean;
}

export const UserMenu: React.FC<UserMenuProps> = ({ user, onLogout, isProcessing = false }) => {
  const { t } = useTranslation();
  const { resolvedMode, setMode } = useTheme();
  const isDarkMode = resolvedMode === 'dark';

  const handleThemeToggle = React.useCallback(
    (checked: boolean) => {
      setMode(checked ? 'dark' : 'light');
    },
    [setMode],
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="inline-flex h-8 w-8 md:h-10 md:w-10 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={t('navigation.accountSection')}
        >
          <Avatar className="h-8 w-8 md:h-10 md:w-10">
            <AvatarImage alt={user.displayName ?? user.email} src={getAvatarSrc(user.avatar ?? undefined)} />
            <AvatarFallback>{user.displayName?.charAt(0)?.toUpperCase() ?? user.email.charAt(0)}</AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>{t('navigation.accountSection')}</DropdownMenuLabel>
        <DropdownMenuItem
          onSelect={(event) => event.preventDefault()}
          className="w-full"
        >
          <HStack justify="between" className="w-full">
            <HStack>
              {isDarkMode ? (
                <Moon className="size-4" aria-hidden="true" />
              ) : (
                <Sun className="size-4" aria-hidden="true" />
              )}
              <span>{t('navigation.darkMode')}</span>
            </HStack>
            <Switch
              checked={isDarkMode}
              onCheckedChange={handleThemeToggle}
              aria-label={t('navigation.darkMode')}
            />
          </HStack>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/me" search={{ tab: undefined }}>
            {t('navigation.profile')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/me" search={{ tab: 'security' }}>
            {t('navigation.security')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/me" search={{ tab: 'settings' }}>
            {t('navigation.settings')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onLogout} disabled={isProcessing}>
          {isProcessing ? <Spinner className="mr-2 h-4 w-4" /> : null}
          {t('navigation.logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
