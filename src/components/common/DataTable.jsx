import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { EmptyState } from './EmptyState.jsx';

export function DataTable({
  columns,
  rows,
  loading = false,
  error = null,
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters = null,
  page = 1,
  pageSize = 20,
  totalCount = 0,
  onPageChange,
  emptyTitle = 'No records found',
  emptyDescription = 'Adjust filters or add a new record to get started.',
  emptyIcon,
  emptyAction,
  keyField = 'id'
}) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="rounded-2xl border border-line bg-white shadow-[0_2px_10px_rgba(23,22,19,0.03)]">
      {(onSearchChange || filters) && (
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          {onSearchChange && (
            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="w-full rounded-full border border-line bg-paper py-2 pl-10 pr-4 text-sm text-ink placeholder:text-stone-500 focus:border-ink focus:bg-white focus:outline-none"
              />
            </div>
          )}
          {filters && <div className="flex flex-wrap items-center gap-2">{filters}</div>}
        </div>
      )}

      {error ? (
        <div role="alert" className="p-6 text-sm font-medium text-danger">
          {error}
        </div>
      ) : loading ? (
        <div className="space-y-3 p-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-11 animate-pulse rounded-xl bg-sand-50" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={emptyIcon}
            title={emptyTitle}
            description={emptyDescription}
            action={emptyAction}
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-sand-50/70 text-[11px] font-bold uppercase tracking-wider text-stone-700">
                {columns.map((col) => (
                  <th key={col.key} className={`px-4 py-3 ${col.headerClassName || ''}`}>
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => (
                <tr key={row[keyField]} className="transition-colors hover:bg-sand-50/50">
                  {columns.map((col) => (
                    <td key={col.key} className={`px-4 py-3.5 align-middle ${col.cellClassName || ''}`}>
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {onPageChange && totalCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-stone-700">
          <span>
            Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalCount)} of {totalCount}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
              aria-label="Previous page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white hover:bg-sand-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-semibold">
              Page {page} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages}
              aria-label="Next page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white hover:bg-sand-50 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
