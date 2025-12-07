import React from 'react';
import { ArrowUpDown } from 'lucide-react';
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';

import { useTranslation } from '../../../../../core/i18n';
import { ChipGroup, VStack } from '../../../../../shared/components/layout';
import { Badge } from '../../../../../shared/components/ui/badge';
import { Button } from '../../../../../shared/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../../../shared/components/ui/table';
import { cn } from '../../../../../shared/utils/cn.utils';
import type { SessionViewModel } from '../types';

interface SessionsTableProps {
  sessions: SessionViewModel[];
  onRevoke: (session: SessionViewModel) => void;
  disableActions?: boolean;
}

const getStatusLabel = (
  session: SessionViewModel,
  translate: ReturnType<typeof useTranslation>['t'],
) => {
  if (session.status === 'revoked') {
    return translate('sessions.status.revokedWithTime', { timestamp: session.formattedRevokedAt });
  }
  if (session.status === 'current') {
    return translate('sessions.status.current');
  }
  return translate('sessions.status.active');
};

const getStatusClassName = (session: SessionViewModel) => {
  if (session.status === 'revoked') {
    return 'text-destructive';
  }
  if (session.status === 'current') {
    return 'text-primary';
  }
  return 'text-foreground';
};

export const SessionsTable: React.FC<SessionsTableProps> = ({
  sessions,
  onRevoke,
  disableActions = false,
}) => {
  const { t } = useTranslation();
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: 'issuedAt', desc: true },
  ]);

  const columns = React.useMemo<ColumnDef<SessionViewModel>[]>(
    () => [
      {
        id: 'device',
        accessorFn: (session) => session.userAgent ?? '',
        header: ({ column }) => (
          <Button
            type="button"
            variant="ghost"
            className="-ml-2 h-auto px-2 text-left font-semibold"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            {t('sessions.table.device')}
            <ArrowUpDown className="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>
        ),
        cell: ({ row }) => {
          const session = row.original;
          const deviceLabel = session.userAgent ?? t('sessions.table.unknownDevice');
          return (
            <VStack gap={2} className="text-sm text-foreground">
              <ChipGroup>
                {session.isCurrent ? (
                  <Badge variant="default">{t('sessions.status.current')}</Badge>
                ) : null}
                <span className="font-medium leading-5">{deviceLabel}</span>
              </ChipGroup>
            </VStack>
          );
        },
        sortingFn: (rowA, rowB) => {
          const a = rowA.original.userAgent ?? '';
          const b = rowB.original.userAgent ?? '';
          return a.localeCompare(b);
        },
      },
      {
        id: 'issuedAt',
        accessorFn: (session) => session.issuedAtDate.getTime(),
        header: ({ column }) => (
          <Button
            type="button"
            variant="ghost"
            className="-ml-2 h-auto px-2 text-left font-semibold"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            {t('sessions.table.issued')}
            <ArrowUpDown className="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>
        ),
        cell: ({ row }) => row.original.formattedIssuedAt,
        sortingFn: (rowA, rowB) =>
          rowA.original.issuedAtDate.getTime() - rowB.original.issuedAtDate.getTime(),
      },
      {
        id: 'lastSeen',
        accessorFn: (session) => session.lastSeenAtDate?.getTime() ?? 0,
        header: ({ column }) => (
          <Button
            type="button"
            variant="ghost"
            className="-ml-2 h-auto px-2 text-left font-semibold"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            {t('sessions.table.lastSeen')}
            <ArrowUpDown className="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>
        ),
        cell: ({ row }) => row.original.formattedLastSeenAt,
        sortingFn: (rowA, rowB) => {
          const a = rowA.original.lastSeenAtDate?.getTime() ?? 0;
          const b = rowB.original.lastSeenAtDate?.getTime() ?? 0;
          return a - b;
        },
      },
      {
        id: 'refreshExpires',
        accessorFn: (session) => session.refreshExpiresAtDate.getTime(),
        header: ({ column }) => (
          <Button
            type="button"
            variant="ghost"
            className="-ml-2 h-auto px-2 text-left font-semibold"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            {t('sessions.table.refreshExpires')}
            <ArrowUpDown className="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>
        ),
        cell: ({ row }) => row.original.formattedRefreshExpiresAt,
        sortingFn: (rowA, rowB) =>
          rowA.original.refreshExpiresAtDate.getTime() - rowB.original.refreshExpiresAtDate.getTime(),
      },
      {
        id: 'status',
        accessorFn: (session) => session.status,
        header: ({ column }) => (
          <Button
            type="button"
            variant="ghost"
            className="-ml-2 h-auto px-2 text-left font-semibold"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            {t('sessions.table.status')}
            <ArrowUpDown className="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>
        ),
        cell: ({ row }) => {
          const session = row.original;
          return (
            <span className={cn('text-sm font-medium', getStatusClassName(session))}>
              {getStatusLabel(session, t)}
            </span>
          );
        },
        sortingFn: (rowA, rowB) => {
          const getWeight = (session: SessionViewModel) => {
            if (session.status === 'current') {
              return 2;
            }
            if (session.status === 'active') {
              return 1;
            }
            return 0;
          };
          return getWeight(rowA.original) - getWeight(rowB.original);
        },
      },
      {
        id: 'actions',
        enableSorting: false,
        cell: ({ row }) => {
          const session = row.original;
          return (
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="ghost"
                disabled={session.isCurrent || session.status === 'revoked' || disableActions}
                onClick={() => onRevoke(session)}
              >
                {t('sessions.actions.revoke')}
              </Button>
            </div>
          );
        },
        header: () => (
          <span className="sr-only">{t('sessions.table.actions')}</span>
        ),
        meta: {
          className: 'text-right',
        },
      },
    ],
    [disableActions, onRevoke, t],
  );

  const table = useReactTable({
    data: sessions,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <Table>
      <TableHeader>
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow key={headerGroup.id}>
            {headerGroup.headers.map((header) => (
              <TableHead
                key={header.id}
                className={cn(
                  header.column.id === 'actions' ? 'text-right' : undefined,
                  typeof header.column.columnDef.header === 'string' ? 'font-semibold' : undefined,
                )}
              >
                {header.isPlaceholder
                  ? null
                  : flexRender(header.column.columnDef.header, header.getContext())}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow
            key={row.id}
            className={cn(row.original.isCurrent ? 'bg-accent/60' : undefined)}
          >
            {row.getVisibleCells().map((cell) => (
              <TableCell
                key={cell.id}
                className={cn(cell.column.id === 'actions' ? 'text-right' : undefined)}
              >
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};
