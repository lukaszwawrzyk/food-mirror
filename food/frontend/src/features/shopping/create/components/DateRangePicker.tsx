import React from 'react';
import { addMonths, format, isSameMonth, parseISO, startOfMonth } from 'date-fns';
import type { DateRange } from 'react-day-picker';

import { useTranslation } from '../../../../core/i18n';
import { useMobileLayout } from '../../../../shared/hooks/useMobileLayout';
import { Calendar } from '../../../../shared/components/ui/calendar';
import { Button } from '../../../../shared/components/ui/button';
import { VStack } from '../../../../shared/components/layout';

const ISO_DATE_LENGTH = 10;

export interface DateRangePickerValue {
  from: string;
  to: string;
}

interface DateRangePickerProps {
  value: DateRangePickerValue;
  onChange: (value: DateRangePickerValue) => void;
  disabled?: boolean;
}

const isIsoDate = (value: string): boolean => {
  if (value.length !== ISO_DATE_LENGTH) {
    return false;
  }

  const isoPattern = /^\d{4}-\d{2}-\d{2}$/;
  return isoPattern.test(value);
};

const parseDate = (value: string): Date | undefined => {
  if (!isIsoDate(value)) {
    return undefined;
  }

  try {
    const parsed = parseISO(value);
    if (Number.isNaN(parsed.getTime())) {
      return undefined;
    }
    return parsed;
  } catch {
    return undefined;
  }
};

const formatDate = (date: Date | undefined): string => {
  if (!date) {
    return '';
  }
  return format(date, 'yyyy-MM-dd');
};

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const { dateFnsLocale, t } = useTranslation();
  const isMobile = useMobileLayout();
  const getTodayMonth = React.useCallback(() => startOfMonth(new Date()), []);

  const selectedRange = React.useMemo<DateRange | undefined>(() => {
    const fromDate = parseDate(value.from);
    const toDate = parseDate(value.to);

    if (!fromDate && !toDate) {
      return undefined;
    }

    return {
      from: fromDate ?? toDate ?? undefined,
      to: toDate ?? undefined,
    };
  }, [value.from, value.to]);

  const defaultMonth = React.useMemo(() => {
    return selectedRange?.from ?? selectedRange?.to ?? new Date();
  }, [selectedRange]);
  const defaultMonthStart = React.useMemo(() => startOfMonth(defaultMonth), [defaultMonth]);
  const [currentMonth, setCurrentMonth] = React.useState(defaultMonthStart);

  React.useEffect(() => {
    setCurrentMonth(defaultMonthStart);
  }, [defaultMonthStart]);

  const handleCalendarChange = React.useCallback(
    (range: DateRange | undefined) => {
      if (!range) {
        onChange({ from: '', to: '' });
        return;
      }

      onChange({
        from: formatDate(range.from),
        to: formatDate(range.to),
      });
    },
    [onChange],
  );

  const handleMonthChange = React.useCallback((month: Date) => {
    setCurrentMonth(startOfMonth(month));
  }, []);

  const handleJumpToToday = React.useCallback(() => {
    setCurrentMonth(getTodayMonth());
  }, [getTodayMonth]);

  const numberOfMonths = isMobile ? 1 : 2;
  const todayMonth = getTodayMonth();
  const monthsInView = React.useMemo(
    () =>
      Array.from({ length: numberOfMonths }, (_, index) =>
        startOfMonth(addMonths(currentMonth, index)),
      ),
    [numberOfMonths, currentMonth],
  );
  const isTodayVisible = React.useMemo(
    () => monthsInView.some((month) => isSameMonth(month, todayMonth)),
    [monthsInView, todayMonth],
  );
  const showTodayButton = !isTodayVisible;
  const todayLabel = t('shopping.latest.create.range.todayButton');
  const rangeTitle = t('shopping.latest.create.range.title');
  const rangeDescription = t('shopping.latest.create.range.description');

  return (
    <VStack>
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-medium text-foreground">{rangeTitle}</h2>
        <p className="text-sm text-muted-foreground">{rangeDescription}</p>
      </div>
      <div className="flex justify-center">
        <div className="flex w-fit flex-col items-stretch gap-2">
          <Calendar
            mode="range"
            numberOfMonths={numberOfMonths}
            selected={selectedRange}
            defaultMonth={defaultMonth}
            month={currentMonth}
            onMonthChange={handleMonthChange}
            onSelect={handleCalendarChange}
            disabled={disabled}
            locale={dateFnsLocale}
            fixedWeeks={!isMobile}
            className="mx-auto pb-0"
          />

          <div className="mt-1 flex min-h-8 justify-end">
            {showTodayButton ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleJumpToToday}
                disabled={disabled}
                className="h-8 px-2 text-xs"
              >
                {todayLabel}
              </Button>
            ) : (
              <div className="h-8 w-16" aria-hidden="true" />
            )}
          </div>
        </div>
      </div>
    </VStack>
  );
};
