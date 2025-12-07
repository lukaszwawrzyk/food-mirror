import React from 'react';
import { ChevronLeft } from 'lucide-react';

import { cn } from '../../utils/cn.utils';
import { PageHeaderActions } from './PageHeaderActions';
import { VStack } from './VStack';
import { HStack } from './HStack';

export interface PageHeaderAction {
  label: string;
  onClick: () => void;
  variant: 'default' | 'secondary' | 'destructive';
  disabled?: boolean;
  icon?: React.ReactNode;
}

export interface PageHeaderProps {
  /**
   * Main page title
   */
  title: string;
  /**
   * Optional description/subtitle
   */
  description?: string;
  /**
   * Optional callback for back/cancel action
   */
  onBackClick?: () => void;
  /**
   * Optional array of actions to display on the right
   */
  actions?: PageHeaderAction[];
  /**
   * Optional badge to display next to the title
   */
  badge?: React.ReactNode;
  /**
   * Optional icon to display before the title
   */
  icon?: React.ReactNode;
  /**
   * Optional content to display in the right section before actions (e.g. chips, filters)
   */
  leadingContent?: React.ReactNode;
  /**
   * Optional additional CSS classes
   */
  className?: string;
  /**
   * Optional test id for the title element
   */
  testId?: string;
}

/**
 * Standardized page header component with title, description, and optional actions.
 * Used across all pages for consistent styling and spacing.
 */
export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  onBackClick,
  actions,
  badge,
  icon,
  leadingContent,
  className,
  testId,
}) => {
  return (
    <VStack className={cn('py-2 sm:py-2', className)} gap={2}>
      {/* Title row: Back arrow + Title (with ellipsis) + Actions - always in one line */}
      <HStack className="gap-0 sm:gap-2 min-h-10">
        {onBackClick && (
          <button
            type="button"
            onClick={onBackClick}
            className="flex shrink-0 h-10 w-10 -ml-2 sm:ml-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            aria-label="Back"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
        {/* Title section with badge - flexes and shrinks with ellipsis */}
        <HStack className="min-w-0 flex-1 gap-2 sm:gap-3">
          {icon && (
            <div className="hidden sm:flex shrink-0 h-10 w-10 items-center justify-center rounded-lg bg-primary/15 text-primary border border-primary/20">
              {icon}
            </div>
          )}
          <h1 className="truncate font-bold text-foreground text-xl sm:text-2xl" data-test-id={testId}>
            {title}
          </h1>
          {badge}
        </HStack>
        {/* Right section: leading content + actions - never shrink */}
        {(leadingContent || (actions && actions.length > 0)) ? (
          <HStack className="shrink-0 gap-0 items-center">
            {leadingContent}
            {actions && actions.length > 0 ? (
              <PageHeaderActions actions={actions} />
            ) : null}
          </HStack>
        ) : null}
      </HStack>
      {/* Subtitle below - separate from title row */}
      {description ? (
        <p className="text-xs text-muted-foreground sm:text-sm">{description}</p>
      ) : null}
    </VStack>
  );
};
