import React from 'react';
import { useTranslation } from '../../../../../core/i18n';
import { Grid } from '../../../../../shared/components/layout';
import { cn } from '../../../../../shared/utils/cn.utils';

interface BaseProps {
  totalKcal: number;
  totalProtein: number;
  totalFat: number;
  totalCarbs: number;
  className?: string;
}

interface TableVariantProps extends BaseProps {
  variant: 'table';
  /**
   * Grid template to align with the columns of the table header.
   */
  gridTemplate: string;
  /**
   * Number of leading placeholder columns before calories (e.g. product + quantity [+ unit]).
   */
  leadingPlaceholders?: number;
  /**
   * Number of trailing placeholder columns after carbs (e.g. actions column).
   */
  trailingPlaceholders?: number;
  paddingClassName?: string;
  /**
   * Show info about per-portion scaling (only when portionCount > 1).
   */
  portionCount?: number;
  showPortionInfo?: boolean;
}

interface CardVariantProps extends BaseProps {
  variant: 'card';
}

export type IngredientsSummaryProps = TableVariantProps | CardVariantProps;

const caloriesFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 0,
});

const macroFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 1,
});

const MacroBlock: React.FC<{
  label: string;
  value: string;
  unit: string;
  colorClassName?: string;
  valueClassName?: string;
}> = ({ label, value, unit, colorClassName, valueClassName }) => (
  <div className="flex flex-col items-end">
    <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
      {label}
    </span>
    <span className={cn('text-xl font-semibold tabular-nums', valueClassName, colorClassName)}>
      {value}{' '}
      <span className="text-sm font-normal text-muted-foreground">
        {unit}
      </span>
    </span>
  </div>
);

export const IngredientsSummary: React.FC<IngredientsSummaryProps> = (props) => {
  const { t } = useTranslation();

  if (props.variant === 'card') {
    return (
      <div className={cn('bg-muted/30 space-y-3 rounded-md p-4', props.className)}>
        <div className="flex flex-wrap items-center gap-4">
          <MacroBlock
            label={t('recipes.templates.form.ingredients.table.headers.calories')}
            value={caloriesFormatter.format(props.totalKcal)}
            unit="kcal"
          />
          <MacroBlock
            label={t('recipes.templates.form.ingredients.table.headers.protein')}
            value={macroFormatter.format(props.totalProtein)}
            unit="g"
            colorClassName="text-emerald-400"
          />
          <MacroBlock
            label={t('recipes.templates.form.ingredients.table.headers.fat')}
            value={macroFormatter.format(props.totalFat)}
            unit="g"
            colorClassName="text-amber-300"
          />
          <MacroBlock
            label={t('recipes.templates.form.ingredients.table.headers.carbs')}
            value={macroFormatter.format(props.totalCarbs)}
            unit="g"
            colorClassName="text-sky-300"
          />
        </div>
      </div>
    );
  }

  const {
    gridTemplate,
    leadingPlaceholders = 2,
    trailingPlaceholders = 0,
    paddingClassName = 'px-4 py-4',
    portionCount,
    showPortionInfo,
  } = props;

  const showInfo = showPortionInfo && portionCount !== undefined && portionCount > 1;

  return (
    <div className={cn('border-t bg-muted/30', paddingClassName, props.className)}>
      <Grid className={cn(gridTemplate, 'items-end')}>
        {Array.from({ length: leadingPlaceholders }).map((_, idx) => (
          <div key={`leading-${idx}`} />
        ))}

        {showInfo ? (
          <div className="col-span-2 text-sm text-muted-foreground">
            {t('recipes.templates.form.ingredients.summaryInfo', { count: portionCount })}
          </div>
        ) : null}

        <MacroBlock
          label={t('recipes.templates.form.ingredients.table.headers.calories')}
          value={caloriesFormatter.format(props.totalKcal)}
          unit="kcal"
        />
        <MacroBlock
          label={t('recipes.templates.form.ingredients.table.headers.protein')}
          value={macroFormatter.format(props.totalProtein)}
          unit="g"
          colorClassName="text-emerald-400"
        />
        <MacroBlock
          label={t('recipes.templates.form.ingredients.table.headers.fat')}
          value={macroFormatter.format(props.totalFat)}
          unit="g"
          colorClassName="text-amber-300"
        />
        <MacroBlock
          label={t('recipes.templates.form.ingredients.table.headers.carbs')}
          value={macroFormatter.format(props.totalCarbs)}
          unit="g"
          colorClassName="text-sky-300"
        />

        {Array.from({ length: trailingPlaceholders }).map((_, idx) => (
          <div key={`trailing-${idx}`} />
        ))}
      </Grid>
    </div>
  );
};

