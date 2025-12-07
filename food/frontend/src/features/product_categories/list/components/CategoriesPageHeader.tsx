import React from 'react';
import { Tags } from 'lucide-react';
import { SearchInput } from '../../../../shared/components/ui/search-input';
import { useTranslation } from '../../../../core/i18n';
import { PageHeader } from '../../../../shared/components/layout/PageHeader';
import { HStack } from '../../../../shared/components/layout';

interface CategoriesPageHeaderProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (value: string) => void;
  onSearchClear: () => void;
}

/**
 * Header component for CategoriesPage.
 * Contains page title, subtitle, and search input.
 */
export const CategoriesPageHeader: React.FC<CategoriesPageHeaderProps> = ({
  searchValue,
  onSearchChange,
  onSearchSubmit,
  onSearchClear,
}) => {
  const { t } = useTranslation();

  return (
    <>
      <PageHeader
        title={t('productCategories.page.title')}
        description={t('productCategories.page.subtitle')}
        icon={<Tags className="h-6 w-6" />}
      />

      <HStack align="center" justify="between" className="flex-col sm:flex-row">
        <SearchInput
          value={searchValue}
          onChange={onSearchChange}
          onSubmit={onSearchSubmit}
          onClear={onSearchClear}
          placeholder={t('productCategories.search.placeholder')}
          ariaLabel={t('productCategories.search.ariaLabel')}
          className="sm:max-w-sm"
        />
      </HStack>
    </>
  );
};
