# Frontend Forms

Guide for form handling using react-hook-form + Zod validation + i18n error messages.

## Form Stack

```
┌─────────────────────────────────────────────────┐
│ Component renders <Form> + <FormField>         │
└─────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────┐
│ useForm() with zodResolver                      │
│ - Schema created with useMemo()                 │
│ - Resolver memoized                             │
└─────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────┐
│ Submit handler                                  │
│ - Calls mutation                                │
│ - Handles errors with useApiErrorHandler        │
└─────────────────────────────────────────────────┘
```

---

## Basic Pattern

### 1. Define Schema with Translations

**Always memoize schemas** to prevent unnecessary re-renders:

```typescript
import React from 'react';
import { z } from 'zod';
import { useTranslation } from '../../core/i18n/TranslationProvider';

const schema = React.useMemo(
  () =>
    z.object({
      email: z
        .string()
        .min(1, t('auth.login.validation.emailRequired'))
        .email(t('auth.login.validation.emailInvalid'))
        .transform((value) => value.trim().toLowerCase()),
      password: z
        .string()
        .min(1, t('auth.login.validation.passwordRequired'))
        .min(8, t('auth.login.validation.passwordTooShort')),
      remember: z.boolean().default(true),
    }),
  [t] // Schema depends on translation function
);
```

**Why memoize?**
- `t` function changes on language switch
- Schema recreation triggers resolver recreation
- Prevents form re-initialization

### 2. Create Form with Resolver

```typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

type LoginFormValues = z.infer<typeof schema>;

const resolver = React.useMemo(() => zodResolver(schema), [schema]);

const form = useForm<LoginFormValues>({
  resolver,
  defaultValues: {
    email: '',
    password: '',
    remember: true,
  },
  mode: 'onSubmit', // Validate on submit (not on change)
});
```

### 3. Handle Submission

```typescript
import { useAuth } from '../../core/auth/AuthProvider';
import { useApiErrorHandler } from '../../shared/errors/useApiErrorHandler';
import { toast } from 'sonner';

const { login } = useAuth();
const handleApiError = useApiErrorHandler(form);

const handleSubmit = async (values: LoginFormValues) => {
  try {
    await login(
      { email: values.email, password: values.password },
      values.remember
    );
    toast.success(t('auth.login.toastSuccess'));
    navigate({ to: returnTo ?? '/' });
  } catch (error) {
    handleApiError(error); // Maps API errors to form fields + shows toast
  }
};
```

### 4. Render Form

```typescript
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '../../shared/components/ui/form';
import { Input } from '../../shared/components/ui/input';
import { Button } from '../../shared/components/ui/button';
import { FormStack } from '../../shared/components/layout';

<Form {...form}>
  <form onSubmit={form.handleSubmit(handleSubmit)}>
    <FormStack>
      <FormField
        control={form.control}
        name="email"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('auth.login.emailLabel')}</FormLabel>
            <FormControl>
              <Input
                type="email"
                autoComplete="email"
                placeholder={t('auth.login.emailPlaceholder')}
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="password"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t('auth.login.passwordLabel')}</FormLabel>
            <FormControl>
              <Input
                type="password"
                autoComplete="current-password"
                placeholder={t('auth.login.passwordPlaceholder')}
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <Button
        type="submit"
        disabled={form.formState.isSubmitting}
        className="w-full"
      >
        {form.formState.isSubmitting
          ? t('auth.login.submitPending')
          : t('auth.login.submitLabel')}
      </Button>
    </FormStack>
  </form>
</Form>
```

---

## Custom Form Hooks

For complex forms, extract form logic into custom hooks.

**Pattern**: Schema creation → Form initialization → Data synchronization → Return form

**Example**: `products/form/hooks/useProductForm.ts`

```typescript
import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from '../../../core/i18n/TranslationProvider';
import {
  createProductFormSchema,
  productFormDefaultValues,
  mapProductToFormValues,
} from '../utils/productForm.utils';
import type { ProductView } from '../../../api/gen/models';

export const useProductForm = ({ initialProduct }: { initialProduct?: ProductView }) => {
  const { t } = useTranslation();

  // 1. Create schema with translations
  const schema = React.useMemo(() => createProductFormSchema(t), [t]);

  // 2. Create resolver
  const resolver = React.useMemo(() => zodResolver(schema), [schema]);

  // 3. Initialize form
  const form = useForm({
    resolver,
    defaultValues: productFormDefaultValues,
    mode: 'onSubmit',
  });

  // 4. Sync initial data when it loads
  React.useEffect(() => {
    if (!initialProduct) return;

    form.reset(mapProductToFormValues(initialProduct), {
      keepDirty: false,
      keepErrors: false,
    });
  }, [initialProduct, form]);

  return form;
};
```

**Usage**:
```typescript
const form = useProductForm({ initialProduct: product });
```

---

## Form Validation Utilities

Organize form-related utilities in `features/{feature}/form/utils/`:

```
form/utils/
├── productForm.utils.ts          # Schema factory, defaults, mappers
├── productFormValidation.ts      # Validation schemas (if complex)
├── productFormTransformers.ts    # API ↔ Form transformers
└── *.test.ts                     # Tests
```

