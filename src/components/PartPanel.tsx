import { X } from 'lucide-react'
import type { InventoryItem } from '@/types/inventory'
import { fmtCurrency, fmtDate, fmtNumber } from '@/lib/format'
import { useChartColors } from '@/hooks/useTheme'
import { AnimatedNumber } from './AnimatedNumber'
import { ShelfLifeBar, daysLeftLabel } from './ShelfLifeBar'
import { urgencyBadge } from './BatchWatchlist'
import { ReorderSummary } from './Reorder'
import type { PartReorder } from '@/lib/metrics'

/** Breakdown of one part: every batch, at every site, with expiry. */
export function PartPanel({ lines, reorder, onClose }: { lines: InventoryItem[]; reorder?: PartReorder; onClose: () => void }) {
    const c = useChartColors()
    if (!lines.length) return null
    const head = lines[0]
    const rows = [...lines].sort((a, b) => (a.daysToExpiry ?? 1e9) - (b.daysToExpiry ?? 1e9))
    const available = lines.reduce((s, l) => s + l.availableQty, 0)
    const value = lines.reduce((s, l) => s + l.totalInventoryValue, 0)
    const batches = new Set(lines.map((l) => l.lotBatchNo)).size
    const sites = [...new Set(lines.map((l) => l.site))]
    const bySite = sites.map((s) => ({ site: s, qty: lines.filter((l) => l.site === s).reduce((a, l) => a + l.availableQty, 0) }))
    const next = rows.find((r) => r.daysToExpiry !== null && r.daysToExpiry >= 0)

    return (
        <div className="card mb-4 overflow-hidden border-accent/40">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line bg-accent/5 px-5 py-4">
                <div className="min-w-0">
                    <div className="font-mono text-xs font-semibold text-accent">{head.partNo}</div>
                    <h2 className="text-lg font-semibold text-ink">{head.partDescription}</h2>
                    <p className="text-xs text-ink-soft">
                        {[head.salesGroup, head.salesManager].filter(Boolean).join(' · ') || '—'}
                    </p>
                </div>
                <div className="flex items-start gap-6">
                    <Stat label="Available">
                        <AnimatedNumber value={available} format={(n) => fmtNumber(Math.round(n))} />
                    </Stat>
                    <Stat label="Value"><AnimatedNumber value={value} format={fmtCurrency} /></Stat>
                    <Stat label="Batches">{batches}</Stat>
                    <Stat label="Next expiry">{next ? daysLeftLabel(next.daysToExpiry) : '—'}</Stat>
                    <button onClick={onClose} aria-label="Close part" className="rounded-lg p-1 text-ink-soft hover:bg-surface-muted hover:text-ink">
                        <X size={16} />
                    </button>
                </div>
            </div>

            {reorder && <div className="border-b border-line px-5 py-3"><ReorderSummary p={reorder} /></div>}

            <div className="flex flex-wrap gap-2 px-5 pt-4">
                {bySite.map((s) => (
                    <span key={s.site} className="rounded-full bg-surface-muted px-3 py-1 text-xs text-ink-soft">
                        <span className="font-medium text-ink">{s.site}</span> · <span className="tabular">{fmtNumber(s.qty)}</span> available
                    </span>
                ))}
            </div>

            <div className="overflow-x-auto px-0 pb-2 pt-2">
                <table className="w-full min-w-[760px] text-sm">
                    <thead>
                        <tr className="border-b border-line text-left text-[11px] uppercase tracking-wide text-ink-soft">
                            <th className="px-5 py-2 font-medium">Batch / Lot</th>
                            <th className="px-3 py-2 font-medium">Site</th>
                            <th className="px-3 py-2 text-right font-medium">Available</th>
                            <th className="px-3 py-2 font-medium">Expiry</th>
                            <th className="px-3 py-2 font-medium">Status</th>
                            <th className="px-3 py-2 font-medium">Shelf life left</th>
                            <th className="px-3 py-2 font-medium">Received</th>
                            <th className="px-5 py-2 text-right font-medium">Value</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((r, i) => (
                            <tr key={`${r.lotBatchNo}|${r.site}|${r.locationNo}|${i}`} className="border-b border-line/60 last:border-0">
                                <td className="px-5 py-2.5 font-mono text-xs font-medium text-ink">{r.lotBatchNo || '—'}</td>
                                <td className="px-3 py-2.5 text-ink-soft">{r.site}</td>
                                <td className="px-3 py-2.5 text-right">
                                    <AnimatedNumber value={r.availableQty} format={(n) => fmtNumber(Math.round(n))} className="font-medium text-ink" />
                                </td>
                                <td className="px-3 py-2.5 text-ink-soft">{fmtDate(r.expirationDate)}</td>
                                <td className="px-3 py-2.5">
                                    <span className={`whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${urgencyBadge[r.expiryBucket]}`}>
                                        {daysLeftLabel(r.daysToExpiry)}
                                    </span>
                                </td>
                                <td className="px-3 py-2.5"><ShelfLifeBar pct={r.shelfLifePct} color={c.expiry[r.expiryBucket]} /></td>
                                <td className="px-3 py-2.5 text-xs text-ink-soft">{fmtDate(r.receiptDate)}</td>
                                <td className="px-5 py-2.5 text-right">
                                    <AnimatedNumber value={r.totalInventoryValue} format={fmtCurrency} className="text-ink" />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="text-right">
            <div className="text-[10px] uppercase tracking-wide text-ink-soft">{label}</div>
            <div className="tabular text-base font-semibold text-ink">{children}</div>
        </div>
    )
}
