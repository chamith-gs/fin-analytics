import type { ReactNode } from 'react'
import { AnimatedNumber } from './AnimatedNumber'
import { DeltaChip } from './DeltaChip'

interface Props {
    label: string
    value: number
    open?: number
    format: (n: number) => string
    sub?: ReactNode
    icon?: ReactNode
    tone?: 'default' | 'danger' | 'warn'
}

export function KpiCard({ label, value, open, format, sub, icon, tone = 'default' }: Props) {
    const iconCls =
        tone === 'danger' ? 'bg-down/10 text-down'
            : tone === 'warn' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                : 'bg-accent/10 text-accent'
    return (
        <div className="card p-5">
            <div className="flex items-start justify-between">
                <span className="text-xs font-medium uppercase tracking-wide text-ink-soft">{label}</span>
                {icon && <span className={`rounded-lg p-1.5 ${iconCls}`}>{icon}</span>}
            </div>
            <div className="mt-2 flex items-baseline gap-2">
                <AnimatedNumber value={value} format={format} className="text-2xl font-semibold text-ink" />
                {open !== undefined && <DeltaChip current={value} open={open} />}
            </div>
            {sub && <div className="mt-1 text-xs text-ink-soft">{sub}</div>}
        </div>
    )
}
