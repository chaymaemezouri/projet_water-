import { useMemo, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from './ui/button.tsx'

export interface Column<T> {
  key: string
  header: string
  sortValue?: (row: T) => string | number
  render: (row: T) => ReactNode
  className?: string
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  onRow,
  empty = 'Aucune donnée pour ces filtres.',
  pageSize = 8,
}: {
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T) => string
  onRow?: (row: T) => void
  empty?: string
  pageSize?: number
}) {
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(0)
  const sorted = useMemo(() => {
    const column = columns.find((item) => item.key === sortKey)
    if (!column?.sortValue) return rows
    const copy = [...rows]
    copy.sort((a, b) => {
      const left = column.sortValue?.(a) ?? ''
      const right = column.sortValue?.(b) ?? ''
      const compared = typeof left === 'number' && typeof right === 'number' ? left - right : String(left).localeCompare(String(right), 'fr')
      return direction === 'asc' ? compared : -compared
    })
    return copy
  }, [rows, columns, sortKey, direction])
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize))
  const safePage = Math.min(page, pageCount - 1)
  const slice = sorted.slice(safePage * pageSize, safePage * pageSize + pageSize)

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead className="bg-canvas text-left text-xs font-medium text-muted">
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col" className="px-3 py-2 font-medium">
                  {column.sortValue ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1"
                      onClick={() => {
                        setDirection(sortKey === column.key && direction === 'asc' ? 'desc' : 'asc')
                        setSortKey(column.key)
                        setPage(0)
                      }}
                    >
                      {column.header}
                      {sortKey === column.key ? (direction === 'asc' ? ' ↑' : ' ↓') : ''}
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slice.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-3 py-8 text-center text-muted">{empty}</td>
              </tr>
            ) : (
              slice.map((row) => (
                <tr
                  key={rowKey(row)}
                  className={onRow ? 'cursor-pointer border-t border-line hover:bg-canvas' : 'border-t border-line'}
                  onClick={onRow ? () => onRow(row) : undefined}
                >
                  {columns.map((column) => (
                    <td key={column.key} className={`px-3 py-2.5 align-middle ${column.className ?? ''}`}>{column.render(row)}</td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-line px-3 py-2 text-xs text-muted">
        <span>{sorted.length === 0 ? '0' : `${safePage * pageSize + 1}–${Math.min(sorted.length, (safePage + 1) * pageSize)} sur ${sorted.length}`}</span>
        <div className="flex gap-1">
          <Button variant="secondary" size="sm" aria-label="Page précédente" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="secondary" size="sm" aria-label="Page suivante" disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
