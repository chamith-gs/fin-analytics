import { useState } from 'react'
import type { InventoryItem } from '@/types/inventory'
import { batches } from '@/lib/metrics'
import { fmtCurrency, fmtDate, fmtNumber } from '@/lib/format'
import { useChartColors } from '@/hooks/useTheme'
import { AnimatedNumber } from './AnimatedNumber'
import { ChartCard } from './ChartCard'
import { ShelfLifeBar, daysLeftLabel } from './ShelfLifeBar'

export const urgencyBadge: Record<string, string> = {
    expired: 'bg-down/10 text-down',
    '0-30': 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
    '31-90': 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
    '91-180': 'bg-lime-500/10 text-lime-700 dark:text-lime-400',
    '181-365': 'bg-up/10 text-up',
    '>365': 'bg-up/10 text-up',
    none: 'bg-surface-muted text-ink-soft',
}

export function BatchWatchlist({ items, onOpenBatch }: { items: InventoryItem[]; onOpenBatch: (lot: string) => void }) {
    const c = useChartColors()
    const [all, setAll] = useState(false)
    const list = batches(items)
        .filter((b) => b.daysToExpiry !== null)
        .sort((a, b) => (a.daysToExpiry ?? 0) - (b.daysToExpiry ?? 0))
    const rows = all ? list : list.slice(0, 8)

    return (
        <ChartCard title="Batch Expiry Watchlist" subtitle={`${list.length} batches with an expiry date · most urgent first · click a batch for its stock lines`}
            right={list.length > 8 ? (
                <button onClick={() => setAll((a) => !a)} className="text-xs font-medium text-accent hover:underline">
                    {all ? 'Show top 8' : `Show all ${list.length}`}
                </button>) : undefined}>
            <div className="-mx-5 overflow-x-auto">
                <table className="w-full min-w-[860px] text-sm">
                    <thead>
                        <tr className="border-b border-line text-left text-[11px] uppercase tracking-wide text-ink-soft">
                            <th className="px-5 py-2 font-medium">Batch / Lot</th>
                            <th className="px-3 py-2 font-medium">Part</th>
                            <th className="px-3 py-2 font-medium">Site</th>
                            <th className="px-3 py-2 text-right font-medium">Qty</th>
                            <th className="px-3 py-2 font-medium">Expiry</th>
                            <th className="px-3 py-2 font-medium">Status</th>
                            <th className="px-3 py-2 font-medium">Shelf life left</th>
                            <th className="px-5 py-2 text-right font-medium">Value at risk</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((b) => (
                            <tr key={b.key} onClick={() => onOpenBatch(b.lotBatchNo || b.partNo)}
                                className="cursor-pointer border-b border-line/60 last:border-0 hover:bg-surface-muted/60">
                                <td className="px-5 py-2.5 font-mono text-xs font-medium text-ink">{b.lotBatchNo || '—'}</td>
                                <td className="max-w-[260px] px-3 py-2.5">
                                    <div className="truncate font-medium text-ink">{b.partDescription || b.partNo}</div>
                                    <div className="text-xs text-ink-soft">{b.partNo}{b.locations > 1 ? ` · ${b.locations} locations` : ''}</div>
                                </td>
                                <td className="px-3 py-2.5 text-ink-soft">{b.sites.join(', ')}</td>
                                <td className="px-3 py-2.5 text-right">
                                    <AnimatedNumber value={b.onHandQty} format={(n) => fmtNumber(Math.round(n))} className="text-ink" />
                                    <span className="ml-1 text-xs text-ink-soft">{b.uom}</span>
                                </td>
                                <td className="px-3 py-2.5 text-ink-soft">{fmtDate(b.expirationDate)}</td>
                                <td className="px-3 py-2.5">
                                    <span className={`whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${urgencyBadge[b.expiryBucket]}`}>
                                        {daysLeftLabel(b.daysToExpiry)}
                                    </span>
                                </td>
                                <td className="px-3 py-2.5"><ShelfLifeBar pct={b.shelfLifePct} color={c.expiry[b.expiryBucket]} /></td>
                                <td className="px-5 py-2.5 text-right">
                                    <AnimatedNumber value={b.value} format={fmtCurrency} className="font-medium text-ink" />
                                </td>
                            </tr>
                        ))}
                        {!rows.length && (
                            <tr><td colSpan={8} className="px-5 py-6 text-center text-xs text-ink-soft">No batches match the current filters.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </ChartCard>
    )
}
