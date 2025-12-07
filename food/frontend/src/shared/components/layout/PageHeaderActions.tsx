import React from 'react';
import { MoreVertical } from 'lucide-react';
import { Button } from '../ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { HStack } from './HStack';
import { usePageHeaderActions } from '../../hooks/usePageHeaderActions';
import type { PageHeaderAction } from './PageHeader';

export const PageHeaderActions: React.FC<{ actions: PageHeaderAction[] }> = ({ actions }) => {
  const { primaryAction, visibleActions, menuActions, isMobile } = usePageHeaderActions(actions);

  return (
    <HStack>
      {menuActions.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size={isMobile ? "icon-sm" : "icon"}>
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {menuActions.map((action) => (
              <DropdownMenuItem
                key={action.label}
                onClick={action.onClick}
                disabled={action.disabled}
                variant={action.variant === 'destructive' ? 'destructive' : 'default'}
              >
                {action.icon}
                {action.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {visibleActions.map((action) => (
        <Button
          key={action.label}
          variant={action.variant}
          size={isMobile ? "sm" : "default"}
          onClick={action.onClick}
          disabled={action.disabled}
        >
          {action.icon}
          {action.label}
        </Button>
      ))}
      {primaryAction && (
        <Button
          variant="default"
          size={isMobile ? "sm" : "default"}
          onClick={primaryAction.onClick}
          disabled={primaryAction.disabled}
        >
          {primaryAction.icon}
          {primaryAction.label}
        </Button>
      )}
    </HStack>
  );
};
