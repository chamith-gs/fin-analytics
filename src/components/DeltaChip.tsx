import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'

/** Change vs. the value at session open, like a ticker. */
export function DeltaChip({ current, open }: { current: number; open: number }) {
    const pct = open ? ((current - open) / open) * 100 : 0
    const flat = Math.abs(pct) < 0.005
    const up = pct > 0
    const cls = flat ? 'text-ink-soft bg-surface-muted' : up ? 'text-up bg-up/10' : 'text-down bg-down/10'
    const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight
    return (
        <span className={`tabular inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold transition-colors duration-500 ${cls}`}>
            <Icon size={12} strokeWidth={2.5} />
            {flat ? '0.00' : Math.abs(pct).toFixed(2)}%
        </span>
    )
}
