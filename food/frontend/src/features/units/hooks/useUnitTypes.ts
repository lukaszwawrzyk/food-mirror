import { useQuery } from '@tanstack/react-query';
import { listUnitTypesApiUnitsTypesGet } from '../../../api/gen/sdk.gen';

export const unitTypesQueryKey = ['units', 'types'];

export const useUnitTypes = () => {
  return useQuery({
    queryKey: unitTypesQueryKey,
    queryFn: async () => {
      const response = await listUnitTypesApiUnitsTypesGet({
        throwOnError: true,
      });
      return response.data?.items ?? [];
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });
};

export const useUnitLabel = (unitTypeId?: string | null) => {
  const { data: unitTypes } = useUnitTypes();

  if (!unitTypeId) {
    return 'g'; // Default to grams
  }

  const unitType = unitTypes?.find((t) => t.id === unitTypeId);
  return unitType?.shortName ?? unitType?.name ?? '';
};