### Schema Factory Pattern

**utils/productForm.utils.ts**:
```typescript
import { z } from 'zod';
import type { TranslationFunction } from '../../../core/i18n/types';

export const createProductFormSchema = (t: TranslationFunction) =>
  z.object({
    name: z
      .string()
      .min(1, t('products.form.validation.nameRequired'))
      .max(100, t('products.form.validation.nameTooLong')),
    description: z
      .string()
      .max(500, t('products.form.validation.descriptionTooLong'))
      .optional(),
    categoryId: z
      .string()
      .min(1, t('products.form.validation.categoryRequired')),
    nutrients: z.object({
      calories: z.number().min(0, t('products.form.validation.caloriesInvalid')),
      protein: z.number().min(0, t('products.form.validation.proteinInvalid')),
      carbs: z.number().min(0, t('products.form.validation.carbsInvalid')),
      fat: z.number().min(0, t('products.form.validation.fatInvalid')),
    }),
  });

export const productFormDefaultValues = {
  name: '',
  description: '',
  categoryId: '',
  nutrients: {
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  },
};
```

### Data Mappers

**utils/productFormTransformers.ts**:
```typescript
import type { ProductView, CreateProductRequest } from '../../../api/gen/models';
import type { ProductFormValues } from './productForm.utils';

export const mapProductToFormValues = (product: ProductView): ProductFormValues => ({
  name: product.name,
  description: product.description ?? '',
  categoryId: product.category_id,
  nutrients: {
    calories: product.nutrients.calories,
    protein: product.nutrients.protein,
    carbs: product.nutrients.carbs,
    fat: product.nutrients.fat,
  },
});

export const mapFormValuesToCreateRequest = (
  values: ProductFormValues
): CreateProductRequest => ({
  name: values.name.trim(),
  description: values.description?.trim() || null,
  category_id: values.categoryId,
  nutrients: {
    calories: values.nutrients.calories,
    protein: values.nutrients.protein,
    carbs: values.nutrients.carbs,
    fat: values.nutrients.fat,
  },
});
```

---

## Error Handling

### API Error Mapping

`useApiErrorHandler` maps API field errors to form fields:

```typescript
import { useApiErrorHandler } from '../../shared/errors/useApiErrorHandler';

const handleApiError = useApiErrorHandler(form);

try {
  await createProduct(data);
} catch (error) {
  handleApiError(error);
  // Automatically:
  // 1. Maps field errors (e.g., "email" → form.email)
  // 2. Shows toast for non-field errors
}
```

**Field Error Mapping Strategies**:
1. Exact match: `"email"` → `form.email`
2. Last segment: `"body.email"` → `form.email`
3. First segment: `"email.format"` → `form.email`

### Toast-Only Error Handling

For operations without forms:

```typescript
import { useApiErrorToast } from '../../shared/errors/useApiErrorToast';

const showApiError = useApiErrorToast();

try {
  await deleteProduct(id);
  toast.success(t('products.delete.success'));
} catch (error) {
  showApiError(error); // Shows translated error toast
}
```

---

## Form State Management

### Loading States

```typescript
const isSubmitting = form.formState.isSubmitting;
const isValid = form.formState.isValid;
const isDirty = form.formState.isDirty;

<Button disabled={isSubmitting || !isDirty}>
  {isSubmitting ? t('common.saving') : t('common.save')}
</Button>
```

### Dirty Field Tracking

```typescript
const dirtyFields = form.formState.dirtyFields;

// Check if specific field is dirty
if (dirtyFields.email) {
  // Email has been modified
}
```

### Reset Form

```typescript
// Reset to defaults
form.reset();

// Reset to specific values
form.reset(productFormDefaultValues);

// Reset without triggering validation
form.reset(values, {
  keepErrors: false,
  keepDirty: false,
});
```

---

## Advanced Patterns

### Conditional Fields

```typescript
const watchType = form.watch('type');

{watchType === 'recipe' && (
  <FormField
    control={form.control}
    name="servings"
    render={({ field }) => (
      <FormItem>
        <FormLabel>{t('recipes.form.servingsLabel')}</FormLabel>
        <FormControl>
          <Input type="number" {...field} />
        </FormControl>
        <FormMessage />
      </FormItem>
    )}
  />
)}
```

### Field Arrays (Dynamic Lists)

```typescript
import { useFieldArray } from 'react-hook-form';

const { fields, append, remove } = useFieldArray({
  control: form.control,
  name: 'ingredients',
});

<VStack>
  {fields.map((field, index) => (
    <HStack key={field.id}>
      <FormField
        control={form.control}
        name={`ingredients.${index}.name`}
        render={({ field }) => <Input {...field} />}
      />
      <Button onClick={() => remove(index)}>Remove</Button>
    </HStack>
  ))}

  <Button onClick={() => append({ name: '', amount: 0 })}>
    Add Ingredient
  </Button>
</VStack>
```

### File Upload Fields

For structured file uploads (e.g., avatar):

