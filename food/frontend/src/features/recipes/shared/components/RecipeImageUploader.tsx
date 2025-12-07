import React from 'react';
import { ImageUp, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import type { RecipeTemplateImageRequest } from '../../../../api/gen/types.gen';
import { Button } from '../../../../shared/components/ui/button';
import { VStack, HStack, ChipGroup } from '../../../../shared/components/layout';
import { useTranslation } from '../../../../core/i18n';

export type RecipeImageValue = Pick<RecipeTemplateImageRequest, 'dataBase64' | 'mimeType'>;

interface RecipeImageUploaderProps {
  value?: RecipeImageValue | null;
  onChange: (value: RecipeImageValue | null) => void;
  disabled?: boolean;
  description?: string;
}

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB
const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        const base64Part = result.split(',').pop();
        if (!base64Part || base64Part.trim().length === 0) {
          reject(new Error('Failed to extract base64 data'));
          return;
        }
        resolve(base64Part);
      } else {
        reject(new Error('Invalid file format'));
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
};

export const RecipeImageUploader: React.FC<RecipeImageUploaderProps> = ({
  value,
  onChange,
  disabled,
  description,
}) => {
  const { t } = useTranslation();
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (value?.dataBase64 && value.mimeType) {
      setPreviewUrl(`data:${value.mimeType};base64,${value.dataBase64}`);
    } else {
      setPreviewUrl(null);
    }
  }, [value]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!ACCEPTED_MIME_TYPES.includes(file.type)) {
      toast.error(t('recipes.templates.form.image.errors.unsupportedType'));
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      toast.error(t('recipes.templates.form.image.errors.tooLarge'));
      return;
    }

    try {
      const dataBase64 = await fileToBase64(file);
      if (!dataBase64 || dataBase64.trim().length === 0) {
        toast.error(t('recipes.templates.form.image.errors.generic'));
        return;
      }
      onChange({
        dataBase64,
        mimeType: file.type,
      });
      setFileName(file.name);
    } catch {
      toast.error(t('recipes.templates.form.image.errors.generic'));
    }
  };

  const handleRemove = () => {
    onChange(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    setFileName(null);
    setPreviewUrl(null);
  };

  React.useEffect(() => {
    if (!value) {
      setFileName(null);
      setPreviewUrl(null);
    }
  }, [value]);

  const handleSelectClick = () => {
    inputRef.current?.click();
  };

  const selectionLabel = fileName
    ? t('recipes.templates.form.image.selectedFileName', { name: fileName })
    : value
      ? t('recipes.templates.form.image.selectedFile')
      : t('recipes.templates.form.image.noFile');

  return (
    <VStack gap={4}>
      <HStack gap={4} align="start">
        {previewUrl ? (
          <div className="relative h-32 w-32 flex-shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
            <img
              src={previewUrl}
              alt={t('recipes.templates.form.image.previewAlt')}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="flex h-32 w-32 flex-shrink-0 items-center justify-center rounded-lg border border-border bg-muted">
            <ImageUp className="h-8 w-8 text-muted-foreground" />
          </div>
        )}
        <VStack gap={2} className="flex-1">
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_MIME_TYPES.join(',')}
            capture="environment"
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
              {t('recipes.templates.form.image.selectFile')}
            </Button>
            <span className="text-xs text-muted-foreground">{selectionLabel}</span>
          </ChipGroup>
          <p className="text-xs text-muted-foreground">
            {description ?? t('recipes.templates.form.image.helperText')}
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
          <Trash2 className="mr-2 h-4 w-4" /> {t('recipes.templates.form.image.remove')}
        </Button>
      )}
    </VStack>
  );
};

export type RecipeImageFormValue = RecipeTemplateImageRequest | null;

