import { useMutation, type UseMutationOptions, type UseMutationResult } from '@tanstack/react-query';

type MutationFactory<TData, TError, TTransformedVariables, TContext> = () => UseMutationOptions<
  TData,
  TError,
  TTransformedVariables,
  TContext
>;

type MutationOptions<TData, TError, TVariables, TContext> = Omit<
  UseMutationOptions<TData, TError, TVariables, TContext>,
  'mutationFn'
>;

export const useApiMutation = <TData, TError, TVariables, TTransformedVariables, TContext = unknown>(
  mutationFactory: MutationFactory<TData, TError, TTransformedVariables, TContext>,
  mapVariables: (variables: TVariables) => TTransformedVariables,
  options?: MutationOptions<TData, TError, TVariables, TContext>,
): UseMutationResult<TData, TError, TVariables, TContext> => {
  const baseOptions = mutationFactory();
  const { onSuccess, onError, onSettled, onMutate, ...restOptions } = options ?? {};

  const baseMutationFn = baseOptions.mutationFn;

  if (!baseMutationFn) {
    throw new Error('Mutation factory must provide a mutationFn.');
  }

  type BaseMutationContext = Parameters<typeof baseMutationFn>[1];

  return useMutation<TData, TError, TVariables, TContext>({
    ...baseOptions,
    ...restOptions,
    mutationFn: async (variables, context) =>
      baseMutationFn(mapVariables(variables), context as BaseMutationContext),
    onMutate: async (variables, context) => {
      const transformedVariables = mapVariables(variables);
      const baseContext = baseOptions.onMutate
        ? await baseOptions.onMutate(
            transformedVariables,
            context as Parameters<NonNullable<typeof baseOptions.onMutate>>[1],
          )
        : undefined;
      const userContext = onMutate
        ? await onMutate(variables, context as Parameters<NonNullable<typeof onMutate>>[1])
        : undefined;

      return (userContext ?? baseContext) as TContext;
    },
    onSuccess: async (data, variables, context, mutation) => {
      const transformedVariables = mapVariables(variables);
      if (baseOptions.onSuccess) {
        await baseOptions.onSuccess(
          data,
          transformedVariables,
          context as Parameters<NonNullable<typeof baseOptions.onSuccess>>[2],
          mutation as Parameters<NonNullable<typeof baseOptions.onSuccess>>[3],
        );
      }
      if (onSuccess) {
        await onSuccess(data, variables, context, mutation);
      }
    },
    onError: async (error, variables, context, mutation) => {
      const transformedVariables = mapVariables(variables);
      if (baseOptions.onError) {
        await baseOptions.onError(
          error,
          transformedVariables,
          context as Parameters<NonNullable<typeof baseOptions.onError>>[2],
          mutation as Parameters<NonNullable<typeof baseOptions.onError>>[3],
        );
      }
      if (onError) {
        await onError(error, variables, context, mutation);
      }
    },
    onSettled: async (data, error, variables, context, mutation) => {
      const transformedVariables = mapVariables(variables);
      if (baseOptions.onSettled) {
        await baseOptions.onSettled(
          data,
          error,
          transformedVariables,
          context as Parameters<NonNullable<typeof baseOptions.onSettled>>[3],
          mutation as Parameters<NonNullable<typeof baseOptions.onSettled>>[4],
        );
      }
      if (onSettled) {
        await onSettled(data, error, variables, context, mutation);
      }
    },
  });
};
