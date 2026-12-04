import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts'
import type { InventoryItem } from '@/types/inventory'
import { expiryTimeline } from '@/lib/metrics'
import { fmtCompact, fmtCurrency } from '@/lib/format'
import { useChartColors } from '@/hooks/useTheme'
import { ChartCard } from './ChartCard'

export function ExpiryTimeline({ items, selected, onSelect }:
    { items: InventoryItem[]; selected?: string; onSelect: (month: string) => void }) {
    const c = useChartColors()
    const data = expiryTimeline(items)
    const colorFor = (days: number) =>
        days <= 30 ? c.expiry['0-30'] : days <= 90 ? c.expiry['31-90'] : days <= 180 ? c.expiry['91-180'] : c.expiry['181-365']
    return (
        <ChartCard title="Expiry Timeline — next 12 months" subtitle="Stock value reaching expiry each month · click a month to see its batches"
            right={selected ? <button onClick={() => onSelect(selected)} className="text-xs font-medium text-accent hover:underline">Clear</button> : undefined}>
            <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                        <CartesianGrid stroke={c.grid} vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: c.axis }} axisLine={{ stroke: c.grid }} tickLine={false} interval={0} />
                        <YAxis tick={{ fontSize: 11, fill: c.axis }} axisLine={false} tickLine={false} width={48}
                            tickFormatter={(v: number) => fmtCompact(v)} />
                        <Tooltip cursor={{ fill: c.grid, opacity: 0.5 }} content={({ active, payload }) => {
                            if (!active || !payload?.length) return null
                            const d = payload[0].payload as (typeof data)[number]
                            return (
                                <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg">
                                    <div className="font-semibold text-ink">{d.label}</div>
                                    <div className="tabular text-ink-soft">{d.count} line{d.count === 1 ? '' : 's'} · {fmtCurrency(d.value)}</div>
                                </div>
                            )
                        }} />
                        <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={36} minPointSize={2}
                            onClick={(d: { key?: string; count?: number }) => d.key && d.count && onSelect(d.key)}>
                            {data.map((d) => (
                                <Cell key={d.key} cursor={d.count ? 'pointer' : 'default'}
                                    fill={d.count ? colorFor(d.firstDays) : c.grid}
                                    opacity={selected && selected !== d.key ? 0.3 : 1} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </ChartCard>
    )
}
