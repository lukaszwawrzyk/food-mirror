import React from 'react';
import { ImageUp, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import type { AvatarRequest, AvatarUpdateRequest } from '../../../../../api/gen/types.gen';
import { Button } from '../../../../../shared/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../../../../../shared/components/ui/avatar';
import { VStack, HStack, ChipGroup } from '../../../../../shared/components/layout';
import { useTranslation } from '../../../../../core/i18n';

export type AvatarValue = Pick<AvatarRequest, 'dataBase64' | 'mimeType' | 'width' | 'height'>;

interface AvatarUploaderProps {
  value?: AvatarValue | null;
  onChange: (value: AvatarValue | null) => void;
  disabled?: boolean;
  description?: string;
}

const MAX_AVATAR_SIZE = 10 * 1024 * 1024; // 10 MB
const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        resolve(result.split(',').pop() ?? '');
      } else {
        reject(new Error('Invalid file format'));
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
};

const readImageSize = (file: File): Promise<{ width?: number; height?: number }> => {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(image.src);
      resolve({ width: image.width, height: image.height });
    };
    image.onerror = () => {
      URL.revokeObjectURL(image.src);
      resolve({});
    };
    image.src = URL.createObjectURL(file);
  });
};

export const AvatarUploader: React.FC<AvatarUploaderProps> = ({
  value,
  onChange,
  disabled,
  description,
}) => {
  const { t } = useTranslation();
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = React.useState<string | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!ACCEPTED_MIME_TYPES.includes(file.type)) {
      toast.error(t('users.avatar.errors.unsupportedType'));
      return;
    }

    if (file.size > MAX_AVATAR_SIZE) {
      toast.error(t('users.avatar.errors.tooLarge'));
      return;
    }

    try {
      const [dataBase64, size] = await Promise.all([fileToBase64(file), readImageSize(file)]);
      onChange({
        dataBase64,
        mimeType: file.type,
        width: size.width,
        height: size.height,
      });
      setFileName(file.name);
    } catch {
      toast.error(t('users.avatar.errors.generic'));
    }
  };

  const handleRemove = () => {
    onChange(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    setFileName(null);
  };

  React.useEffect(() => {
    if (!value) {
      setFileName(null);
    }
  }, [value]);

  const handleSelectClick = () => {
    inputRef.current?.click();
  };

  const selectionLabel = fileName
    ? t('users.avatar.selectedFileName', { name: fileName })
    : value
      ? t('users.avatar.selectedFile')
      : t('users.avatar.noFile');

  return (
    <VStack>
      <HStack gap={4}>
        <Avatar className="h-14 w-14">
          {value?.dataBase64 && value.mimeType ? (
            <AvatarImage
              src={`data:${value.mimeType};base64,${value.dataBase64}`}
              alt={t('users.avatar.previewAlt')}
            />
          ) : null}
          <AvatarFallback>
            <ImageUp className="h-6 w-6 text-muted-foreground" />
          </AvatarFallback>
        </Avatar>
        <VStack gap={2}>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_MIME_TYPES.join(',')}
            onChange={handleFileChange}
            disabled={disabled}
            className="hidden"
          />
          <ChipGroup>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSelectClick}
              disabled={disabled}
            >
              {t('users.avatar.selectFile')}
            </Button>
            <span className="text-xs text-muted-foreground">{selectionLabel}</span>
          </ChipGroup>
          <p className="text-xs text-muted-foreground">
            {description ?? t('users.avatar.helperText')}
          </p>
        </VStack>
      </HStack>
      {value && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-foreground self-start"
          onClick={handleRemove}
          disabled={disabled}
        >
          <Trash2 className="mr-2 h-4 w-4" /> {t('users.avatar.remove')}
        </Button>
      )}
    </VStack>
  );
};

export type AvatarFormValue = AvatarRequest | AvatarUpdateRequest | null;
