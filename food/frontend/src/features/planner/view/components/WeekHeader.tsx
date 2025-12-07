import React from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';

import { ChipGroup, VStack, HStack } from '../../../../shared/components/layout';
import { Button, IconActionButton, LabeledSelect } from '../../../../shared/components/ui';
import { SelectItem } from '../../../../shared/components/ui/select';
import { PageHeader, type PageHeaderAction } from '../../../../shared/components/layout/PageHeader';
import type { StartOfWeek } from '../../../../shared/utils/date.utils';
import { RefetchSpinner } from '../../../../shared/components/feedback/RefetchSpinner';

interface WeekHeaderProps {
  title: string;
  description: string;
  rangeLabel: string;
  previousWeekLabel: string;
  nextWeekLabel: string;
  todayButtonLabel: string;
  startOfWeekLabel: string;
  mondayLabel: string;
  sundayLabel: string;
  startOfWeek: StartOfWeek;
  onChangeStartOfWeek: (value: StartOfWeek) => void;
  onGoToPreviousWeek: () => void;
  onGoToNextWeek: () => void;
  onGoToToday: () => void;
  isRefetching: boolean;
  refetchingLabel: string;
  headerActions?: PageHeaderAction[];
}

export const WeekHeader: React.FC<WeekHeaderProps> = ({
  title,
  description,
  rangeLabel,
  previousWeekLabel,
  nextWeekLabel,
  todayButtonLabel,
  startOfWeekLabel,
  mondayLabel,
  sundayLabel,
  startOfWeek,
  onChangeStartOfWeek,
  onGoToPreviousWeek,
  onGoToNextWeek,
  onGoToToday,
  isRefetching,
  refetchingLabel,
  headerActions,
}) => {
  const weekControls = (
    <ChipGroup>
      <Button variant="outline" onClick={onGoToToday}>
        {todayButtonLabel}
      </Button>

      <HStack>
        <IconActionButton
          iconSize="xl"
          onClick={onGoToPreviousWeek}
          aria-label={previousWeekLabel}
          variant="outline"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </IconActionButton>

        <HStack className="text-sm font-medium text-foreground md:text-base w-[200px] md:w-[200px] justify-center">
          <CalendarDays className="h-4 w-4 text-foreground" aria-hidden="true" />
          {rangeLabel}
        </HStack>

        <IconActionButton
          iconSize="xl"
          onClick={onGoToNextWeek}
          aria-label={nextWeekLabel}
          variant="outline"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </IconActionButton>
      </HStack>

      <RefetchSpinner isVisible={isRefetching} label={refetchingLabel} />
    </ChipGroup>
  );

  const weekSettingsSelect = (
    <LabeledSelect
      label={startOfWeekLabel}
      value={startOfWeek}
      onValueChange={(value) => onChangeStartOfWeek(value as StartOfWeek)}
    >
      <SelectItem value="monday">{mondayLabel}</SelectItem>
      <SelectItem value="sunday">{sundayLabel}</SelectItem>
    </LabeledSelect>
  );

  return (
    <VStack className="pb-2">
      <PageHeader
        title={title}
        description={description}
        actions={headerActions}
        icon={<CalendarDays className="h-6 w-6 text-primary" />}
      />

      {/* Mobile: stacked layout */}
      <VStack className="md:hidden" gap={4}>
        {weekControls}
        {weekSettingsSelect}
      </VStack>

      {/* Desktop: horizontal layout */}
      <HStack className="hidden md:flex" justify="between">
        {weekControls}
        {weekSettingsSelect}
      </HStack>
    </VStack>
  );
};
