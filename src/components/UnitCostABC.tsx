import { useEffect, useRef, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts'
import type { CostCategory, PartCost } from '@/lib/metrics'
import { fmtCompact, fmtCurrency, fmtNumber } from '@/lib/format'
import { useChartColors } from '@/hooks/useTheme'
import { ChartCard } from './ChartCard'

const SLOT = 26        // px per bar once the chart needs to scroll
const HEIGHT = 300

function useWidth() {
    const ref = useRef<HTMLDivElement>(null)
    const [w, setW] = useState(1000)
    useEffect(() => {
        if (!ref.current) return
        const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
        ro.observe(ref.current)
        return () => ro.disconnect()
    }, [])
    return { ref, w }
}

const short = (s: string) => (s.length > 22 ? `${s.slice(0, 21)}…` : s)

function CategoryChart({ cat, color, selected, onSelect }:
    { cat: CostCategory; color: string; selected?: string; onSelect: (partNo: string) => void }) {
    const c = useChartColors()
    const { ref, w } = useWidth()
    const n = cat.parts.length
    const width = Math.max(w, n * SLOT)
    const big = n > 300

    return (
        <ChartCard
            title={`${cat.label} — ${cat.share}`}
            subtitle={n
                ? `${fmtNumber(n)} part${n === 1 ? "" : "s"} · ${fmtCurrency(cat.minCost)} – ${fmtCurrency(cat.maxCost)} per unit · ${fmtCurrency(cat.value)} available value${width > w ? ' · scroll sideways for all parts' : ''}`
                : 'No parts in this category for the current filters'}
            right={<span className="rounded-md px-2 py-0.5 text-xs font-bold text-white" style={{ background: color }}>{cat.key}</span>}>
            <div ref={ref} className="-mx-1 overflow-x-auto pb-1">
                {n > 0 && (
                    <BarChart width={width} height={HEIGHT} data={cat.parts} margin={{ top: 8, right: 8, bottom: 0, left: 4 }}>
                        <CartesianGrid stroke={c.grid} vertical={false} />
                        <XAxis dataKey="description" interval={0} height={90} tickLine={false} axisLine={{ stroke: c.grid }}
                            tick={({ x, y, payload }: { x: number; y: number; payload: { value: string } }) => (
                                <text x={x} y={y + 6} transform={`rotate(-50 ${x} ${y + 6})`} textAnchor="end" fontSize={10} fill={c.axis}>
                                    {short(payload.value)}
                                </text>
                            )} />
                        <YAxis tick={{ fontSize: 11, fill: c.axis }} axisLine={false} tickLine={false} width={52}
                            tickFormatter={(v: number) => fmtCompact(v)} />
                        <Tooltip cursor={{ fill: c.grid, opacity: 0.5 }} content={({ active, payload }) => {
                            if (!active || !payload?.length) return null
                            const p = payload[0].payload as PartCost
                            return (
                                <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg">
                                    <div className="font-semibold text-ink">{p.description}</div>
                                    <div className="text-ink-soft">{p.partNo}</div>
                                    <div className="tabular mt-1 text-ink">{fmtCurrency(p.unitCost)} per unit</div>
                                    <div className="tabular text-ink-soft">{fmtNumber(p.available)} available · {fmtCurrency(p.value)}</div>
                                    <div className="mt-1 text-[10px] text-ink-soft">Click to open this part</div>
                                </div>
                            )
                        }} />
                        <Bar dataKey="unitCost" radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={!big} cursor="pointer"
                            onClick={(d: { partNo?: string }) => d.partNo && onSelect(d.partNo)}>
                            {cat.parts.map((p) => (
                                <Cell key={p.partNo} fill={color} opacity={selected && selected !== p.partNo ? 0.25 : 1} />
                            ))}
                        </Bar>
                    </BarChart>
                )}
            </div>
        </ChartCard>
    )
}

/** Unit-cost ABC analysis: three vertical bar charts, highest unit cost first. */
export function UnitCostABC({ categories, selected, onSelect }:
    { categories: CostCategory[]; selected?: string; onSelect: (partNo: string) => void }) {
    const c = useChartColors()
    const color = { A: c.categorical[0], B: c.categorical[1], C: c.categorical[2] }
    return (
        <div className="space-y-4">
            {categories.map((cat) => (
                <CategoryChart key={cat.key} cat={cat} color={color[cat.key]} selected={selected} onSelect={onSelect} />
            ))}
        </div>
    )
}
