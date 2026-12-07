import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, LabelList } from 'recharts'
import type { InventoryItem } from '@/types/inventory'
import { availableBySite } from '@/lib/metrics'
import { fmtCompact, fmtNumber } from '@/lib/format'
import { useChartColors } from '@/hooks/useTheme'
import { ChartCard } from './ChartCard'

/** Available units by site (clickable). */
export function StockSplitChart({ items, selected, onSelect, colorOf }:
    { items: InventoryItem[]; selected?: string; onSelect: (site: string) => void; colorOf: (site: string) => string }) {
    const c = useChartColors()
    const data = availableBySite(items)
    return (
        <ChartCard title="Available Units by Site" subtitle="Available quantity · click a bar to filter"
            right={selected ? <button onClick={() => onSelect(selected)} className="text-xs font-medium text-accent hover:underline">Clear</button> : undefined}>
            <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} layout="vertical" margin={{ top: 0, right: 48, bottom: 0, left: 0 }} barCategoryGap="30%">
                        <CartesianGrid stroke={c.grid} horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 11, fill: c.axis }} axisLine={false} tickLine={false}
                            tickFormatter={(v: number) => fmtCompact(v)} />
                        <YAxis type="category" dataKey="site" tick={{ fontSize: 12, fill: c.axis }} axisLine={false} tickLine={false} width={56} />
                        <Tooltip cursor={{ fill: c.grid, opacity: 0.5 }} content={({ active, payload }) => {
                            if (!active || !payload?.length) return null
                            const d = payload[0].payload as (typeof data)[number]
                            return (
                                <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg">
                                    <div className="font-semibold text-ink">{d.site}</div>
                                    <div className="tabular text-ink-soft">{fmtNumber(d.available)} available · {d.batches} batches</div>
                                </div>
                            )
                        }} />
                        <Bar dataKey="available" radius={[0, 4, 4, 0]} cursor="pointer"
                            onClick={(d: { site?: string }) => d.site && onSelect(d.site)}>
                            {data.map((d) => (
                                <Cell key={d.site} fill={colorOf(d.site)} opacity={selected && selected !== d.site ? 0.25 : 1} />
                            ))}
                            <LabelList dataKey="available" position="right" formatter={(v: number) => fmtNumber(v)}
                                style={{ fontSize: 11, fill: c.axis }} />
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </ChartCard>
    )
}
