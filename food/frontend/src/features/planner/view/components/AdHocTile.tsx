import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { CalendarIcon, Loader2, MoreVertical, PlusCircleIcon, SparklesIcon } from 'lucide-react';

import { ListItemCard } from '../../../../shared/components/cards';
import { VStack } from '../../../../shared/components/layout';
import { Button } from '../../../../shared/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../../shared/components/ui/dropdown-menu';
import { cn } from '../../../../shared/utils/cn.utils';
import { usePlannerDndContext } from '../dnd/plannerDnd.context';

interface AdHocTileProps {
  label: string;
  miniSelectorLabel: string;
  autoPlaceLabel: string;
  onMiniSelector?: () => void;
  onAutoPlace?: () => void;
  isMiniSelectorActive?: boolean;
  isAutoPlacePending?: boolean;
  enableDrag?: boolean;
}

export const AdHocTile: React.FC<AdHocTileProps> = ({
  label,
  miniSelectorLabel,
  autoPlaceLabel,
  onMiniSelector,
  onAutoPlace,
  isMiniSelectorActive = false,
  isAutoPlacePending = false,
  enableDrag = true,
}) => {
  const { isEnabled, isProcessing } = usePlannerDndContext();
  const isDraggable = enableDrag && isEnabled && !isProcessing;

  const draggable = useDraggable({
    id: 'ad-hoc-tile',
    disabled: !isDraggable,
    data: {
      type: 'adHoc' as const,
    },
  });

  const style = React.useMemo(() => {
    if (!draggable.transform) {
      return undefined;
    }
    return {
      transform: CSS.Translate.toString(draggable.transform),
    } satisfies React.CSSProperties;
  }, [draggable.transform]);

  const draggableClass = isDraggable ? 'cursor-grab active:cursor-grabbing' : undefined;

  const wrapperStyle = React.useMemo(() => {
    if (draggable.isDragging) {
      return { zIndex: 9999 } satisfies React.CSSProperties;
    }
    return undefined;
  }, [draggable.isDragging]);

  return (
    <div style={wrapperStyle} className="relative">
      <div
        ref={draggable.setNodeRef}
        style={style}
        className={draggableClass}
        {...(isDraggable ? draggable.listeners : {})}
        {...(isDraggable ? draggable.attributes : {})}
      >
        <ListItemCard
          className={cn(
            'p-0 transition',
            isMiniSelectorActive && 'border-primary/60 shadow-sm ring-1 ring-primary/20',
          )}
          role="listitem"
        >
          <div className="relative flex h-16 items-center gap-3 px-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
              <PlusCircleIcon className="h-5 w-5" aria-hidden="true" />
            </div>
            <VStack className="min-w-0" gap={0}>
              <span className="text-sm font-semibold text-foreground">{label}</span>
            </VStack>

            <div className="absolute right-2 top-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="h-6 w-6"
                    aria-label={label}
                    onPointerDown={(event) => {
                      event.stopPropagation();
                    }}
                    onClick={(event) => {
                      event.stopPropagation();
                    }}
                  >
                    {isAutoPlacePending ? (
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-hidden="true" />
                    ) : (
                      <MoreVertical className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem
                    onSelect={() => {
                      onMiniSelector?.();
                    }}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    {miniSelectorLabel}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={isAutoPlacePending}
                    onSelect={() => {
                      onAutoPlace?.();
                    }}
                  >
                    {isAutoPlacePending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin text-muted-foreground" aria-hidden="true" />
                    ) : (
                      <SparklesIcon className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    )}
                    {autoPlaceLabel}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </ListItemCard>
      </div>
    </div>
  );
};
