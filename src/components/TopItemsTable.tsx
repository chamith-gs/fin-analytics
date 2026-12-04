import type { InventoryItem } from '@/types/inventory'
import { fmtCurrency, fmtDate, fmtNumber } from '@/lib/format'
import { AnimatedNumber } from './AnimatedNumber'
import { ChartCard } from './ChartCard'

const badge: Record<string, string> = {
    expired: 'bg-down/10 text-down',
    '0-30': 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
    '31-90': 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
    '91-180': 'bg-up/10 text-up',
    '>180': 'bg-up/10 text-up',
    none: 'bg-surface-muted text-ink-soft',
}

export function TopItemsTable({ items, limit = 8 }: { items: InventoryItem[]; limit?: number }) {
    const rows = [...items].sort((a, b) => b.totalInventoryValue - a.totalInventoryValue).slice(0, limit)
    const max = rows[0]?.totalInventoryValue || 1
    return (
        <ChartCard title="Top Items by Value" subtitle={`Highest-value ${rows.length} stock lines`}>
            <div className="-mx-5 overflow-x-auto">
                <table className="w-full min-w-[720px] text-sm">
                    <thead>
                        <tr className="border-b border-line text-left text-[11px] uppercase tracking-wide text-ink-soft">
                            <th className="px-5 py-2 font-medium">Part</th>
                            <th className="px-3 py-2 font-medium">Site</th>
                            <th className="px-3 py-2 text-right font-medium">On hand</th>
                            <th className="px-3 py-2 text-right font-medium">Available</th>
                            <th className="px-3 py-2 font-medium">Expiry</th>
                            <th className="px-5 py-2 text-right font-medium">Value</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((r) => (
                            <tr key={`${r.site}-${r.partNo}-${r.lotBatchNo}-${r.locationNo}`}
                                className="border-b border-line/60 last:border-0 hover:bg-surface-muted/60">
                                <td className="px-5 py-2.5">
                                    <div className="font-medium text-ink">{r.partDescription || r.partNo}</div>
                                    <div className="text-xs text-ink-soft">{r.partNo}{r.lotBatchNo ? ` · Lot ${r.lotBatchNo}` : ''}</div>
                                </td>
                                <td className="px-3 py-2.5 text-ink-soft">{r.site}</td>
                                <td className="px-3 py-2.5 text-right">
                                    <AnimatedNumber value={r.onHandQty} format={(n) => fmtNumber(Math.round(n))} className="text-ink" />
                                    <span className="ml-1 text-xs text-ink-soft">{r.uom}</span>
                                </td>
                                <td className="px-3 py-2.5 text-right">
                                    <AnimatedNumber value={r.availableQty} format={(n) => fmtNumber(Math.round(n))} className="text-ink" />
                                </td>
                                <td className="px-3 py-2.5">
                                    <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${badge[r.expiryBucket]}`}>
                                        {r.expirationDate ? fmtDate(r.expirationDate) : 'No expiry'}
                                    </span>
                                </td>
                                <td className="px-5 py-2.5 text-right">
                                    <AnimatedNumber value={r.totalInventoryValue} format={fmtCurrency} className="font-medium text-ink" />
                                    <div className="ml-auto mt-1 h-1 w-24 overflow-hidden rounded-full bg-surface-muted">
                                        <div className="h-full rounded-full bg-accent transition-all duration-1000"
                                            style={{ width: `${(r.totalInventoryValue / max) * 100}%` }} />
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </ChartCard>
    )
}
