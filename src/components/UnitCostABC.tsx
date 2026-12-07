import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import type { CostCategory } from '@/lib/metrics'
import { fmtCurrency, fmtNumber } from '@/lib/format'
import { useChartColors } from '@/hooks/useTheme'
import { ChartCard } from './ChartCard'

/** Products of one unit-cost category as ranked rows with a horizontal unit-cost bar. */
export function CategoryRows({ cat, selectedPart, onOpenPart, onClose }: {
    cat: CostCategory
    selectedPart?: string
    onOpenPart: (partNo: string) => void
    onClose: () => void
}) {
    const c = useChartColors()
    const [q, setQ] = useState('')
    const color = c.abc[cat.key]
    const max = cat.maxCost || 1
    const rows = useMemo(() => {
        const s = q.trim().toLowerCase()
        const ranked = cat.parts.map((p, i) => ({ ...p, rank: i + 1 }))
        return s ? ranked.filter((p) => p.partNo.toLowerCase().includes(s) || p.description.toLowerCase().includes(s)) : ranked
    }, [cat, q])

    return (
        <ChartCard
            title={`${cat.label} — ${cat.share}`}
            subtitle={`${fmtNumber(cat.parts.length)} part${cat.parts.length === 1 ? '' : 's'} · ${fmtCurrency(cat.minCost)} – ${fmtCurrency(cat.maxCost)} per unit · ${fmtCurrency(cat.value)} available value · click a row to open the part`}
            right={
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-soft" />
                        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Find in category ${cat.key}…`}
                            className="w-48 rounded-lg border border-line bg-surface py-1.5 pl-8 pr-2 text-xs text-ink placeholder:text-ink-soft focus:border-accent focus:outline-none" />
                    </div>
                    <button onClick={onClose} aria-label="Close category" className="rounded-lg p-1 text-ink-soft hover:bg-surface-muted hover:text-ink">
                        <X size={16} />
                    </button>
                </div>
            }>
            <div className="-mx-5">
                <div className="grid grid-cols-[48px_minmax(0,2.2fr)_minmax(0,3fr)_110px_100px_130px] gap-3 border-b border-line px-5 py-2 text-[11px] uppercase tracking-wide text-ink-soft">
                    <span>#</span><span>Product</span><span>Unit cost</span>
                    <span className="text-right">Per unit</span><span className="text-right">Available</span><span className="text-right">Value</span>
                </div>
                <div className="max-h-[520px] overflow-y-auto">
                    {rows.map((p) => (
                        <button key={p.partNo} onClick={() => onOpenPart(p.partNo)}
                            className={`grid w-full grid-cols-[48px_minmax(0,2.2fr)_minmax(0,3fr)_110px_100px_130px] items-center gap-3 border-b border-line/60 px-5 py-2 text-left text-sm transition hover:bg-surface-muted/60 ${selectedPart === p.partNo ? 'bg-accent/10' : ''}`}>
                            <span className="tabular text-xs text-ink-soft">{p.rank}</span>
                            <span className="min-w-0">
                                <span className="block truncate font-medium text-ink" title={p.description}>{p.description || '—'}</span>
                                <span className="block font-mono text-[11px] text-ink-soft">{p.partNo}</span>
                            </span>
                            <span className="h-2.5 overflow-hidden rounded-full bg-surface-muted">
                                <span className="block h-full rounded-full" style={{ width: `${Math.max(1.5, (p.unitCost / max) * 100)}%`, background: color }} />
                            </span>
                            <span className="tabular text-right font-medium text-ink">{fmtCurrency(p.unitCost)}</span>
                            <span className="tabular text-right text-ink-soft">{fmtNumber(Math.round(p.available))}</span>
                            <span className="tabular text-right text-ink">{fmtCurrency(p.value)}</span>
                        </button>
                    ))}
                    {!rows.length && <div className="px-5 py-6 text-center text-xs text-ink-soft">No products match.</div>}
                </div>
            </div>
        </ChartCard>
    )
}
