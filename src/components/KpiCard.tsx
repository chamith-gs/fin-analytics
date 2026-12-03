import type { ReactNode } from 'react'

interface Props {
    label: string
    value: string
    sub?: string
    icon?: ReactNode
    tone?: 'default' | 'danger' | 'warn'
}

export function KpiCard({ label, value, sub, icon, tone = 'default' }: Props) {
    const toneClass =
        tone === 'danger' ? 'text-status-red'
            : tone === 'warn' ? 'text-status-amber'
                : 'text-ink'
    return (
        <div className="rounded-xl border border-line bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-ink-soft">
          {label}
        </span>
                {icon && <span className="text-ink-soft">{icon}</span>}
            </div>
            <div className={`mt-2 text-2xl font-semibold ${toneClass}`}>{value}</div>
            {sub && <div className="mt-1 text-xs text-ink-soft">{sub}</div>}
        </div>
    )
}