```typescript
const handleFileChange = async (file: File) => {
  const reader = new FileReader();
  reader.onload = (e) => {
    const dataUrl = e.target?.result as string;
    const [metadata, base64] = dataUrl.split(',');
    const mimeType = metadata.match(/:(.*?);/)?.[1] ?? 'image/png';

    form.setValue('avatar', {
      dataBase64: base64,
      mimeType,
      width: 256,
      height: 256,
    });
  };
  reader.readAsDataURL(file);
};
```

### Custom Validation

```typescript
const schema = z.object({
  password: z.string().min(8),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: t('auth.register.validation.passwordsDoNotMatch'),
  path: ['confirmPassword'], // Error shown on confirmPassword field
});
```

---

## Form Submit Pattern

### Standard Submit

```typescript
const handleSubmit = async (values: FormValues) => {
  try {
    await mutation.mutateAsync(transformValues(values));
    toast.success(t('success'));
    navigate({ to: '/list' });
  } catch (error) {
    handleApiError(error);
  }
};

<form onSubmit={form.handleSubmit(handleSubmit)}>
```

### Submit with Confirmation

```typescript
const [isConfirmOpen, setIsConfirmOpen] = React.useState(false);
const [pendingValues, setPendingValues] = React.useState<FormValues | null>(null);

const handleSubmit = (values: FormValues) => {
  if (isDangerousOperation) {
    setPendingValues(values);
    setIsConfirmOpen(true);
  } else {
    submitForm(values);
  }
};

const confirmSubmit = async () => {
  if (!pendingValues) return;
  await submitForm(pendingValues);
  setIsConfirmOpen(false);
  setPendingValues(null);
};
```

---

## Complete Working Example

**LoginForm.tsx** (from `users/auth/login/components/LoginForm.tsx`):

```typescript
import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { toast } from 'sonner';
import { useTranslation } from '../../../../core/i18n/TranslationProvider';
import { useAuth } from '../../../../core/auth/AuthProvider';
import { useApiErrorHandler } from '../../../../shared/errors/useApiErrorHandler';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '../../../../shared/components/ui/form';
import { Input } from '../../../../shared/components/ui/input';
import { Button } from '../../../../shared/components/ui/button';
import { FormStack } from '../../../../shared/components/layout';

export const LoginForm: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { returnTo } = useSearch({ from: '/login' });
  const { login } = useAuth();

  // 1. Create schema with translations
  const schema = React.useMemo(
    () =>
      z.object({
        email: z
          .string()
          .min(1, t('auth.login.validation.emailRequired'))
          .email(t('auth.login.validation.emailInvalid'))
          .transform((value) => value.trim().toLowerCase()),
        password: z.string().min(1, t('auth.login.validation.passwordRequired')),
        remember: z.boolean().default(true),
      }),
    [t]
  );

  type LoginFormValues = z.infer<typeof schema>;

  // 2. Create resolver
  const resolver = React.useMemo(() => zodResolver(schema), [schema]);

  // 3. Initialize form
  const form = useForm<LoginFormValues>({
    resolver,
    defaultValues: {
      email: '',
      password: '',
      remember: true,
    },
  });

  // 4. Error handling
  const handleApiError = useApiErrorHandler(form);

  // 5. Submit handler
  const handleSubmit = async (values: LoginFormValues) => {
    try {
      await login(
        { email: values.email, password: values.password },
        values.remember
      );
      toast.success(t('auth.login.toastSuccess'));
      navigate({ to: returnTo ?? '/' });
    } catch (error) {
      handleApiError(error);
    }
  };

  // 6. Render
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)}>
        <FormStack>
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('auth.login.emailLabel')}</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoComplete="email"
                    placeholder={t('auth.login.emailPlaceholder')}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('auth.login.passwordLabel')}</FormLabel>
                <FormControl>
                  <Input
                    type="password"
                    autoComplete="current-password"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button
            type="submit"
            disabled={form.formState.isSubmitting}
            className="w-full"
          >
            {form.formState.isSubmitting
              ? t('auth.login.submitPending')
              : t('auth.login.submitLabel')}
          </Button>
        </FormStack>
      </form>
    </Form>
  );
};
```

---

## Best Practices

### ✅ Do

- Always memoize schemas (`React.useMemo`)
- Always memoize resolvers (`React.useMemo`)
- Use `FormStack` for consistent spacing (gap-6)
- Use `useApiErrorHandler` for API error mapping
- Transform data before validation (`.transform()`)
- Show loading state during submission (`isSubmitting`)
- Use translation keys for all messages
- Reset form on initial data load
- Co-locate form utilities in `form/utils/`

### ❌ Don't

- Don't create schema outside component (loses `t` reference)
- Don't skip memoization (causes unnecessary re-renders)
- Don't hard-code error messages
- Don't use `mode: 'onChange'` unless necessary (performance)
- Don't forget `autoComplete` attributes
- Don't mutate form values directly (use `setValue`)
- Don't skip form validation (`throwOnError` in mutation)

---

## Examples from Codebase

**Simple Form**: `frontend/src/features/users/auth/login/components/LoginForm.tsx`
**Complex Form**: `frontend/src/features/products/form/`
**Custom Hook**: `frontend/src/features/products/form/hooks/useProductForm.ts`
