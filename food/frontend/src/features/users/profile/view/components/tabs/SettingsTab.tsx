import React from 'react';

import { useTranslation, type Language } from '../../../../../../core/i18n';
import { ThemeSwitcher } from '../../../../../../core/theme/ThemeSwitcher';
import { VStack } from '../../../../../../shared/components/layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../../../../shared/components/ui/card';
import { Label } from '../../../../../../shared/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../../../../shared/components/ui/select';

interface LanguageOption {
  value: Language;
  label: string;
}

interface SettingsTabProps {
  language: Language;
  languageOptions: LanguageOption[];
  onLanguageChange: (value: Language) => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  language,
  languageOptions,
  onLanguageChange,
}) => {
  const { t } = useTranslation();

  return (
    <>
      {/* Appearance card */}
      <Card>
        <CardHeader>
          <CardTitle>{t('profile.theme.title')}</CardTitle>
          <CardDescription>{t('profile.theme.description')}</CardDescription>
        </CardHeader>
        <CardContent>
          <ThemeSwitcher />
        </CardContent>
      </Card>

      {/* Language & region card */}
      <Card>
        <CardHeader>
          <CardTitle>{t('profile.language.title')}</CardTitle>
          <CardDescription>{t('profile.language.description')}</CardDescription>
        </CardHeader>
        <CardContent>
          <VStack gap={2}>
            <Label>{t('profile.language.label')}</Label>
            <Select value={language} onValueChange={(value) => onLanguageChange(value as Language)}>
              <SelectTrigger>
                <SelectValue placeholder={t('profile.language.placeholder')} />
              </SelectTrigger>
              <SelectContent>
                {languageOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </VStack>
        </CardContent>
      </Card>
    </>
  );
};
