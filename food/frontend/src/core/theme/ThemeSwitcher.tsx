import React, { useCallback, useId, useMemo } from 'react';
import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';

import { useTheme } from './useTheme';
import { useTranslation } from '../i18n';
import { cn } from '../../shared/utils/cn.utils';
import { VStack, HStack } from '../../shared/components/layout';
import { Label } from '../../shared/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../shared/components/ui/select';
import { Button } from '../../shared/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../shared/components/ui/dropdown-menu';
import type { Mode, Theme } from './ThemeContext';

const modeTranslationKeys: Record<Mode, `profile.theme.mode.options.${Mode}`> = {
  light: 'profile.theme.mode.options.light',
  dark: 'profile.theme.mode.options.dark',
  system: 'profile.theme.mode.options.system',
};

const modeIcons: Record<Mode, LucideIcon> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

const themeTranslationKeys: Record<Theme, `profile.theme.accent.options.${Theme}`> = {
  zinc: 'profile.theme.accent.options.zinc',
  emerald: 'profile.theme.accent.options.emerald',
  violet: 'profile.theme.accent.options.violet',
  rose: 'profile.theme.accent.options.rose',
  amber: 'profile.theme.accent.options.amber',
  sky: 'profile.theme.accent.options.sky',
};

const themeSwatches: Record<Theme, string> = {
  zinc: 'oklch(0.552 0.014 285.938)',
  emerald: 'oklch(0.596 0.127 163.225)',
  violet: 'oklch(0.541 0.247 293.009)',
  rose: 'oklch(0.586 0.222 17.585)',
  amber: 'oklch(0.555 0.146 48.998)',
  sky: 'oklch(0.5 0.119 242.749)',
};

const themeOrder: readonly Theme[] = ['zinc', 'emerald', 'violet', 'rose', 'amber', 'sky'];
const modeOrder: readonly Mode[] = ['system', 'light', 'dark'];

type ThemeSwitcherVariant = 'default' | 'compact';

type ThemeSwitcherProps = {
  className?: string;
  variant?: ThemeSwitcherVariant;
  align?: 'start' | 'center' | 'end';
};

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({
  className,
  variant = 'default',
  align = 'start',
}) => {
  const { t } = useTranslation();
  const { mode, resolvedMode, theme, setMode, setTheme } = useTheme();

  const modeDescriptionId = useId();
  const modeSelectId = useId();
  const themeDescriptionId = useId();
  const themeSelectId = useId();

  const modeOptions = useMemo(
    () =>
      modeOrder.map((value) => ({
        value,
        label: t(modeTranslationKeys[value]),
        Icon: modeIcons[value],
      })),
    [t],
  );

  const themeOptions = useMemo(
    () =>
      themeOrder.map((value) => ({
        value,
        label: t(themeTranslationKeys[value]),
        swatch: themeSwatches[value],
      })),
    [t],
  );

  const handleModeChange = useCallback(
    (value: string) => {
      if (modeOrder.includes(value as Mode)) {
        setMode(value as Mode);
      }
    },
    [setMode],
  );

  const handleThemeChange = useCallback(
    (value: string) => {
      if (themeOrder.includes(value as Theme)) {
        setTheme(value as Theme);
      }
    },
    [setTheme],
  );

  if (variant === 'compact') {
    const ModeIcon = mode === 'system' ? modeIcons.system : resolvedMode === 'dark' ? Moon : Sun;

    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className={cn('relative h-10 w-10', className)}
            aria-label={t('profile.theme.compactTrigger')}
          >
            <ModeIcon className="size-4" aria-hidden="true" />
            <span
              className="absolute bottom-1 right-1 size-2 rounded-full border"
              style={{ backgroundColor: themeSwatches[theme], borderColor: 'var(--foreground)' }}
              aria-hidden="true"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align={align} className="w-56">
          <DropdownMenuLabel>{t('profile.theme.mode.title')}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={mode} onValueChange={handleModeChange}>
            {modeOptions.map(({ value, label, Icon }) => (
              <DropdownMenuRadioItem key={value} value={value}>
                <Icon className="mr-2 size-4" aria-hidden="true" />
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>{t('profile.theme.accent.title')}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={theme} onValueChange={handleThemeChange}>
            {themeOptions.map(({ value, label, swatch }) => (
              <DropdownMenuRadioItem key={value} value={value}>
                <span
                  className="mr-2 inline-flex size-3 items-center justify-center rounded-full"
                  style={{ backgroundColor: swatch }}
                  aria-hidden="true"
                />
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <VStack gap={6} className={className}>
      <VStack gap={2}>
        <VStack gap={2}>
          <Label htmlFor={modeSelectId}>{t('profile.theme.mode.title')}</Label>
          <p id={modeDescriptionId} className="text-sm text-muted-foreground">
            {t('profile.theme.mode.description')}
          </p>
        </VStack>
        <Select value={mode} onValueChange={handleModeChange}>
          <SelectTrigger id={modeSelectId} aria-describedby={modeDescriptionId}>
            <SelectValue placeholder={t('profile.theme.mode.placeholder')} />
          </SelectTrigger>
          <SelectContent>
            {modeOptions.map(({ value, label, Icon }) => (
              <SelectItem key={value} value={value}>
                <HStack>
                  <Icon className="size-4" aria-hidden="true" />
                  <span>{label}</span>
                </HStack>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </VStack>

      <VStack gap={2}>
        <VStack gap={2}>
          <Label htmlFor={themeSelectId}>{t('profile.theme.accent.title')}</Label>
          <p id={themeDescriptionId} className="text-sm text-muted-foreground">
            {t('profile.theme.accent.description')}
          </p>
        </VStack>
        <Select value={theme} onValueChange={handleThemeChange}>
          <SelectTrigger id={themeSelectId} aria-describedby={themeDescriptionId}>
            <SelectValue placeholder={t('profile.theme.accent.placeholder')} />
          </SelectTrigger>
          <SelectContent>
            {themeOptions.map(({ value, label, swatch }) => (
              <SelectItem key={value} value={value}>
                <HStack>
                  <span
                    className="size-3 rounded-full"
                    style={{ backgroundColor: swatch }}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </HStack>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </VStack>
    </VStack>
  );
};
