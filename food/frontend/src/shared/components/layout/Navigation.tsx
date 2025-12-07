import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from '@tanstack/react-router';
import { toast } from 'sonner';
import { ChefHat, ChevronDown } from 'lucide-react';

import { useAuth } from '../../../core/auth/useAuth';
import { Button } from '../ui/button';
import { Spinner } from '../ui/spinner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { useTranslation } from '../../../core/i18n';
import { UserMenu } from './UserMenu';
import { HStack } from './HStack';
import { useNavigationItems } from '../../../core/navigation/useNavigationItems';
import { cn } from '../../utils/cn.utils';

export const Navigation: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, isInitializing, user, logout } = useAuth();
  const [isProcessing, setIsProcessing] = useState(false);
  const { t } = useTranslation();
  const { desktop: navigationItems } = useNavigationItems();

  const handleLogout = async () => {
    setIsProcessing(true);
    try {
      await logout();
      toast.success(t('auth.navigation.logoutSuccess'));
      navigate({ to: '/login', search: { returnTo: undefined } });
    } catch {
      toast.error(t('auth.navigation.logoutError'));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card shadow-sm">
      <HStack justify="between" className="container mx-auto h-12 md:h-16 px-4">
        {/* Brand */}
        <Link to="/">
          <HStack className="gap-3 group">
            <div className="brand-icon h-10 w-10 transition-all">
              <ChefHat className="h-5 w-5" />
            </div>
            <span className="text-lg md:text-xl font-bold tracking-tight text-foreground">
              Food<span className="text-primary">Assistant</span>
            </span>
          </HStack>
        </Link>

        {/* Desktop Navigation - Island Style */}
        <nav className="hidden md:block">
          <div className="nav-island gap-1">
            {navigationItems.map((item) => {
              if (item.children) {
                // Check if any child is active
                const isChildActive = item.children.some(child =>
                  location.pathname.startsWith(child.to)
                );
                // Also check if the parent itself is active (e.g. /catalog)
                const isParentActive = location.pathname === item.to;
                const isActive = isChildActive || isParentActive;

                return (
                  <DropdownMenu key={item.to}>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant={isActive ? 'secondary' : 'ghost'}
                        size="sm"
                        className={cn(
                          "gap-2 rounded-lg data-[state=open]:bg-surface-2 data-[state=open]:text-accent-foreground",
                          isActive && 'text-primary bg-surface-2'
                        )}
                      >
                        {item.icon && <item.icon className="h-4 w-4" />}
                        {item.label}
                        <ChevronDown className="h-3 w-3 opacity-50" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      {item.children.map((child) => (
                        <DropdownMenuItem key={child.to} asChild>
                          <Link
                            to={child.to}
                            className="w-full cursor-pointer gap-2"
                            activeOptions={{ exact: child.exact ?? false }}
                          >
                            {child.icon && <child.icon className="h-4 w-4" />}
                            {child.label}
                          </Link>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                );
              }

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  activeOptions={{ exact: item.exact ?? false }}
                >
                  {({ isActive }) => (
                    <Button
                      variant={isActive ? 'secondary' : 'ghost'}
                      size="sm"
                      className={cn(
                        'gap-2 rounded-lg',
                        isActive && 'text-primary bg-surface-2'
                      )}
                    >
                      {item.icon && <item.icon className="h-4 w-4" />}
                      {item.label}
                    </Button>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>

        {isInitializing ? (
          <Spinner className="h-5 w-5 text-muted-foreground" />
        ) : isAuthenticated && user ? (
          <UserMenu user={user} onLogout={handleLogout} isProcessing={isProcessing} />
        ) : (
          <HStack>
            <Link to="/login" search={{ returnTo: undefined }}>
              <Button variant="ghost" size="sm">
                {t('navigation.login')}
              </Button>
            </Link>
            <Link to="/register" search={{ returnTo: undefined }}>
              <Button size="sm">{t('navigation.register')}</Button>
            </Link>
          </HStack>
        )}
      </HStack>
    </header>
  );
};
