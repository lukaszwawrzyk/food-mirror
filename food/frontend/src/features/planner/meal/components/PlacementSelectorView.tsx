import React from 'react';
import { CheckIcon } from 'lucide-react';
import type { CellCoord } from '../../../../api/gen/types.gen';
import { Checkbox } from '../../../../shared/components/ui/checkbox';
import { Label } from '../../../../shared/components/ui/label';
import { cn } from '../../../../shared/utils/cn.utils';
import { HStack, VStack, Grid } from '../../../../shared/components/layout';
import { useTranslation } from '../../../../core/i18n';
import type { PlannerDayVM, PlannerSlotVM } from '../../view/types';
import { PlannerTile } from './PlannerTile';

interface PlacementSelectorViewProps {
  days: PlannerDayVM[];
  slots: PlannerSlotVM[];
  selectedCells: CellCoord[];
  autoPlaceEnabled: boolean;
  onCellsChange: (cells: CellCoord[]) => void;
  onAutoPlaceChange: (enabled: boolean) => void;
  showAutoPlace?: boolean;
  singleSelection?: boolean;
}

const buildCellKey = (cell: CellCoord): string => `${cell.date}|${cell.slotId}`;

export const PlacementSelectorView: React.FC<PlacementSelectorViewProps> = ({
  days,
  slots,
  selectedCells,
  autoPlaceEnabled,
  onCellsChange,
  onAutoPlaceChange,
  showAutoPlace = true,
  singleSelection = false,
}) => {
  const { t } = useTranslation();

  const selectedSet = React.useMemo(
    () => new Set(selectedCells.map((c) => buildCellKey(c))),
    [selectedCells]
  );

  const occupancy = React.useMemo(() => {
    const map = new Map<string, boolean>();
    for (const day of days) {
      for (const slot of day.slots) {
        map.set(buildCellKey({ date: day.dateIso, slotId: slot.slotId }), slot.meals.length > 0);
      }
    }
    return map;
  }, [days]);

  const handleToggleCell = React.useCallback(
    (cell: CellCoord) => {
      const key = buildCellKey(cell);
      const newSet = new Set(selectedSet);

      if (singleSelection) {
        // In single selection mode, selecting a cell deselects others
        if (newSet.has(key)) {
          // If clicking the already selected cell, deselect it
          newSet.delete(key);
        } else {
          // Select only this cell
          newSet.clear();
          newSet.add(key);
        }
      } else {
        // Multi-selection mode (original behavior)
        if (newSet.has(key)) {
          newSet.delete(key);
        } else {
          newSet.add(key);
        }
      }

      const newCells = Array.from(newSet).map((k) => {
        const [date, slotId] = k.split('|');
        return { date, slotId } satisfies CellCoord;
      });
      onCellsChange(newCells);
    },
    [selectedSet, onCellsChange, singleSelection]
  );

  const gridColumns = React.useMemo(
    () => `auto repeat(${slots.length}, minmax(0, 1fr))`,
    [slots.length]
  );

  const renderCell = (day: PlannerDayVM, slot: PlannerSlotVM) => {
    const cell = { date: day.dateIso, slotId: slot.slotId } satisfies CellCoord;
    const key = buildCellKey(cell);
    const selectedState = selectedSet.has(key);
    const occupied = occupancy.get(key) ?? false;

    const ariaLabelParts = [day.fullLabel ?? day.label, slot.slotName];
    if (occupied) {
      ariaLabelParts.push(t('recipes.planner.library.miniSelector.occupied'));
    } else {
      ariaLabelParts.push(t('recipes.planner.library.miniSelector.available'));
    }
    if (selectedState) {
      ariaLabelParts.push(t('recipes.planner.library.miniSelector.selected'));
    }

    return (
      <PlannerTile
        key={key}
        as="button"
        type="button"
        variant="button"
        className={cn(
          'relative',
          showAutoPlace && autoPlaceEnabled && 'cursor-not-allowed opacity-50',
          occupied && 'border-accent bg-accent',
          selectedState && 'border-primary bg-primary/10',
          selectedState && occupied && 'ring-2 ring-accent/40'
        )}
        onClick={() => handleToggleCell(cell)}
        disabled={showAutoPlace && autoPlaceEnabled}
        aria-pressed={selectedState}
        aria-label={ariaLabelParts.join(' · ')}
      >
        {selectedState ? (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-background">
            <CheckIcon className="h-4 w-4" aria-hidden="true" />
          </span>
        ) : null}
      </PlannerTile>
    );
  };

  return (
    <VStack>
      {/* Auto-place checkbox - conditionally shown */}
      {showAutoPlace && (
        <HStack>
          <Checkbox
            id="auto-place"
            checked={autoPlaceEnabled}
            onCheckedChange={onAutoPlaceChange}
          />
          <Label htmlFor="auto-place" className="text-base font-medium cursor-pointer">
            {t('recipes.planner.wizard.placement.autoPlaceLabel')}
          </Label>
        </HStack>
      )}

      {/* Grid */}
      <Grid
        role="grid"
        gap={2}
        aria-readonly={showAutoPlace && autoPlaceEnabled}
        className={cn(showAutoPlace && autoPlaceEnabled && 'opacity-50 pointer-events-none')}
        style={{ gridTemplateColumns: gridColumns }}
      >
          {/* Day column header */}
          <HStack justify="start" className="rounded-md border border-transparent bg-background p-2 text-left text-sm font-medium text-muted-foreground">
            {t('recipes.planner.library.miniSelector.dayColumn')}
          </HStack>

          {/* Slot headers with time */}
          {slots.map((slot) => (
            <PlannerTile key={slot.slotId} variant="header">
              <div>{slot.slotName}</div>
              <div className="text-xs text-muted-foreground">{slot.timeOfDay}</div>
            </PlannerTile>
          ))}

          {/* Day rows */}
          {days.map((day) => (
            <React.Fragment key={day.dateIso}>
              <PlannerTile variant="day">
                {day.label}
              </PlannerTile>
              {slots.map((slot) => renderCell(day, slot))}
            </React.Fragment>
          ))}
      </Grid>

      {/* Legend */}
      <HStack wrap={true} gap={4} className="text-xs text-muted-foreground border-t pt-4">
        <HStack>
          <PlannerTile variant="legend" />
          {t('recipes.planner.library.miniSelector.legend.available')}
        </HStack>
        <HStack>
          <PlannerTile variant="legend" className="border-accent bg-accent" />
          {t('recipes.planner.library.miniSelector.legend.occupied')}
        </HStack>
        <HStack>
          <PlannerTile variant="legend" className="border-primary bg-primary/10" />
          {t('recipes.planner.library.miniSelector.legend.selected')}
        </HStack>
      </HStack>
    </VStack>
  );
};
