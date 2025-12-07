import React from 'react';
import { TableCell, TableRow } from '../../../../shared/components/ui/table';

const SKELETON_ROWS = [0, 1, 2, 3, 4];

/**
 * Skeleton loading state for ProductsTable
 * Displays animated placeholder rows during data loading
 */
export const ProductsTableSkeleton: React.FC = () => {
  return (
    <>
      {SKELETON_ROWS.map((key) => (
        <TableRow key={key}>
          <TableCell>
            <div className="h-5 w-3/5 animate-pulse rounded bg-muted" />
          </TableCell>
          <TableCell>
            <div className="h-5 w-1/2 animate-pulse rounded bg-muted" />
          </TableCell>
          <TableCell>
            <div className="h-5 w-12 animate-pulse rounded bg-muted" />
          </TableCell>
          <TableCell>
            <div className="h-5 w-12 animate-pulse rounded bg-muted" />
          </TableCell>
          <TableCell>
            <div className="h-5 w-12 animate-pulse rounded bg-muted" />
          </TableCell>
          <TableCell>
            <div className="h-5 w-12 animate-pulse rounded bg-muted" />
          </TableCell>
          <TableCell>
            <div className="ml-auto h-5 w-8 animate-pulse rounded bg-muted" />
          </TableCell>
        </TableRow>
      ))}
    </>
  );
};
