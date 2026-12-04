import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, Cell } from 'recharts'
import type { InventoryItem } from '@/types/inventory'
import { stockBySite } from '@/lib/metrics'
import { fmtNumber } from '@/lib/format'
import { useChartColors } from '@/hooks/useTheme'
import { ChartCard, ChartTooltip } from './ChartCard'

export function StockSplitChart({ items, selected, onSelect }:
    { items: InventoryItem[]; selected?: string; onSelect: (site: string) => void }) {
    const c = useChartColors()
    const data = stockBySite(items)
    const op = (site: string) => (selected && selected !== site ? 0.25 : 1)
    return (
        <ChartCard title="Available vs Reserved Units" subtitle="On-hand units by site · click a bar to filter">
            <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }} barCategoryGap="28%"
                        onClick={(e: { activeLabel?: string } | null) => e?.activeLabel && onSelect(e.activeLabel)}>
                        <CartesianGrid stroke={c.grid} horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 11, fill: c.axis }} axisLine={false} tickLine={false}
                            tickFormatter={(v: number) => fmtNumber(v)} />
                        <YAxis type="category" dataKey="site" tick={{ fontSize: 12, fill: c.axis }} axisLine={false} tickLine={false} width={60} />
                        <Tooltip cursor={{ fill: c.grid, opacity: 0.5 }} content={<ChartTooltip format={fmtNumber} />} />
                        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: c.axis }} />
                        <Bar dataKey="available" name="Available" stackId="s" fill={c.accent} stroke={c.surface} strokeWidth={2} cursor="pointer">
                            {data.map((d) => <Cell key={d.site} opacity={op(d.site)} />)}
                        </Bar>
                        <Bar dataKey="reserved" name="Reserved" stackId="s" fill={c.second} stroke={c.surface} strokeWidth={2}
                            radius={[0, 4, 4, 0]} cursor="pointer">
                            {data.map((d) => <Cell key={d.site} opacity={op(d.site)} />)}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </ChartCard>
    )
}
