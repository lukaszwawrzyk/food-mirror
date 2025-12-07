import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  type DragEndEvent,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, X, Plus } from 'lucide-react';

import { VStack, HStack } from '../../../../shared/components/layout';
import { Button } from '../../../../shared/components/ui/button';
import { Input } from '../../../../shared/components/ui/input';
import { Label } from '../../../../shared/components/ui/label';
import { Switch } from '../../../../shared/components/ui/switch';
import { ListItemCard } from '../../../../shared/components/cards';
import { cn } from '../../../../shared/utils/cn.utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../../shared/components/ui/select';
import {
  Form,
  FormItem,
  FormControl,
  FormLabel,
  FormMessage,
} from '../../../../shared/components/ui/form';
import { useTranslation } from '../../../../core/i18n';
import type { ProductCategoryView } from '../../../../api/gen/types.gen';
import { createShopFormSchema, type ShopFormValues } from '../utils/shopForm.utils';

export type { ShopFormValues };

interface CategoryItem {
  id: string;
  name: string;
}

interface CategoryItemCardProps {
  category: CategoryItem;
  onRemove?: () => void;
  removeLabel: string;
  dragHandleLabel: string;
  dragging?: boolean;
  disabled?: boolean;
  style?: React.CSSProperties;
  handleProps?: Partial<React.ButtonHTMLAttributes<HTMLButtonElement>> & Record<string, unknown>;
}

const CategoryItemCard = React.forwardRef<HTMLDivElement, CategoryItemCardProps>(
  (
    {
      category,
      onRemove,
      removeLabel,
      dragHandleLabel,
      dragging = false,
      disabled = false,
      style,
      handleProps,
    },
    ref,
  ) => {
    return (
      <ListItemCard
        ref={ref}
        style={style}
        className={cn(
          'p-0 py-2.5 px-3 touch-manipulation transition-none select-none',
          dragging
            ? 'ring-1 ring-primary/50 shadow-lg z-20 cursor-grabbing'
            : 'shadow-sm cursor-grab hover:ring-1 hover:ring-primary/50',
          !dragging && disabled && 'cursor-default opacity-60',
        )}
        {...(handleProps as React.HTMLAttributes<HTMLDivElement>)}
      >
        <HStack className="items-center justify-between gap-3">
          <HStack className="items-center min-w-0 flex-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={dragHandleLabel}
              className={cn(
                'text-muted-foreground bg-transparent pointer-events-none',
                'hover:bg-transparent active:bg-transparent data-[state=open]:bg-transparent',
                'focus-visible:ring-2 focus-visible:ring-offset-0 focus-visible:ring-primary/30',
                disabled && 'opacity-60',
              )}
            >
              <GripVertical className="h-4 w-4" />
            </Button>
            <span className="truncate">{category.name}</span>
          </HStack>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onRemove}
            disabled={disabled}
            title={removeLabel}
            aria-label={removeLabel}
            className="hover:bg-transparent focus-visible:ring-2 focus-visible:ring-offset-0 focus-visible:ring-primary/30"
          >
            <X className="h-4 w-4" />
          </Button>
        </HStack>
      </ListItemCard>
    );
  },
);

CategoryItemCard.displayName = 'CategoryItemCard';

interface ShopFormProps {
  initialValues: ShopFormValues;
  allCategories: ProductCategoryView[];
  onSubmit: (values: ShopFormValues) => void;
  onCancel: () => void;
  isSubmitting: boolean;
  submitLabel: string;
}

interface SortableCategoryItemProps {
  category: CategoryItem;
  onRemove: () => void;
  dragHandleLabel: string;
  removeLabel: string;
  disabled?: boolean;
}

const SortableCategoryItem: React.FC<SortableCategoryItemProps> = ({
  category,
  onRemove,
  dragHandleLabel,
  removeLabel,
  disabled = false,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: category.id, disabled });

  const style = React.useMemo(
    () => ({
      transform: CSS.Transform.toString(transform),
      transition: isDragging ? 'none' : transition,
      opacity: isDragging ? 0 : 1,
    }),
    [transform, transition, isDragging],
  );

  return (
    <CategoryItemCard
      ref={setNodeRef}
      style={style}
      category={category}
      dragHandleLabel={dragHandleLabel}
      removeLabel={removeLabel}
      onRemove={onRemove}
      disabled={disabled}
      dragging={isDragging}
      handleProps={{ ...attributes, ...listeners }}
    />
  );
};

