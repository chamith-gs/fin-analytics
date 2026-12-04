import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LabelList } from 'recharts'
import type { InventoryItem } from '@/types/inventory'
import { valueBySite } from '@/lib/metrics'
import { fmtCompact, fmtCurrency } from '@/lib/format'
import { useChartColors } from '@/hooks/useTheme'
import { ChartCard, ChartTooltip } from './ChartCard'

export function ValueBySiteChart({ items }: { items: InventoryItem[] }) {
    const c = useChartColors()
    const data = valueBySite(items)
    return (
        <ChartCard title="Inventory Value by Site" subtitle="Total value (LKR) across all locations">
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} margin={{ top: 20, right: 8, bottom: 0, left: 0 }}>
                        <CartesianGrid stroke={c.grid} vertical={false} />
                        <XAxis dataKey="site" tick={{ fontSize: 12, fill: c.axis }} axisLine={{ stroke: c.grid }} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: c.axis }} axisLine={false} tickLine={false} width={48}
                            tickFormatter={(v: number) => fmtCompact(v)} />
                        <Tooltip cursor={{ fill: c.grid, opacity: 0.5 }}
                            content={<ChartTooltip format={(n) => fmtCurrency(n)} />} />
                        <Bar dataKey="value" name="Value" fill={c.accent} radius={[4, 4, 0, 0]} maxBarSize={56}
                            animationDuration={1200} animationEasing="ease-out">
                            <LabelList dataKey="value" position="top" formatter={(v: number) => fmtCompact(v)}
                                style={{ fontSize: 11, fill: c.axis }} />
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </ChartCard>
    )
}
