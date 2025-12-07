import type { AvatarValue } from '../../../shared/components/avatar/AvatarUploader';

export type ProfileFormValues = {
  displayName: string;
  avatar?: AvatarValue | null;
};
