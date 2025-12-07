import React from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { useTranslation } from "../../../../core/i18n";
import {
  ensureRecipeFormValues,
  createRecipeFormSchema,
  type RecipeFormValues,
} from "../utils/recipeForm.utils";

interface UseRecipeFormOptions {
  /**
   * Initial values for the form. When the reference changes, the form will reset.
   */
  initialValues?: Partial<RecipeFormValues>;
}

interface UseRecipeFormResult {
  form: UseFormReturn<RecipeFormValues>;
}

export const useRecipeForm = ({
  initialValues,
}: UseRecipeFormOptions = {}): UseRecipeFormResult => {
  const { t } = useTranslation();

  const schema = React.useMemo(() => createRecipeFormSchema(t), [t]);

  const defaultValues = React.useMemo(
    () => ensureRecipeFormValues(initialValues),
    [initialValues]
  );

  const form = useForm<RecipeFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: "onChange",
  });

  const initialValuesRef = React.useRef<string>(JSON.stringify(defaultValues));

  React.useEffect(() => {
    if (!initialValues) {
      return;
    }

    const sanitized = ensureRecipeFormValues(initialValues);
    const serialized = JSON.stringify(sanitized);

    if (initialValuesRef.current === serialized) {
      return;
    }

    form.reset(sanitized, {
      keepDirty: false,
      keepErrors: false,
    });
    initialValuesRef.current = serialized;
  }, [form, initialValues]);

  return { form };
};
