import React from 'react';

import { DialogContent } from '../ui/dialog';
import { cn } from '../../utils/cn.utils';

const widthVariants = {
  narrow: 'sm:max-w-lg',
  default: 'sm:max-w-2xl',
  wide: 'sm:max-w-4xl',
  full: 'sm:max-w-6xl',
} as const;

type ModalMaxWidth = keyof typeof widthVariants;
type MobileMode = 'dialog' | 'drawer';

type DialogContentComponentProps = React.ComponentProps<typeof DialogContent>;

export interface ModalSurfaceProps extends DialogContentComponentProps {
  maxWidth?: ModalMaxWidth;
  mobileMode?: MobileMode;
}

export const ModalSurface: React.FC<ModalSurfaceProps> = ({
  maxWidth = 'default',
  mobileMode,
  className,
  children,
  ...props
}) => {
  const resolvedMobileMode: MobileMode =
    mobileMode ?? (maxWidth === 'narrow' ? 'dialog' : 'drawer');
  const shouldUseDrawer = resolvedMobileMode === 'drawer';

  const baseClasses =
    'flex max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100vw-1rem)] flex-col gap-6 overflow-y-auto rounded-lg bg-background p-4 shadow-lg sm:max-h-[calc(100vh-4rem)] sm:gap-6 sm:p-6';

  const drawerClasses =
    'bottom-0 left-0 right-0 top-auto translate-x-0 translate-y-0 h-[100dvh] max-h-[100dvh] max-w-full rounded-none rounded-t-3xl border-0 max-sm:data-[state=closed]:slide-out-to-bottom max-sm:data-[state=open]:slide-in-from-bottom sm:bottom-auto sm:left-1/2 sm:right-auto sm:top-1/2 sm:h-auto sm:max-h-[calc(100vh-4rem)] sm:translate-x-[-50%] sm:translate-y-[-50%] sm:rounded-lg sm:border sm:data-[state=closed]:fade-out-0 sm:data-[state=open]:fade-in-0 sm:data-[state=closed]:zoom-out-95 sm:data-[state=open]:zoom-in-95';

  return (
    <DialogContent
      {...props}
      className={cn(
        baseClasses,
        widthVariants[maxWidth],
        shouldUseDrawer ? drawerClasses : '',
        className,
      )}
    >
      {children}
    </DialogContent>
  );
};
