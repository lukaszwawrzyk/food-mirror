import React, { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { toast } from 'sonner';

import { useAuth } from '../../../../core/auth/useAuth';
import type { UpdateProfileRequest, UserProfile } from '../../../../api/gen/types.gen';
import { useTranslation } from '../../../../core/i18n';
import type { AvatarValue } from '../../shared/components/avatar/AvatarUploader';
import { Page } from '../../../../shared/components/layout/Page';
import { ProfileView } from './components/ProfileView';
import type { ProfileFormValues } from './types/profileForm.types';
import { useApiErrorHandler } from '../../../../shared/errors/useApiErrorHandler';
import { readProfileApiMeGetQueryKey } from '../../../../api/gen/@tanstack/react-query.gen';
import {
  DEFAULT_PROFILE_TAB,
  isProfileTabId,
  type ProfileTabId,
} from './constants/profileTabs';
import { useApiToken } from './hooks/useApiToken';

const avatarSchema = z
  .object({
    dataBase64: z.string(),
    mimeType: z.string(),
    width: z.number().optional().nullable(),
    height: z.number().optional().nullable(),
  })
  .nullable()
  .optional();

const createAvatarValue = (avatar?: { dataBase64?: string | null; mimeType?: string | null; width?: number | null; height?: number | null }): AvatarValue | null => {
  if (!avatar?.dataBase64 || !avatar.mimeType) {
    return null;
  }
  return {
    dataBase64: avatar.dataBase64,
    mimeType: avatar.mimeType,
    width: avatar.width ?? undefined,
    height: avatar.height ?? undefined,
  };
};

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const search = useSearch({ from: '/me/' }) as Record<string, unknown> | undefined;
  const { user, updateProfile, logout, logoutAll, softDeleteAccount } = useAuth();
  const { t, language, setLanguage, availableLanguages, dateFnsLocale } = useTranslation();
  const queryClient = useQueryClient();
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(user ?? null);
  const apiToken = useApiToken();

  const schema = useMemo(
    () =>
      z.object({
        displayName: z
          .string()
          .min(1, t('profile.validation.displayNameRequired'))
          .max(120, t('profile.validation.displayNameLength'))
          .transform((value) => value.trim()),
        avatar: avatarSchema,
      }),
    [t],
  );

  const resolver = useMemo(() => zodResolver(schema), [schema]);

  const form = useForm<ProfileFormValues>({
    resolver,
    defaultValues: {
      displayName: user?.displayName ?? '',
      avatar: createAvatarValue(user?.avatar ?? undefined),
    },
  });

  const handleApiError = useApiErrorHandler(form);

  useEffect(() => {
    setCurrentUser(user ?? null);
  }, [user]);

  const profileQueryKey = readProfileApiMeGetQueryKey();

  const initialAvatar = useMemo(
    () => createAvatarValue(currentUser?.avatar ?? undefined),
    [currentUser?.avatar],
  );

  useEffect(() => {
    form.reset({
      displayName: currentUser?.displayName ?? '',
      avatar: createAvatarValue(currentUser?.avatar ?? undefined),
    });
  }, [currentUser?.avatar, currentUser?.displayName, form]);

  const languageOptions = useMemo(
    () =>
      availableLanguages.map((code) => ({
        value: code,
        label: t(`profile.language.options.${code}` as const),
      })),
    [availableLanguages, t],
  );

  const [isLoggingOut, setLoggingOut] = useState(false);
  const [isLoggingOutAll, setLoggingOutAll] = useState(false);
  const [isDeletingAccount, setDeletingAccount] = useState(false);

  const activeTab = React.useMemo<ProfileTabId>(() => {
    const tab = search?.tab;
    if (isProfileTabId(tab)) {
      return tab;
    }
    return DEFAULT_PROFILE_TAB;
  }, [search]);

  const handleTabChange = React.useCallback(
    (next: ProfileTabId) => {
      if (next === activeTab) {
        return;
      }

      void navigate({
        to: '/me',
        search: (current) => {
          const previous = {
            ...(current as Record<string, unknown> | undefined),
          } as Record<string, unknown>;
          if (next === DEFAULT_PROFILE_TAB) {
            delete previous.tab;
            return previous;
          }

          return {
            ...previous,
            tab: next,
          };
        },
        replace: true,
      });
    },
    [activeTab, navigate],
  );

  const updateProfileMutation = useMutation<
    UserProfile,
    unknown,
    UpdateProfileRequest,
    { previousUser: UserProfile | null }
  >({
    mutationFn: async (payload) => updateProfile(payload),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: profileQueryKey });

      const previousUser =
        queryClient.getQueryData<UserProfile>(profileQueryKey) ?? currentUser ?? null;

      const optimisticUser = previousUser ? { ...previousUser } : null;

      if (optimisticUser) {
        if (payload.displayName != null) {
          optimisticUser.displayName = payload.displayName;
        }
        if (payload.avatar) {
          const avatarPayload = payload.avatar;
          if (avatarPayload?.dataBase64) {
            optimisticUser.avatar = {
              dataBase64: avatarPayload.dataBase64,
              mimeType: avatarPayload.mimeType ?? optimisticUser.avatar?.mimeType ?? '',
              width: avatarPayload.width ?? null,
              height: avatarPayload.height ?? null,
            };
          } else if (avatarPayload) {
            optimisticUser.avatar = null;
          }
        }

        queryClient.setQueryData(profileQueryKey, optimisticUser);
        setCurrentUser(optimisticUser);
      }

      return { previousUser };
    },
    onError: (error, _payload, context) => {
      const fallbackUser = context?.previousUser ?? currentUser;
      if (fallbackUser) {
        queryClient.setQueryData(profileQueryKey, fallbackUser);
        setCurrentUser(fallbackUser);
        form.reset(
          {
            displayName: fallbackUser.displayName,
            avatar: createAvatarValue(fallbackUser.avatar ?? undefined),
          },
          { keepErrors: true, keepDirty: false, keepDirtyValues: false },
        );
      }
      handleApiError(error);
    },
    onSuccess: (data) => {
      setCurrentUser(data);
      form.reset(
        {
          displayName: data.displayName,
          avatar: createAvatarValue(data.avatar ?? undefined),
        },
        { keepErrors: false, keepDirty: false, keepDirtyValues: false },
      );
      toast.success(t('profile.toasts.updated'));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey });
    },
  });

  const handleSubmit = async (values: ProfileFormValues) => {
    const payload: UpdateProfileRequest = {};
    if (values.displayName !== currentUser?.displayName) {
      payload.displayName = values.displayName;
    }

    const avatarChanged = JSON.stringify(values.avatar) !== JSON.stringify(initialAvatar);
    if (avatarChanged) {
      payload.avatar = values.avatar
        ? {
            dataBase64: values.avatar.dataBase64,
            mimeType: values.avatar.mimeType,
            width: values.avatar.width ?? null,
            height: values.avatar.height ?? null,
          }
        : {
            dataBase64: null,
            mimeType: null,
            width: null,
            height: null,
          };
    }

    if (Object.keys(payload).length === 0) {
      toast.info(t('profile.toasts.noChanges'));
      return;
    }

    await updateProfileMutation.mutateAsync(payload);
  };

  if (!user) {
    return null;
  }

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate({ to: '/login', search: { returnTo: undefined } });
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoggingOut(false);
    }
  };

  const handleLogoutAll = async () => {
    setLoggingOutAll(true);
    try {
      await logoutAll();
      navigate({ to: '/login', search: { returnTo: undefined } });
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoggingOutAll(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await softDeleteAccount();
      toast.success(t('profile.delete.success'));
      navigate({ to: '/account-deleted' });
    } catch (error) {
      handleApiError(error);
    } finally {
      setDeletingAccount(false);
    }
  };


  const formatRelativeTime = (value?: string | null): string => {
    if (!value) {
      return t('common.unknown');
    }
    return t('profile.relativeTime', {
      distance: formatDistanceToNow(new Date(value), { locale: dateFnsLocale }),
    });
  };

  return (
    <Page>
      <ProfileView
        form={form}
        onSubmit={handleSubmit}
        isSubmitting={updateProfileMutation.isPending}
        user={currentUser ?? user}
        onLogout={handleLogout}
        onLogoutAll={handleLogoutAll}
        onDeleteAccount={handleDeleteAccount}
        isLogoutPending={isLoggingOut}
        isLogoutAllPending={isLoggingOutAll}
        isDeletePending={isDeletingAccount}
        language={language}
        languageOptions={languageOptions}
        onLanguageChange={setLanguage}
        formatRelativeTime={formatRelativeTime}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        apiTokenInfo={apiToken.info}
        apiTokenLoading={apiToken.isLoading}
        apiTokenFetching={apiToken.isFetching}
        lastToken={apiToken.lastToken}
        onCreateToken={apiToken.createToken}
        onRevokeToken={apiToken.revokeToken}
        createPending={apiToken.createPending}
        revokePending={apiToken.revokePending}
      />
    </Page>
  );
};
