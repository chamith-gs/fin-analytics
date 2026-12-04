import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Download, Search, X } from 'lucide-react'
import type { InventoryItem } from '@/types/inventory'
import { fmtCurrency, fmtDate, fmtNumber } from '@/lib/format'
import { useChartColors } from '@/hooks/useTheme'
import { AnimatedNumber } from './AnimatedNumber'
import { ShelfLifeBar, daysLeftLabel } from './ShelfLifeBar'
import { urgencyBadge } from './BatchWatchlist'

type SortKey = 'site' | 'partNo' | 'partDescription' | 'lotBatchNo' | 'locationNo' | 'onHandQty' | 'reservedQty' |
    'availableQty' | 'daysToExpiry' | 'shelfLifePct' | 'unitCost' | 'totalInventoryValue' | 'daysSinceActivity' | 'stockStatus'

const COLS: { key: SortKey; label: string; num?: boolean }[] = [
    { key: 'site', label: 'Site' },
    { key: 'partDescription', label: 'Part' },
    { key: 'lotBatchNo', label: 'Lot / Batch' },
    { key: 'locationNo', label: 'Location' },
    { key: 'onHandQty', label: 'On hand', num: true },
    { key: 'reservedQty', label: 'Reserved', num: true },
    { key: 'availableQty', label: 'Available', num: true },
    { key: 'daysToExpiry', label: 'Expiry' },
    { key: 'shelfLifePct', label: 'Shelf life' },
    { key: 'stockStatus', label: 'Status' },
    { key: 'unitCost', label: 'Unit cost', num: true },
    { key: 'totalInventoryValue', label: 'Value', num: true },
]

const PAGE = 25

function cmp(a: unknown, b: unknown) {
    if (a === b) return 0
    if (a === null || a === undefined || a === '') return 1
    if (b === null || b === undefined || b === '') return -1
    if (typeof a === 'number' && typeof b === 'number') return a - b
    return String(a).localeCompare(String(b), undefined, { numeric: true })
}

