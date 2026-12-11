import { ArrowRight } from 'lucide-react'
import type { InventoryItem } from '@/types/inventory'
import { fmtCurrency } from '@/lib/format'
import { useChartColors } from '@/hooks/useTheme'
import { ChartCard } from './ChartCard'
import { daysLeftLabel } from './ShelfLifeBar'
import { urgencyBadge } from './BatchWatchlist'

/** Batches that won't sell before they expire — soonest expiry first. */
export function ExpiryAlerts({ lines, riskValue, onOpenPart, onViewAll }: {
    lines: InventoryItem[]
    riskValue: (i: InventoryItem) => number
    onOpenPart: (partNo: string) => void
    onViewAll: () => void
}) {
    const c = useChartColors()
    const atRisk = lines
        .map((l) => ({ l, r: riskValue(l) }))
        .filter((x) => x.r > 0)
        .sort((a, b) => (a.l.daysToExpiry ?? 0) - (b.l.daysToExpiry ?? 0) || b.r - a.r)
    const total = atRisk.reduce((s, x) => s + x.r, 0)
    const max = Math.max(1, ...atRisk.map((x) => x.r))

    return (
        <ChartCard title="Expiry Alerts"
            subtitle={atRisk.length ? `${atRisk.length} batch${atRisk.length === 1 ? '' : 'es'} won't sell in time · ${fmtCurrency(total)} at risk` : 'No batches at risk of expiry'}
            right={atRisk.length > 0 ? (
                <button onClick={onViewAll} className="flex items-center gap-1 text-xs font-medium text-accent hover:underline">
                    View all <ArrowRight size={12} />
                </button>) : undefined}>
            <ul className="-mx-2 space-y-0.5">
                {atRisk.slice(0, 4).map(({ l, r }, i) => (
                    <li key={`${l.partNo}|${l.lotBatchNo}|${l.site}|${i}`}>
                        <button onClick={() => onOpenPart(l.partNo)} className="w-full rounded-lg px-2 py-1 text-left transition hover:bg-surface-muted">
                            <div className="flex items-baseline justify-between gap-2">
                                <span className="truncate text-xs font-medium text-ink" title={l.partDescription}>{l.partDescription || l.partNo}</span>
                                <span className="tabular shrink-0 text-[11px] font-semibold text-down">{fmtCurrency(r)}</span>
                            </div>
                            <div className="mt-0.5 flex items-center gap-2">
                                <span className={`shrink-0 whitespace-nowrap rounded px-1.5 text-[10px] font-medium ${urgencyBadge[l.expiryBucket]}`}>{daysLeftLabel(l.daysToExpiry)}</span>
                                <span className="shrink-0 text-[10px] text-ink-soft">Lot {l.lotBatchNo || '—'} · {l.site}</span>
                                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(r / max) * 100}%`, background: c.expiry[l.expiryBucket] }} />
                                </div>
                            </div>
                        </button>
                    </li>
                ))}
                {!atRisk.length && <li className="px-2 py-6 text-center text-xs text-ink-soft">Everything is expected to sell before expiry.</li>}
            </ul>
        </ChartCard>
    )
}
