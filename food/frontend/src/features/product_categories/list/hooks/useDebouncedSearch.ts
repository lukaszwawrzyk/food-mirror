import React from 'react';

/**
 * Custom hook for debounced search functionality.
 * Separates immediate user input from debounced query to prevent excessive API calls.
 *
 * @param delayMs - Debounce delay in milliseconds (default: 300)
 * @returns Object with searchInput, debouncedQuery, handleSearchChange, and handleSearchSubmit
 */
export const useDebouncedSearch = (delayMs: number = 300) => {
  const [searchInput, setSearchInput] = React.useState('');
  const [debouncedQuery, setDebouncedQuery] = React.useState('');

  React.useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedQuery(searchInput);
    }, delayMs);

    return () => window.clearTimeout(handle);
  }, [searchInput, delayMs]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
  };

  const handleSearchSubmit = (value: string) => {
    setDebouncedQuery(value);
  };

  const handleSearchClear = () => {
    setSearchInput('');
    setDebouncedQuery('');
  };

  return {
    searchInput,
    debouncedQuery,
    handleSearchChange,
    handleSearchSubmit,
    handleSearchClear,
  };
};
