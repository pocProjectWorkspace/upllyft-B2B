'use client';

import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@upllyft-b2b/ui';
import { ErrorState } from '@/components/error-state';
import { TableSkeleton } from '@/components/skeletons';

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  /** Extra classes on both header and cell (alignment, width, hide on small screens). */
  className?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: () => void;
  /** Rendered inside the card when there are no rows (after filtering). */
  empty: ReactNode;
  /** Client-side page size; the platform's org endpoints return whole lists. */
  pageSize?: number;
  /** Optional row click (also makes rows keyboard-focusable). */
  onRowClick?: (row: T) => void;
  caption?: string;
}

/**
 * The list recipe from the platform's clinic/admin pages: white rounded card, shared
 * Table primitives, skeleton while loading, inline error with retry, empty slot, and
 * the "Previous · Page x of y · Next" footer.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  isLoading,
  isError,
  error,
  onRetry,
  empty,
  pageSize = 20,
  onRowClick,
  caption,
}: DataTableProps<T>) {
  const [requestedPage, setPage] = useState(1);
  const total = rows?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  // Clamp rather than reset in an effect: when a filter shrinks the row set the
  // current page simply falls back to the last valid one.
  const page = Math.min(requestedPage, totalPages);

  const visible = useMemo(() => {
    if (!rows) return [];
    const start = (page - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [rows, page, pageSize]);

  if (isLoading)
    return <TableSkeleton rows={Math.min(pageSize, 6)} cols={columns.length} />;

  if (isError) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100">
        <ErrorState
          variant="inline"
          error={error instanceof Error ? error : undefined}
          onRetry={onRetry}
        />
      </div>
    );
  }

  if (total === 0) return <>{empty}</>;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <Table>
        {caption && <caption className="sr-only">{caption}</caption>}
        <TableHeader>
          <TableRow className="bg-gray-50/60 hover:bg-gray-50/60">
            {columns.map((c) => (
              <TableHead key={c.key} className={c.className}>
                {c.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.map((row) => (
            <TableRow
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              onKeyDown={
                onRowClick
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onRowClick(row);
                      }
                    }
                  : undefined
              }
              className={
                onRowClick
                  ? 'cursor-pointer focus-visible:outline-none focus-visible:bg-teal-50/50'
                  : undefined
              }
            >
              {columns.map((c) => (
                <TableCell key={c.key} className={c.className}>
                  {c.cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Previous
          </Button>
          <p className="text-sm text-gray-500">
            Page {page} of {totalPages}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
