'use client';

import type { ReactNode } from 'react';
import { Input } from '@upllyft-b2b/ui';

export interface FilterBarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  /** Extra filters (NativeSelect, toggles). */
  children?: ReactNode;
  /** Right-aligned actions (primary button). */
  actions?: ReactNode;
}

/** Search box + filter controls + actions, wrapping on small screens. */
export function FilterBar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search…',
  children,
  actions,
}: FilterBarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      {onSearchChange && (
        <div className="sm:w-64">
          <Input
            variant="search"
            value={search ?? ''}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
          />
        </div>
      )}
      {children && (
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      )}
      {actions && (
        <div className="flex items-center gap-2 sm:ml-auto">{actions}</div>
      )}
    </div>
  );
}
