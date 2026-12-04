import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { fmtCompact, fmtCurrency } from '@/lib/format'
import { useChartColors } from '@/hooks/useTheme'
import { ChartCard, ChartTooltip } from './ChartCard'
import { AnimatedNumber } from './AnimatedNumber'

const fmtTime = (t: number) =>
    new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(t)

export function LiveTrendChart({ history }: { history: { t: number; value: number }[] }) {
    const c = useChartColors()
    const values = history.map((h) => h.value)
    const min = Math.min(...values), max = Math.max(...values)
    const pad = Math.max((max - min) * 0.4, max * 0.0015)
    const last = values[values.length - 1] ?? 0

    return (
        <ChartCard
            title="Total Inventory Value — Live"
            subtitle="Streaming valuation across all sites"
            right={<AnimatedNumber value={last} format={fmtCurrency} className="text-sm font-semibold text-ink" />}
        >
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={history} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                        <defs>
                            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={c.accent} stopOpacity={0.28} />
                                <stop offset="100%" stopColor={c.accent} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid stroke={c.grid} vertical={false} />
                        <XAxis dataKey="t" type="number" domain={['dataMin', 'dataMax']} tickFormatter={fmtTime}
                            tick={{ fontSize: 11, fill: c.axis }} axisLine={{ stroke: c.grid }} tickLine={false} minTickGap={40} />
                        <YAxis domain={[min - pad, max + pad]} tickFormatter={(v: number) => fmtCompact(v, 2)}
                            tick={{ fontSize: 11, fill: c.axis }} axisLine={false} tickLine={false} width={56} />
                        <Tooltip labelFormatter={(t) => fmtTime(Number(t))}
                            cursor={{ stroke: c.axis, strokeDasharray: '3 3' }}
                            content={<ChartTooltip format={fmtCurrency} />} />
                        <Area type="monotone" dataKey="value" name="Value" stroke={c.accent} strokeWidth={2}
                            fill="url(#trendFill)" isAnimationActive={false}
                            dot={false} activeDot={{ r: 4, stroke: c.surface, strokeWidth: 2 }} />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </ChartCard>
    )
}
