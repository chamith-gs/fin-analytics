import { useEffect, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import type { Movement } from '@/hooks/useLiveItems'
import { fmtNumber } from '@/lib/format'

function ago(d: Date, now: number) {
    const s = Math.max(0, Math.round((now - d.getTime()) / 1000))
    if (s < 5) return 'just now'
    if (s < 60) return `${s}s ago`
    return `${Math.floor(s / 60)}m ago`
}

export function ActivityLine({ move }: { move: Movement | null }) {
    const [now, setNow] = useState(Date.now())
    useEffect(() => {
        const id = window.setInterval(() => setNow(Date.now()), 5000)
        return () => window.clearInterval(id)
    }, [])
    if (!move) return null
    const received = move.kind === 'Received'
    const Icon = received ? ArrowDownLeft : ArrowUpRight
    return (
        <div key={move.at.getTime()} className="flex min-w-0 items-center gap-2 text-xs text-ink-soft animate-[fadeIn_0.6s_ease-out]">
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${received ? 'bg-up/10 text-up' : 'bg-accent/10 text-accent'}`}>
                <Icon size={12} />
            </span>
            <span className="truncate">
                <span className="font-medium text-ink">{move.kind} {fmtNumber(move.qty)}{move.item.uom ? ` ${move.item.uom}` : ' units'}</span>
                {' · '}{move.item.partDescription || move.item.partNo}
                {move.item.lotBatchNo ? ` · Lot ${move.item.lotBatchNo}` : ''}
                {' · '}{move.item.site}
            </span>
            <span className="shrink-0">· {ago(move.at, now)}</span>
        </div>
    )
}
