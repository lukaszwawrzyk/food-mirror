import React from 'react';

import { cn } from '../../utils/cn.utils';

const widthVariants = {
  wide: 'container',
  default: 'max-w-7xl',
  narrow: 'max-w-3xl',
} as const;

export interface PageProps extends React.HTMLAttributes<HTMLDivElement> {
  maxWidth?: keyof typeof widthVariants;
}

export const Page: React.FC<PageProps> = ({ maxWidth = 'default', className, children, ...props }) => {
  return (
    <div
      className={cn(
        'mx-auto flex w-full flex-col items-center gap-4 px-4 pb-3 pt-1 md:pt-3 [&>*]:w-full',
        widthVariants[maxWidth],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
};
