import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, LabelList } from 'recharts'
import type { InventoryItem } from '@/types/inventory'
import { expiryProfile } from '@/lib/metrics'
import { fmtCompact, fmtCurrency } from '@/lib/format'
import { useChartColors } from '@/hooks/useTheme'
import { ChartCard } from './ChartCard'

export function ExpiryChart({ items }: { items: InventoryItem[] }) {
    const c = useChartColors()
    const data = expiryProfile(items)
    const colorFor: Record<string, string> = {
        expired: c.status.critical, '0-30': c.status.serious, '31-90': c.status.warning,
        '91-180': c.status.good, '>180': c.status.good, none: c.status.neutral,
    }
    return (
        <ChartCard title="Expiry Radar" subtitle="Inventory value by time to expiry">
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} margin={{ top: 20, right: 8, bottom: 0, left: 0 }}>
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
                        <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={48} animationDuration={1200}>
                            {data.map((d) => <Cell key={d.bucket} fill={colorFor[d.bucket]} />)}
                            <LabelList dataKey="count" position="top" formatter={(v: number) => (v ? `${v} line${v === 1 ? "" : "s"}` : "")}
                                style={{ fontSize: 11, fill: c.axis }} />
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </ChartCard>
    )
}
