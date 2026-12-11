import { useMemo, useState } from 'react'
import { ArrowRight, BellRing, Search, X } from 'lucide-react'
import { NotifyDialog } from './NotifyDialog'
import type { PartReorder, ReorderStatus } from '@/lib/metrics'
import { REORDER_STATUSES } from '@/lib/metrics'
import { fmtNumber } from '@/lib/format'
import { useChartColors } from '@/hooks/useTheme'
import { ChartCard } from './ChartCard'

export const reorderBadge: Record<ReorderStatus, string> = {
    'below-safety': 'bg-down/10 text-down',
    reorder: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
    ok: 'bg-up/10 text-up',
    'no-data': 'bg-surface-muted text-ink-soft',
}

const urgency = (a: PartReorder, b: PartReorder) => {
    const order: ReorderStatus[] = ['below-safety', 'reorder', 'ok', 'no-data']
    const s = order.indexOf(a.status) - order.indexOf(b.status)
    if (s) return s
    return (a.monthsCover ?? 1e9) - (b.monthsCover ?? 1e9)
}

const cover = (m: number | null) => (m === null ? '—' : m < 0.1 ? '< 0.1 mo' : `${m.toFixed(1)} mo`)

/** Available vs reorder level as a small bar with a marker at the safety stock. */
function StockGauge({ p, color }: { p: PartReorder; color: string }) {
    const max = Math.max(p.reorderLevel, p.available, 1) * 1.1
    return (
        <div className="relative h-2.5 w-full rounded-full bg-surface-muted">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(p.available / max) * 100}%`, background: color }} />
            {p.reorderLevel > 0 && (
                <div className="absolute -top-0.5 h-3.5 w-0.5 rounded bg-ink/70" style={{ left: `${(p.reorderLevel / max) * 100}%` }}
                    title={`Reorder level ${fmtNumber(Math.round(p.reorderLevel))}`} />
            )}
        </div>
    )
}

/** Compact list of the most urgent parts — sits in the pie grid. */
export function ReorderAlerts({ parts, onOpenPart, onViewAll }: {
    parts: PartReorder[]
    onOpenPart: (partNo: string) => void
    onViewAll: () => void
}) {
    const c = useChartColors()
    const urgent = parts.filter((p) => p.status === 'below-safety' || p.status === 'reorder').sort(urgency)
    const below = urgent.filter((p) => p.status === 'below-safety').length
    return (
        <ChartCard title="Reorder Alerts" subtitle={urgent.length ? `${urgent.length} parts under reorder level · ${below} below safety stock` : 'All parts are above their reorder level'}
            right={urgent.length > 0 ? (
                <button onClick={onViewAll} className="flex items-center gap-1 text-xs font-medium text-accent hover:underline">
                    View all <ArrowRight size={12} />
                </button>) : undefined}>
            <ul className="-mx-2 space-y-0.5">
                {urgent.slice(0, 4).map((p) => (
                    <li key={p.partNo}>
                        <button onClick={() => onOpenPart(p.partNo)} className="w-full rounded-lg px-2 py-1.5 text-left transition hover:bg-surface-muted">
                            <div className="flex items-baseline justify-between gap-2">
                                <span className="truncate text-xs font-medium text-ink" title={p.description}>{p.description || p.partNo}</span>
                                <span className="tabular shrink-0 text-[11px] text-ink-soft">
                                    <span className="font-semibold text-ink">{fmtNumber(Math.round(p.available))}</span> / {fmtNumber(Math.round(p.reorderLevel))}
                                </span>
                            </div>
                            <div className="mt-1"><StockGauge p={p} color={c.reorder[p.status]} /></div>
                        </button>
                    </li>
                ))}
                {!urgent.length && <li className="px-2 py-6 text-center text-xs text-ink-soft">Nothing to reorder.</li>}
            </ul>
        </ChartCard>
    )
}

/** Full list of parts in one reorder status (shown below the pies when a slice is selected). */
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })
const needsAction = (p: PartReorder) => p.status === 'below-safety' || p.status === 'reorder'

export function ReorderRows({ status, parts, selectedPart, onOpenPart, onClose, notified, onNotify }: {
    notified: Map<string, Date>
    onNotify: (p: PartReorder) => void
    status: ReorderStatus | 'under'
    parts: PartReorder[]
    selectedPart?: string
    onOpenPart: (partNo: string) => void
    onClose: () => void
}) {
    const c = useChartColors()
    const [q, setQ] = useState('')
    const [pending, setPending] = useState<PartReorder | null>(null)
    const label = status === 'under' ? 'Under reorder level' : REORDER_STATUSES.find((s) => s.key === status)?.label ?? status
    const rows = useMemo(() => {
        const s = q.trim().toLowerCase()
        return parts.filter((p) => (status === 'under' ? p.status === 'below-safety' || p.status === 'reorder' : p.status === status))
            .filter((p) => !s || p.partNo.toLowerCase().includes(s) || p.description.toLowerCase().includes(s))
            .sort(urgency)
    }, [parts, status, q])
    const canNotify = rows.some(needsAction)
    const cols = canNotify
        ? 'grid-cols-[28px_minmax(0,2.4fr)_minmax(0,1.2fr)_90px_70px_70px_80px_90px_90px_80px]'
        : 'grid-cols-[minmax(0,2.4fr)_minmax(0,1.2fr)_90px_70px_70px_80px_90px_90px_80px]'
    const sentCount = rows.filter((p) => notified.has(`reorder|${p.partNo}`)).length

    return (
        <ChartCard title={`${label} — ${fmtNumber(rows.length)} part${rows.length === 1 ? '' : 's'}`}
            subtitle={`Reorder level = AMS × Lead Time (months) + Safety Stock · compared with total available across all sites · click a row to open the part${canNotify ? ` · tick a part to notify its sales manager${sentCount ? ` (${sentCount} notified)` : ''}` : ''}`}
            right={
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-soft" />
                        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find part…"
                            className="w-44 rounded-lg border border-line bg-surface py-1.5 pl-8 pr-2 text-xs text-ink placeholder:text-ink-soft focus:border-accent focus:outline-none" />
                    </div>
                    <button onClick={onClose} aria-label="Close reorder list" className="rounded-lg p-1 text-ink-soft hover:bg-surface-muted hover:text-ink"><X size={16} /></button>
                </div>
            }>
            <div className="-mx-5 overflow-x-auto">
                <div className="min-w-[1000px]">
                    <div className={`grid ${cols} gap-3 border-b border-line px-5 py-2 text-[11px] uppercase tracking-wide text-ink-soft`}>
                        {canNotify && <span title="Notify manager"><BellRing size={12} /></span>}
                        <span>Product</span><span>Available vs reorder level</span>
                        <span className="text-right">Available</span><span className="text-right">AMS</span>
                        <span className="text-right">Lead time</span><span className="text-right">Safety</span>
                        <span className="text-right">Reorder lvl</span><span className="text-right">Shortfall</span><span className="text-right">Cover</span>
                    </div>
                    <div className="max-h-[520px] overflow-y-auto">
                        {rows.map((p) => {
                            const sentAt = notified.get(`reorder|${p.partNo}`)
                            return (
                            <div key={p.partNo} role="button" tabIndex={0}
                                onClick={() => onOpenPart(p.partNo)} onKeyDown={(e) => e.key === 'Enter' && onOpenPart(p.partNo)}
                                className={`grid w-full cursor-pointer ${cols} items-center gap-3 border-b border-line/60 px-5 py-2 text-left text-sm transition hover:bg-surface-muted/60 ${selectedPart === p.partNo ? 'bg-accent/10' : ''} ${sentAt ? 'bg-up/5' : ''}`}>
                                {canNotify && (
                                    <span onClick={(e) => e.stopPropagation()} className="flex items-center">
                                        {needsAction(p) && (
                                            <input type="checkbox" aria-label={`Notify ${p.salesManager || 'manager'} to reorder ${p.partNo}`}
                                                checked={!!sentAt || pending === p} disabled={!!sentAt}
                                                title={sentAt ? `Notified ${p.salesManager} at ${timeFmt.format(sentAt)}` : `Notify ${p.salesManager || 'manager'}`}
                                                onChange={(e) => e.target.checked && setPending(p)}
                                                className="h-4 w-4 cursor-pointer rounded border-line accent-[#DC3C3D] disabled:cursor-default" />
                                        )}
                                    </span>
                                )}
                                <span className="min-w-0">
                                    <span className="flex items-center gap-2">
                                        <span className="truncate font-medium text-ink" title={p.description}>{p.description || '—'}</span>
                                        {sentAt && <span className="shrink-0 rounded bg-up/10 px-1.5 text-[10px] font-semibold text-up">Notified {timeFmt.format(sentAt)}</span>}
                                    </span>
                                    <span className="block truncate text-[11px] text-ink-soft"><span className="font-mono">{p.partNo}</span>{p.salesManager ? ` · ${p.salesManager}` : ''}</span>
                                </span>
                                <StockGauge p={p} color={c.reorder[p.status]} />
                                <span className="tabular text-right font-medium text-ink">{fmtNumber(Math.round(p.available))}</span>
                                <span className="tabular text-right text-ink-soft">{fmtNumber(p.ams)}</span>
                                <span className="tabular text-right text-ink-soft">{p.leadTimeBlank ? '—' : `${p.leadTime} mo`}</span>
                                <span className="tabular text-right text-ink-soft">{fmtNumber(p.safetyStock)}</span>
                                <span className="tabular text-right text-ink">{fmtNumber(Math.round(p.reorderLevel))}</span>
                                <span className={`tabular text-right font-medium ${p.shortfall ? 'text-down' : 'text-ink-soft'}`}>{p.shortfall ? fmtNumber(p.shortfall) : '—'}</span>
                                <span className="tabular text-right text-ink-soft">{cover(p.monthsCover)}</span>
                            </div>
                            )
                        })}
                        {!rows.length && <div className="px-5 py-6 text-center text-xs text-ink-soft">No parts match.</div>}
                    </div>
                </div>
            </div>
            {pending && (
                <NotifyDialog manager={pending.salesManager} group={pending.salesGroup} alert="Reorder alert" accent="#DC3C3D"
                    details={[
                        { label: 'Product', value: `${pending.description} (${pending.partNo})` },
                        { label: 'Status', value: REORDER_STATUSES.find((s) => s.key === pending.status)?.label },
                        { label: 'Available (all sites)', value: fmtNumber(Math.round(pending.available)) },
                        { label: 'Reorder level', value: `${fmtNumber(Math.round(pending.reorderLevel))} (safety ${fmtNumber(pending.safetyStock)})` },
                        { label: 'Stock cover', value: cover(pending.monthsCover) },
                        { label: 'Order at least', value: fmtNumber(pending.shortfall), strong: true },
                    ]}
                    onCancel={() => setPending(null)}
                    onConfirm={() => { onNotify(pending); setPending(null) }} />
            )}
        </ChartCard>
    )
}

export function ReorderSummary({ p }: { p: PartReorder }) {
    const label = REORDER_STATUSES.find((s) => s.key === p.status)?.label
    return (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-ink-soft">
            <span className={`rounded-md px-2 py-0.5 font-medium ${reorderBadge[p.status]}`}>{label}</span>
            <span>AMS <b className="tabular text-ink">{fmtNumber(p.ams)}</b>/mo</span>
            <span>Lead time <b className="tabular text-ink">{p.leadTimeBlank ? '—' : `${p.leadTime} mo`}</b></span>
            <span>Safety stock <b className="tabular text-ink">{fmtNumber(p.safetyStock)}</b></span>
            <span>Reorder level <b className="tabular text-ink">{fmtNumber(Math.round(p.reorderLevel))}</b></span>
            {p.shortfall > 0 && <span>Order at least <b className="tabular text-down">{fmtNumber(p.shortfall)}</b></span>}
            <span>Cover <b className="tabular text-ink">{cover(p.monthsCover)}</b></span>
        </div>
    )
}
