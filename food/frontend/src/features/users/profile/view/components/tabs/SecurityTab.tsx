import React from 'react';
import { Link } from '@tanstack/react-router';

import type { ApiTokenInfo, UserProfile } from '../../../../../../api/gen/types.gen';
import { useTranslation } from '../../../../../../core/i18n';
import { Button } from '../../../../../../shared/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../../../../shared/components/ui/card';
import { Spinner } from '../../../../../../shared/components/ui/spinner';
import { ChipGroup, HStack, VStack } from '../../../../../../shared/components/layout';

interface SecurityTabProps {
  user: UserProfile;
  formatRelativeTime: (value?: string | null) => string;
  onLogout: () => Promise<void> | void;
  onLogoutAll: () => Promise<void> | void;
  onRequestDelete: () => void;
  isLogoutPending: boolean;
  isLogoutAllPending: boolean;
  isDeletePending: boolean;
  apiTokenInfo?: ApiTokenInfo;
  apiTokenLoading: boolean;
  apiTokenFetching: boolean;
  lastToken: string | null;
  onCreateToken: () => Promise<void>;
  onRevokeToken: () => Promise<void>;
  createPending: boolean;
  revokePending: boolean;
}

export const SecurityTab: React.FC<SecurityTabProps> = ({
  user,
  formatRelativeTime,
  onLogout,
  onLogoutAll,
  onRequestDelete,
  isLogoutPending,
  isLogoutAllPending,
  isDeletePending,
  apiTokenInfo,
  apiTokenLoading,
  apiTokenFetching,
  lastToken,
  onCreateToken,
  onRevokeToken,
  createPending,
  revokePending,
}) => {
  const { t } = useTranslation();

  return (
    <VStack>
      {/* Password card */}
      <Card>
        <CardHeader>
          <CardTitle>{t('navigation.changePassword')}</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          <VStack>
            <div>
              <p className="font-medium text-foreground">{t('profile.security.passwordChanged')}</p>
              <p>{formatRelativeTime(user.passwordChangedAt)}</p>
            </div>
            <div className="w-fit">
              <Button variant="outline" asChild>
                <Link to="/me/change-password">{t('navigation.changePassword')}</Link>
              </Button>
            </div>
          </VStack>
        </CardContent>
      </Card>

      {/* Sessions card */}
      <Card>
        <CardHeader>
          <CardTitle>{t('navigation.manageSessions')}</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          <VStack>
            <div>
              <p className="font-medium text-foreground">{t('profile.security.lastSignIn')}</p>
              <p>{formatRelativeTime(user.lastLoginAt)}</p>
            </div>
            <ChipGroup>
              <Button variant="outline" asChild>
                <Link to="/me/sessions">{t('navigation.manageSessions')}</Link>
              </Button>
              <Button variant="ghost" onClick={onLogout} disabled={isLogoutPending}>
                {isLogoutPending ? (
                  <HStack>
                    <Spinner className="h-4 w-4" />
                    {t('navigation.logout')}
                  </HStack>
                ) : (
                  t('navigation.logout')
                )}
              </Button>
              <Button variant="ghost" onClick={onLogoutAll} disabled={isLogoutAllPending}>
                {isLogoutAllPending ? (
                  <HStack>
                    <Spinner className="h-4 w-4" />
                    {t('profile.security.logoutAll')}
                  </HStack>
                ) : (
                  t('profile.security.logoutAll')
                )}
              </Button>
            </ChipGroup>
          </VStack>
        </CardContent>
      </Card>

      {/* API token card */}
      <Card>
        <CardHeader>
          <CardTitle>{t('profile.apiToken.title')}</CardTitle>
          <CardDescription>{t('profile.apiToken.description')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="font-medium text-foreground">{t('profile.apiToken.status')}</p>
                <p>
                  {apiTokenLoading
                    ? t('common.loading')
                    : apiTokenInfo?.isEnabled
                      ? t('profile.apiToken.enabled', {
                          prefix: apiTokenInfo.tokenPrefix ?? '—',
                        })
                      : t('profile.apiToken.disabled')}
                </p>
                <p className="text-xs text-muted-foreground">
                  {apiTokenFetching ? t('common.loading') : null}
                </p>
              </div>
              <div className="flex flex-col gap-2 md:flex-row">
                <Button
                  variant="default"
                  onClick={onCreateToken}
                  disabled={createPending || apiTokenLoading}
                >
                  {createPending
                    ? t('common.loading')
                    : apiTokenInfo?.isEnabled
                      ? t('profile.apiToken.regenerate')
                      : t('profile.apiToken.generate')}
                </Button>
                <Button
                  variant="outline"
                  onClick={onRevokeToken}
                  disabled={revokePending || apiTokenLoading || !apiTokenInfo?.isEnabled}
                >
                  {revokePending ? t('common.loading') : t('profile.apiToken.revoke')}
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              <div>
                <p className="font-medium text-foreground">{t('profile.apiToken.issuedAt')}</p>
                <p>{apiTokenInfo?.issuedAt ? formatRelativeTime(apiTokenInfo.issuedAt) : t('common.unknown')}</p>
              </div>
              <div>
                <p className="font-medium text-foreground">{t('profile.apiToken.lastUsed')}</p>
                <p>{apiTokenInfo?.lastUsedAt ? formatRelativeTime(apiTokenInfo.lastUsedAt) : t('profile.apiToken.neverUsed')}</p>
              </div>
            </div>
          </div>

          {lastToken && (
            <div className="rounded-md border border-primary/30 bg-primary/5 p-3 text-foreground">
              <p className="mb-2 text-sm font-medium text-primary">{t('profile.apiToken.copyLabel')}</p>
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <code className="flex-1 break-all rounded bg-background/80 px-2 py-1 text-sm">{lastToken}</code>
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full md:w-auto"
                  onClick={() => void navigator.clipboard.writeText(lastToken)}
                >
                  {t('profile.apiToken.copy')}
                </Button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{t('profile.apiToken.copyHint')}</p>
            </div>
          )}

          <div className="rounded-md border bg-muted/40 p-3">
            <p className="mb-2 font-medium text-foreground">{t('profile.apiToken.howToTitle')}</p>
            <p className="text-sm text-muted-foreground">{t('profile.apiToken.howToDescription')}</p>
            <div className="mt-2 rounded bg-background px-3 py-2 font-mono text-sm text-foreground">
              {t('profile.apiToken.curlHeader')}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Delete account card (moved from Settings) */}
      <Card>
        <CardHeader>
          <CardTitle>{t('profile.security.deleteAccount')}</CardTitle>
          <CardDescription>{t('profile.delete.confirmation')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={onRequestDelete} disabled={isDeletePending}>
            {isDeletePending ? (
              <HStack>
                <Spinner className="h-4 w-4" />
                {t('profile.security.deleteAccount')}
              </HStack>
            ) : (
              t('profile.security.deleteAccount')
            )}
          </Button>
        </CardContent>
      </Card>
    </VStack>
  );
};