export function DetailTable({ items, search, onSearch, onExport, filtered }: {
    items: InventoryItem[]
    search: string
    onSearch: (s: string) => void
    onExport: () => void
    filtered: boolean
}) {
    const c = useChartColors()
    const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'daysToExpiry', dir: 1 })
    const [page, setPage] = useState(0)

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase()
        const list = q
            ? items.filter((i) => [i.partNo, i.partDescription, i.lotBatchNo, i.locationNo, i.site]
                .some((v) => v.toLowerCase().includes(q)))
            : items
        return [...list].sort((a, b) => cmp(a[sort.key], b[sort.key]) * sort.dir)
    }, [items, search, sort])

    useEffect(() => setPage(0), [search, items.length, sort])
    const pages = Math.max(1, Math.ceil(rows.length / PAGE))
    const view = rows.slice(page * PAGE, page * PAGE + PAGE)
    const totalValue = rows.reduce((s, r) => s + r.totalInventoryValue, 0)

    return (
        <div id="detail-table" className="card p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h3 className="text-sm font-semibold text-ink">Stock Lines</h3>
                    <p className="text-xs text-ink-soft">
                        {fmtNumber(rows.length)} {filtered || search ? 'matching' : ''} lines · <span className="tabular">{fmtCurrency(totalValue)}</span>
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-soft" />
                        <input value={search} onChange={(e) => onSearch(e.target.value)} placeholder="Search part, lot, location…"
                            className="w-64 rounded-lg border border-line bg-surface py-1.5 pl-8 pr-7 text-xs text-ink placeholder:text-ink-soft focus:border-accent focus:outline-none" />
                        {search && (
                            <button onClick={() => onSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink" aria-label="Clear search">
                                <X size={13} />
                            </button>
                        )}
                    </div>
                    <button onClick={onExport} title="Export these lines (exact figures from the file) to Excel"
                        className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-soft transition hover:border-accent hover:text-accent">
                        <Download size={13} /> Export
                    </button>
                </div>
            </div>

            <div className="-mx-5 overflow-x-auto">
                <table className="w-full min-w-[1180px] text-sm">
                    <thead>
                        <tr className="border-b border-line text-[11px] uppercase tracking-wide text-ink-soft">
                            {COLS.map((col, i) => (
                                <th key={col.key} className={`py-2 font-medium ${i === 0 ? 'pl-5 pr-3' : i === COLS.length - 1 ? 'pl-3 pr-5' : 'px-3'} ${col.num ? 'text-right' : 'text-left'}`}>
                                    <button onClick={() => setSort((s) => ({ key: col.key, dir: s.key === col.key ? (s.dir === 1 ? -1 : 1) : 1 }))}
                                        className={`inline-flex items-center gap-1 uppercase hover:text-ink ${sort.key === col.key ? 'text-ink' : ''}`}>
                                        {col.label}
                                        {sort.key === col.key && (sort.dir === 1 ? <ArrowUp size={11} /> : <ArrowDown size={11} />)}
                                    </button>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {view.map((r, idx) => (
                            <tr key={`${r.site}|${r.partNo}|${r.lotBatchNo}|${r.locationNo}|${idx}`} className="border-b border-line/60 last:border-0 hover:bg-surface-muted/60">
                                <td className="py-2 pl-5 pr-3 text-ink-soft">{r.site}</td>
                                <td className="max-w-[260px] px-3 py-2">
                                    <div className="truncate font-medium text-ink" title={r.partDescription}>{r.partDescription || '—'}</div>
                                    <div className="text-xs text-ink-soft">{r.partNo}</div>
                                </td>
                                <td className="px-3 py-2 font-mono text-xs text-ink">{r.lotBatchNo || '—'}</td>
                                <td className="max-w-[160px] truncate px-3 py-2 text-xs text-ink-soft" title={r.locationNo}>{r.locationNo || '—'}</td>
                                <td className="px-3 py-2 text-right">
                                    <AnimatedNumber value={r.onHandQty} format={(n) => fmtNumber(Math.round(n))} className="text-ink" />
                                    <span className="ml-1 text-[10px] text-ink-soft">{r.uom}</span>
                                </td>
                                <td className="tabular px-3 py-2 text-right text-ink-soft">{fmtNumber(r.reservedQty)}</td>
                                <td className="px-3 py-2 text-right">
                                    <AnimatedNumber value={r.availableQty} format={(n) => fmtNumber(Math.round(n))} className="text-ink" />
                                </td>
                                <td className="px-3 py-2">
                                    <div className="text-xs text-ink">{fmtDate(r.expirationDate)}</div>
                                    <span className={`mt-0.5 inline-block whitespace-nowrap rounded px-1.5 text-[10px] font-medium ${urgencyBadge[r.expiryBucket]}`}>
                                        {daysLeftLabel(r.daysToExpiry)}
                                    </span>
                                </td>
                                <td className="px-3 py-2"><ShelfLifeBar pct={r.shelfLifePct} color={c.expiry[r.expiryBucket]} /></td>
                                <td className="px-3 py-2">
                                    <span className="inline-flex items-center gap-1.5 text-xs text-ink-soft">
                                        <span className="h-2 w-2 rounded-full" style={{ background: c.status[r.stockStatus] }} />
                                        {r.stockStatus}
                                    </span>
                                </td>
                                <td className="tabular px-3 py-2 text-right text-ink-soft">{fmtCurrency(r.unitCost)}</td>
                                <td className="py-2 pl-3 pr-5 text-right">
                                    <AnimatedNumber value={r.totalInventoryValue} format={fmtCurrency} className="font-medium text-ink" />
                                </td>
                            </tr>
                        ))}
                        {!view.length && (
                            <tr><td colSpan={COLS.length} className="px-5 py-8 text-center text-xs text-ink-soft">No stock lines match.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {pages > 1 && (
                <div className="mt-3 flex items-center justify-end gap-2 text-xs text-ink-soft">
                    <span className="tabular">Page {page + 1} of {pages}</span>
                    <button disabled={page === 0} onClick={() => setPage((p) => p - 1)}
                        className="rounded-md border border-line px-2 py-1 disabled:opacity-40 hover:enabled:text-accent">Prev</button>
                    <button disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}
                        className="rounded-md border border-line px-2 py-1 disabled:opacity-40 hover:enabled:text-accent">Next</button>
                </div>
            )}
        </div>
    )
}