export const ShopForm: React.FC<ShopFormProps> = ({
  initialValues,
  allCategories,
  onSubmit,
  onCancel,
  isSubmitting,
  submitLabel,
}) => {
  const { t } = useTranslation();

  const schema = React.useMemo(() => createShopFormSchema(t), [t]);

  const resolver = React.useMemo(() => zodResolver(schema), [schema]);

  const form = useForm<ShopFormValues>({
    resolver,
    defaultValues: initialValues,
    mode: 'onSubmit',
  });

  const { register, handleSubmit, watch, setValue } = form;

  const categoryOrdering = watch('categoryOrdering');
  const isDefault = watch('isDefault');
  const [activeId, setActiveId] = React.useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 4 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 150,
        tolerance: 10,
      },
    }),
  );

  // Categories not yet in the ordering
  const availableCategories = React.useMemo(() => {
    const orderedIds = new Set(categoryOrdering.map((c) => c.id));
    return allCategories.filter((c) => !orderedIds.has(c.id));
  }, [allCategories, categoryOrdering]);

  const [selectedCategoryId, setSelectedCategoryId] = React.useState<string>('');

  const handleAddCategory = React.useCallback(() => {
    if (!selectedCategoryId) return;
    const category = allCategories.find((c) => c.id === selectedCategoryId);
    if (!category) return;

    setValue('categoryOrdering', [
      ...categoryOrdering,
      { id: category.id, name: category.name },
    ]);
    setSelectedCategoryId('');
  }, [selectedCategoryId, allCategories, categoryOrdering, setValue]);

  const handleAddAllCategories = React.useCallback(() => {
    if (availableCategories.length === 0) return;
    
    const newItems = availableCategories.map((c) => ({ id: c.id, name: c.name }));
    setValue('categoryOrdering', [...categoryOrdering, ...newItems]);
    setSelectedCategoryId('');
  }, [availableCategories, categoryOrdering, setValue]);

  const handleRemoveCategory = React.useCallback(
    (index: number) => {
      const newOrdering = [...categoryOrdering];
      newOrdering.splice(index, 1);
      setValue('categoryOrdering', newOrdering);
    },
    [categoryOrdering, setValue],
  );

  const handleDragEnd = React.useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveId(null);
      if (!over || active.id === over.id) return;

      const oldIndex = categoryOrdering.findIndex((category) => category.id === active.id);
      const newIndex = categoryOrdering.findIndex((category) => category.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return;

      setValue('categoryOrdering', arrayMove(categoryOrdering, oldIndex, newIndex));
    },
    [categoryOrdering, setValue],
  );

  return (
    <Form {...form}>
      <form onSubmit={handleSubmit(onSubmit)}>
        <VStack gap={6}>
          {/* Name field */}
          <FormItem>
            <FormLabel htmlFor="name">{t('shops.form.nameLabel')}</FormLabel>
            <FormControl>
              <Input
                id="name"
                {...register('name')}
                placeholder={t('shops.form.namePlaceholder')}
                disabled={isSubmitting}
              />
            </FormControl>
            <FormMessage />
          </FormItem>

        {/* Default switch */}
        <HStack className="justify-between">
          <VStack gap={0}>
            <Label htmlFor="isDefault">{t('shops.form.defaultLabel')}</Label>
            <p className="text-sm text-muted-foreground">
              {t('shops.form.defaultDescription')}
            </p>
          </VStack>
          <Switch
            id="isDefault"
            checked={isDefault}
            onCheckedChange={(checked) => setValue('isDefault', checked)}
            disabled={isSubmitting}
          />
        </HStack>

        {/* Category ordering */}
        <VStack gap={4}>
          <VStack gap={0}>
            <Label>{t('shops.form.categoryOrderLabel')}</Label>
            <p className="text-sm text-muted-foreground">
              {t('shops.form.categoryOrderDescription')}
            </p>
            <p className="text-xs text-muted-foreground">
              {t('shops.form.categoryOrderHint')}
            </p>
          </VStack>

          {/* Add category */}
          <HStack>
            <Select value={selectedCategoryId} onValueChange={setSelectedCategoryId}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder={t('shops.form.selectCategory')} />
              </SelectTrigger>
              <SelectContent>
                {availableCategories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddCategory}
              disabled={!selectedCategoryId || isSubmitting}
              className="shrink-0"
            >
              <Plus className="h-4 w-4 mr-1" />
              {t('shops.form.addCategory')}
            </Button>
          </HStack>

          {/* Add all button */}
          {availableCategories.length > 0 ? (
            <Button
              type="button"
              variant="secondary"
              onClick={handleAddAllCategories}
              disabled={isSubmitting}
              className="w-full"
            >
              <Plus className="h-4 w-4 mr-2" />
              {t('shops.form.addAllCategories', { count: availableCategories.length })}
            </Button>
          ) : null}

          {/* Category list */}
          {categoryOrdering.length > 0 ? (
            <DndContext
              sensors={sensors}
              onDragStart={({ active }) => setActiveId(String(active.id))}
              onDragEnd={handleDragEnd}
              onDragCancel={() => setActiveId(null)}
            >
              <SortableContext
                items={categoryOrdering.map((category) => category.id)}
                strategy={verticalListSortingStrategy}
              >
                <VStack gap={2}>
                  {categoryOrdering.map((category, index) => (
                    <SortableCategoryItem
                      key={category.id}
                      category={category}
                      onRemove={() => handleRemoveCategory(index)}
                      dragHandleLabel={t('shops.form.dragHandleLabel', {
                        name: category.name,
                      })}
                      removeLabel={t('shops.form.removeCategory')}
                      disabled={isSubmitting}
                    />
                  ))}
                </VStack>
              </SortableContext>
              <DragOverlay dropAnimation={null}>
                {activeId
                  ? (() => {
                      const activeItem = categoryOrdering.find((item) => item.id === activeId);
                      if (!activeItem) return null;
                      return (
                        <CategoryItemCard
                          category={activeItem}
                          dragHandleLabel={t('shops.form.dragHandleLabel', {
                            name: activeItem.name,
                          })}
                          removeLabel={t('shops.form.removeCategory')}
                          disabled
                          dragging
                        />
                      );
                    })()
                  : null}
              </DragOverlay>
            </DndContext>
          ) : (
            <p className="text-sm text-muted-foreground py-4 text-center">
              {t('shops.form.noCategoriesOrdered')}
            </p>
          )}
        </VStack>

        {/* Actions */}
        <HStack className="justify-end">
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            {t('shops.form.cancel')}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t('shops.form.saving') : submitLabel}
          </Button>
        </HStack>
      </VStack>
    </form>
    </Form>
  );
};
