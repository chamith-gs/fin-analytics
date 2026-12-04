/** Small bar showing % of shelf life remaining (receipt → expiry). */
export function ShelfLifeBar({ pct, color }: { pct: number | null; color: string }) {
    if (pct === null) return <span className="text-xs text-ink-soft">—</span>
    return (
        <div className="flex items-center gap-2">
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-muted">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(2, pct * 100)}%`, background: color }} />
            </div>
            <span className="tabular w-9 text-xs text-ink-soft">{Math.round(pct * 100)}%</span>
        </div>
    )
}

export function daysLeftLabel(days: number | null) {
    if (days === null) return 'No expiry'
    if (days < 0) return `Expired ${-days} d ago`
    if (days === 0) return 'Expires today'
    return `${days} d left`
}
