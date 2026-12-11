import type { ReactNode } from 'react'
import { AnimatedNumber } from './AnimatedNumber'

interface Props {
    label: string
    value: number
    format: (n: number) => string
    sub?: ReactNode
    icon?: ReactNode
    tone?: 'default' | 'danger' | 'warn' | 'info'
    onClick?: () => void
    active?: boolean
    /** 0–1 share shown as a thin bar at the bottom (e.g. share of total value) */
    share?: number
    shareLabel?: string
}

const TONES = {
    default: { chip: 'bg-accent/10 text-accent', bar: 'bg-accent' },
    info: { chip: 'bg-sky-500/10 text-sky-600 dark:text-sky-400', bar: 'bg-sky-500' },
    warn: { chip: 'bg-amber-500/10 text-amber-600 dark:text-amber-400', bar: 'bg-amber-500' },
    danger: { chip: 'bg-down/10 text-down', bar: 'bg-down' },
}

export function KpiCard({ label, value, format, sub, icon, tone = 'default', onClick, active, share, shareLabel }: Props) {
    const t = TONES[tone]
    const Tag = onClick ? 'button' : 'div'
    return (
        <Tag onClick={onClick}
            className={`card group flex w-full flex-col px-5 py-4 text-left ${onClick ? 'cursor-pointer' : ''} ${active ? 'ring-2 ring-accent' : ''}`}>
            <div className="flex items-center gap-3">
                {icon && <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${t.chip}`}>{icon}</span>}
                <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-soft">{label}</span>
            </div>
            <div className="mt-2">
                <AnimatedNumber value={value} format={format} className="text-2xl font-semibold leading-tight tracking-tight text-ink" />
            </div>
            {sub && <div className="mt-1 text-xs text-ink-soft">{sub}</div>}
            {share !== undefined && (
                <div className="mt-2 flex items-center gap-2">
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-muted">
                        <div className={`h-full rounded-full transition-all duration-700 ${t.bar}`} style={{ width: `${Math.min(100, Math.max(0, share * 100))}%` }} />
                    </div>
                    {shareLabel && <span className="shrink-0 text-[11px] text-ink-soft">{shareLabel}</span>}
                </div>
            )}
        </Tag>
    )
}
