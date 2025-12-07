import { useEffect, useState } from "react";

interface UseDebouncedValueOptions {
  delay?: number;
}

export const useDebouncedValue = <T>(
  value: T,
  options?: UseDebouncedValueOptions
): T => {
  const delay = options?.delay ?? 300;
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => window.clearTimeout(handle);
  }, [value, delay]);

  return debouncedValue;
};
