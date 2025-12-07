import React from 'react';
import { Link } from '@tanstack/react-router';
import { useNavigationItems } from '../../../core/navigation/useNavigationItems';
import { cn } from '../../utils/cn.utils';

export const MobileNavigation: React.FC = () => {
  const { mobile: items } = useNavigationItems();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card pb-safe md:hidden">
      {/* Inner island container */}
      <div className="mx-2 my-1 flex rounded-xl bg-muted/80 p-0.5 dark:bg-surface-0">
        {items.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="flex flex-1 flex-col items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-medium transition-all"
            activeOptions={{ exact: item.exact ?? false }}
          >
            {({ isActive }) => (
              <>
                <div
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-lg transition-all',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-md shadow-primary/25'
                      : 'text-muted-foreground'
                  )}
                >
                  {item.icon ? <item.icon className="h-4 w-4" aria-hidden="true" /> : null}
                </div>
                <span
                  className={cn(
                    'leading-none transition-colors',
                    isActive ? 'text-foreground font-semibold' : 'text-muted-foreground'
                  )}
                >
                  {item.label}
                </span>
              </>
            )}
          </Link>
        ))}
      </div>
    </nav>
  );
};
