import React from 'react';

import { useDebouncedValue } from '../../../../shared/hooks/useDebouncedValue';
import { useAllCategories } from '../../list/services/categories.queries';
import { CategorySelector } from './CategorySelector';

interface CategorySelectorFieldProps {
  selectedId: string | null;
  onSelect: (categoryId: string | null) => void;
  onCreateCategory: () => void;
}

const CATEGORY_PAGE_SIZE = 200;

export const CategorySelectorField: React.FC<CategorySelectorFieldProps> = ({
  selectedId,
  onSelect,
  onCreateCategory,
}) => {
  const [isCategoryOpen, setCategoryOpen] = React.useState(false);
  const [searchInput, setSearchInput] = React.useState('');
  const debouncedSearch = useDebouncedValue(searchInput, { delay: 300 });

  React.useEffect(() => {
    if (!isCategoryOpen) {
      setSearchInput('');
    }
  }, [isCategoryOpen]);

  const categoriesQuery = useAllCategories({
    pageSize: CATEGORY_PAGE_SIZE,
    query: debouncedSearch || null,
  });

  return (
    <CategorySelector
      open={isCategoryOpen}
      onOpenChange={setCategoryOpen}
      search={searchInput}
      onSearchChange={setSearchInput}
      options={categoriesQuery.categories}
      isFetching={categoriesQuery.isFetching}
      isError={categoriesQuery.isError}
      selectedId={selectedId}
      onSelect={onSelect}
      onClear={() => onSelect(null)}
      onCreate={onCreateCategory}
    />
  );
};
