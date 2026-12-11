import type { ReactNode } from 'react'

export function ChartCard({ title, subtitle, right, children, className = '' }:
    { title: string; subtitle?: string; right?: ReactNode; children: ReactNode; className?: string }) {
    return (
        <div className={`card px-5 py-4 ${className}`}>
            <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h3>
                    {subtitle && <p className="mt-0.5 text-xs text-ink-soft">{subtitle}</p>}
                </div>
                {right}
            </div>
            {children}
        </div>
    )
}

export function ChartTooltip({ active, payload, label, format }: {
    active?: boolean
    payload?: { name?: string; value?: number; color?: string; payload?: Record<string, unknown> }[]
    label?: string | number
    format: (n: number) => string
}) {
    if (!active || !payload?.length) return null
    return (
        <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg">
            {label !== undefined && <div className="mb-1 font-semibold text-ink">{label}</div>}
            {payload.map((p, i) => (
                <div key={i} className="flex items-center gap-2 text-ink-soft">
                    <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
                    <span>{p.name}</span>
                    <span className="tabular ml-auto pl-3 font-medium text-ink">{format(Number(p.value ?? 0))}</span>
                </div>
            ))}
        </div>
    )
}
