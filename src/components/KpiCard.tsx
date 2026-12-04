import type { ReactNode } from 'react'
import { AnimatedNumber } from './AnimatedNumber'

interface Props {
    label: string
    value: number
    format: (n: number) => string
    sub?: ReactNode
    icon?: ReactNode
    tone?: 'default' | 'danger' | 'warn'
    onClick?: () => void
    active?: boolean
}

export function KpiCard({ label, value, format, sub, icon, tone = 'default', onClick, active }: Props) {
    const iconCls =
        tone === 'danger' ? 'bg-down/10 text-down'
            : tone === 'warn' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                : 'bg-accent/10 text-accent'
    const Tag = onClick ? 'button' : 'div'
    return (
        <Tag onClick={onClick}
            className={`card w-full p-5 text-left ${onClick ? 'cursor-pointer transition hover:border-accent/60' : ''} ${active ? 'ring-2 ring-accent' : ''}`}>
            <div className="flex items-start justify-between">
                <span className="text-xs font-medium uppercase tracking-wide text-ink-soft">{label}</span>
                {icon && <span className={`rounded-lg p-1.5 ${iconCls}`}>{icon}</span>}
            </div>
            <div className="mt-2">
                <AnimatedNumber value={value} format={format} className="text-2xl font-semibold text-ink" />
            </div>
            {sub && <div className="mt-1 text-xs text-ink-soft">{sub}</div>}
        </Tag>
    )
}
