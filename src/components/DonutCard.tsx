import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import type { Slice } from '@/lib/metrics'
import { fmtCompact, fmtCurrency } from '@/lib/format'
import { useChartColors } from '@/hooks/useTheme'
import { ChartCard } from './ChartCard'
import { AnimatedNumber } from './AnimatedNumber'

interface Props {
    title: string
    subtitle?: string
    slices: Slice[]
    colorOf: (key: string, index: number) => string
    selected?: string
    onSelect: (key: string) => void
    centerLabel?: string
    hideEmpty?: boolean
    countLabel?: string
    valueFormat?: (n: number) => string
    centerFormat?: (n: number) => string
}

/** Clickable donut + legend. Click a slice or legend row to filter the whole dashboard. */
export function DonutCard({ title, subtitle, slices, colorOf, selected, onSelect, centerLabel = 'Total value', hideEmpty = true, countLabel = 'line',
    valueFormat = fmtCurrency, centerFormat = (n: number) => fmtCompact(n, 2) }: Props) {
    const c = useChartColors()
    const shown = hideEmpty ? slices.filter((s) => s.count > 0) : slices
    const total = shown.reduce((s, x) => s + x.value, 0)
    const selSlice = shown.find((s) => s.key === selected)
    const colors = new Map(slices.map((s, i) => [s.key, colorOf(s.key, i)]))

    return (
        <ChartCard title={title} subtitle={subtitle}
            right={selected ? <button onClick={() => onSelect(selected)} className="text-xs font-medium text-accent hover:underline">Clear</button> : undefined}>
            <div className="flex flex-col items-center gap-4 sm:flex-row">
                <div className="relative h-36 w-36 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie data={shown} dataKey="value" nameKey="label" innerRadius="62%" outerRadius="96%"
                                paddingAngle={shown.length > 1 ? 1.5 : 0} stroke={c.surface} strokeWidth={2}
                                animationDuration={900} onClick={(d: { key?: string }) => d.key && onSelect(d.key)}>
                                {shown.map((s) => (
                                    <Cell key={s.key} fill={colors.get(s.key)} cursor="pointer"
                                        opacity={selected && selected !== s.key ? 0.25 : 1} />
                                ))}
                            </Pie>
                            <Tooltip content={({ active, payload }) => {
                                if (!active || !payload?.length) return null
                                const s = payload[0].payload as Slice
                                return (
                                    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg">
                                        <div className="font-semibold text-ink">{s.label}</div>
                                        <div className="tabular text-ink-soft">{valueFormat(s.value)}{valueFormat !== fmtCurrency ? '' : ` · ${s.count} ${countLabel}${s.count === 1 ? '' : 's'}`}</div>
                                        <div className="mt-1 text-[10px] text-ink-soft">Click to filter</div>
                                    </div>
                                )
                            }} />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="max-w-[90px] truncate text-[10px] uppercase tracking-wide text-ink-soft">{selSlice ? selSlice.label : centerLabel}</span>
                        <AnimatedNumber value={selSlice ? selSlice.value : total} format={centerFormat}
                            className="text-lg font-semibold text-ink" />
                    </div>
                </div>
                <ul className="w-full min-w-0 flex-1 space-y-0.5">
                    {shown.map((s) => {
                        const pct = total ? (s.value / total) * 100 : 0
                        const dim = selected && selected !== s.key
                        return (
                            <li key={s.key}>
                                <button onClick={() => onSelect(s.key)}
                                    className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-xs transition hover:bg-surface-muted ${selected === s.key ? 'bg-surface-muted' : ''} ${dim ? 'opacity-50' : ''}`}>
                                    <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: colors.get(s.key) }} />
                                    <span className="truncate text-ink">{s.label}</span>
                                    <span className="ml-auto shrink-0 text-ink-soft">{s.count}</span>
                                    <span className="tabular w-12 shrink-0 text-right font-medium text-ink">{pct.toFixed(1)}%</span>
                                </button>
                            </li>
                        )
                    })}
                    {!shown.length && <li className="px-2 py-4 text-xs text-ink-soft">No stock matches the current filters.</li>}
                </ul>
            </div>
        </ChartCard>
    )
}
