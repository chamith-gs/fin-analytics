import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts'
import type { InventoryItem } from '@/types/inventory'
import { stockBySite } from '@/lib/metrics'
import { fmtNumber } from '@/lib/format'
import { useChartColors } from '@/hooks/useTheme'
import { ChartCard, ChartTooltip } from './ChartCard'

export function StockSplitChart({ items }: { items: InventoryItem[] }) {
    const c = useChartColors()
    const data = stockBySite(items)
    return (
        <ChartCard title="Available vs Reserved Units" subtitle="On-hand stock split by site">
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }} barCategoryGap="28%">
                        <CartesianGrid stroke={c.grid} horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 11, fill: c.axis }} axisLine={false} tickLine={false}
                            tickFormatter={(v: number) => fmtNumber(v)} />
                        <YAxis type="category" dataKey="site" tick={{ fontSize: 12, fill: c.axis }} axisLine={false} tickLine={false} width={56} />
                        <Tooltip cursor={{ fill: c.grid, opacity: 0.5 }} content={<ChartTooltip format={fmtNumber} />} />
                        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: c.axis }} />
                        <Bar dataKey="available" name="Available" stackId="s" fill={c.accent} stroke={c.surface} strokeWidth={2}
                            animationDuration={1200} />
                        <Bar dataKey="reserved" name="Reserved" stackId="s" fill={c.second} stroke={c.surface} strokeWidth={2}
                            radius={[0, 4, 4, 0]} animationDuration={1200} />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </ChartCard>
    )
}
