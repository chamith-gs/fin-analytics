import { ScatterChart, Scatter, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, ReferenceArea } from 'recharts'
import type { InventoryItem } from '@/types/inventory'
import { batches, LIFE_BUCKETS, type Batch } from '@/lib/metrics'
import { fmtCompact, fmtCurrency, fmtDate, fmtNumber } from '@/lib/format'
import { useChartColors } from '@/hooks/useTheme'
import { ChartCard } from './ChartCard'
import { daysLeftLabel } from './ShelfLifeBar'

function lifeKey(b: Batch) {
    if (b.expiryBucket === 'expired') return 'expired'
    if (b.shelfLifePct === null) return 'unknown'
    return b.shelfLifePct < 0.25 ? '<25' : b.shelfLifePct < 0.5 ? '25-50' : b.shelfLifePct < 0.75 ? '50-75' : '>75'
}

/**
 * Remaining shelf life, batch by batch.
 * x = days to expiry, y = available value (log), colour = % of shelf life left.
 * Top-left = high value with little time left → act first.
 */
export function ShelfLifeScatter({ items, selected, onSelectLife, onOpenPart }: {
    items: InventoryItem[]
    selected?: string
    onSelectLife: (k: string) => void
    onOpenPart: (partNo: string) => void
}) {
    const c = useChartColors()
    const data = batches(items)
        .filter((b) => b.daysToExpiry !== null && b.value > 0)
        .map((b) => ({ ...b, x: b.daysToExpiry as number, y: b.value, life: lifeKey(b) }))
    const xs = data.map((d) => d.x)
    const xMin = Math.min(0, ...xs), xMax = Math.max(400, ...xs)
    const counts = new Map<string, number>()
    data.forEach((d) => counts.set(d.life, (counts.get(d.life) ?? 0) + 1))

    return (
        <ChartCard title="Remaining Shelf Life — by Batch"
            subtitle="Each dot is a batch · further left = sooner expiry, higher = more value · click a dot to open the part"
            right={selected ? <button onClick={() => onSelectLife(selected)} className="text-xs font-medium text-accent hover:underline">Clear</button> : undefined}>
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                        <CartesianGrid stroke={c.grid} />
                        <ReferenceArea x1={xMin} x2={90} fill={c.expiry['0-30']} fillOpacity={0.07} ifOverflow="extendDomain"
                            label={{ value: 'Act now (≤ 90 d)', position: 'insideTopLeft', fill: c.axis, fontSize: 10 }} />
                        <XAxis type="number" dataKey="x" name="Days to expiry" domain={[xMin, xMax]}
                            tick={{ fontSize: 11, fill: c.axis }} axisLine={{ stroke: c.grid }} tickLine={false}
                            tickFormatter={(v: number) => (Math.abs(v) >= 365 ? `${(v / 365).toFixed(1)} y` : `${v} d`)} />
                        <YAxis type="number" dataKey="y" name="Value" scale="log" domain={['auto', 'auto']} allowDataOverflow
                            tick={{ fontSize: 11, fill: c.axis }} axisLine={false} tickLine={false} width={52}
                            tickFormatter={(v: number) => fmtCompact(v)} />
                        <Tooltip cursor={{ strokeDasharray: '3 3', stroke: c.axis }} content={({ active, payload }) => {
                            if (!active || !payload?.length) return null
                            const d = payload[0].payload as (typeof data)[number]
                            return (
                                <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg">
                                    <div className="font-semibold text-ink">{d.partDescription}</div>
                                    <div className="text-ink-soft">{d.partNo} · Lot {d.lotBatchNo || '—'} · {d.sites.join(', ')}</div>
                                    <div className="tabular mt-1 text-ink">
                                        {fmtNumber(d.availableQty)} available · {fmtCurrency(d.value)}
                                    </div>
                                    <div className="tabular text-ink-soft">
                                        Expires {fmtDate(d.expirationDate)} ({daysLeftLabel(d.daysToExpiry)})
                                        {d.shelfLifePct !== null ? ` · ${Math.round(d.shelfLifePct * 100)}% life left` : ''}
                                    </div>
                                </div>
                            )
                        }} />
                        <Scatter data={data} isAnimationActive={false}
                            onClick={(d: { partNo?: string }) => d.partNo && onOpenPart(d.partNo)}>
                            {data.map((d) => (
                                <Cell key={d.key} fill={c.life[d.life]} stroke={c.surface} strokeWidth={1.5} cursor="pointer"
                                    opacity={selected && selected !== d.life ? 0.15 : 0.9} />
                            ))}
                        </Scatter>
                    </ScatterChart>
                </ResponsiveContainer>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
                {LIFE_BUCKETS.filter((b) => counts.get(b.key)).map((b) => (
                    <button key={b.key} onClick={() => onSelectLife(b.key)}
                        className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition hover:bg-surface-muted ${selected === b.key ? 'bg-surface-muted text-ink' : 'text-ink-soft'} ${selected && selected !== b.key ? 'opacity-50' : ''}`}>
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.life[b.key] }} />
                        {b.label} <span className="tabular text-ink-soft">({counts.get(b.key)})</span>
                    </button>
                ))}
            </div>
        </ChartCard>
    )
}
