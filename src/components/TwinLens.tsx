import { useMemo, useState } from 'react'
import { BellRing, Search, X } from 'lucide-react'
import type { InventoryItem } from '@/types/inventory'
import { TWIN_CELLS, type TwinCell } from '@/lib/metrics'
import { fmtCompact, fmtCurrency, fmtDate, fmtNumber } from '@/lib/format'
import { useTheme } from '@/hooks/useTheme'
import { ChartCard } from './ChartCard'
import { daysLeftLabel } from './ShelfLifeBar'
import { urgencyBadge } from './BatchWatchlist'

/** Supervisor's palette: green · amber · red · deep red */
function useTwinColors() {
    const { theme } = useTheme()
    return theme === 'dark'
        ? {
            '1': { bg: 'rgba(76,175,80,0.14)', border: '#4CAF50', ink: '#7BD17F', dot: '#2E7D32' },
            '2': { bg: 'rgba(230,145,20,0.14)', border: '#E0961E', ink: '#F2B451', dot: '#B26A00' },
            '3': { bg: 'rgba(229,72,72,0.14)', border: '#E05252', ink: '#F08080', dot: '#C62828' },
            '4': { bg: 'rgba(170,30,30,0.28)', border: '#B33434', ink: '#F5A3A3', dot: '#8E1B1B' },
        }
        : {
            '1': { bg: '#DFF0DC', border: '#2E7D32', ink: '#2E7D32', dot: '#2E7D32' },
            '2': { bg: '#FCEBC8', border: '#B26A00', ink: '#9A5C00', dot: '#B26A00' },
            '3': { bg: '#F9D5D5', border: '#C62828', ink: '#B71C1C', dot: '#C62828' },
            '4': { bg: '#F2B8B5', border: '#8E1B1B', ink: '#7F1414', dot: '#8E1B1B' },
        }
}

export interface TwinSummary { key: TwinCell; lines: number; batches: number; value: number; atRisk: number }

export function summarizeTwin(items: InventoryItem[], twinOf: (i: InventoryItem) => TwinCell | null,
    riskValue: (i: InventoryItem) => number): TwinSummary[] {
    const acc = new Map<TwinCell, TwinSummary & { b: Set<string> }>(
        TWIN_CELLS.map((c) => [c.key, { key: c.key, lines: 0, batches: 0, value: 0, atRisk: 0, b: new Set<string>() }]))
    for (const it of items) {
        const k = twinOf(it)
        if (!k) continue
        const r = acc.get(k)!
        r.lines++
        r.value += it.totalInventoryValue
        r.atRisk += riskValue(it)
        r.b.add(`${it.partNo}|${it.lotBatchNo}`)
    }
    return [...acc.values()].map(({ b, ...r }) => ({ ...r, batches: b.size }))
}

/** 2×2 Twin Lens grid tile: Movement (rows) × Shelf life left (columns). */
export function TwinLensTile({ summary, selected, onSelect }:
    { summary: TwinSummary[]; selected?: string; onSelect: (k: TwinCell) => void }) {
    const col = useTwinColors()
    const total = summary.reduce((s, x) => s + x.value, 0)
    const cell = (k: TwinCell) => {
        const meta = TWIN_CELLS.find((c) => c.key === k)!
        const s = summary.find((x) => x.key === k)!
        const cc = col[k]
        const dim = selected && selected !== k
        return (
            <button key={k} onClick={() => onSelect(k)} title={meta.action}
                className={`group relative flex flex-col justify-between rounded-xl border-2 px-3 py-2 text-left transition hover:-translate-y-px hover:shadow-md ${dim ? 'opacity-35' : ''} ${selected === k ? 'ring-2 ring-offset-1 ring-offset-surface' : ''}`}
                style={{ background: cc.bg, borderColor: cc.border, ['--tw-ring-color' as string]: cc.border }}>
                <div className="flex items-center gap-1.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white" style={{ background: cc.dot }}>{k}</span>
                    <span className="truncate text-[13px] font-bold uppercase tracking-wide" style={{ color: cc.ink }}>{meta.name}</span>
                    <span className="ml-auto shrink-0 text-[9px] font-semibold uppercase tracking-wide" style={{ color: cc.ink, opacity: 0.85 }}>{meta.tag}</span>
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                    <span className="tabular text-base font-semibold text-ink">{fmtCompact(s.value, 1)}</span>
                    <span className="tabular truncate text-[11px] text-ink-soft">{fmtNumber(s.batches)} batch{s.batches === 1 ? '' : 'es'} · {total ? Math.round((s.value / total) * 100) : 0}%</span>
                </div>
            </button>
        )
    }
    return (
        <ChartCard title="Twin Lens Model" subtitle="Movement × shelf life left · batches by available value"
            right={selected ? <button onClick={() => onSelect(selected as TwinCell)} className="text-xs font-medium text-accent hover:underline">Clear</button> : undefined}>
            <div className="grid grid-cols-[18px_1fr_1fr] grid-rows-[auto_1fr_1fr] gap-x-2 gap-y-1.5">
                <span />
                <span className="text-center text-[10px] font-semibold uppercase tracking-wide text-ink-soft">6 months or more</span>
                <span className="text-center text-[10px] font-semibold uppercase tracking-wide text-ink-soft">Under 6 months</span>
                <span className="flex items-center justify-center text-[10px] font-semibold uppercase tracking-wide text-ink-soft [writing-mode:vertical-rl] rotate-180">Fast</span>
                {cell('1')}{cell('2')}
                <span className="flex items-center justify-center text-[10px] font-semibold uppercase tracking-wide text-ink-soft [writing-mode:vertical-rl] rotate-180">Slow</span>
                {cell('3')}{cell('4')}
            </div>
        </ChartCard>
    )
}

const classBadge: Record<string, string> = {
    A: 'bg-violet-600 text-white', B: 'bg-violet-400 text-white', C: 'bg-violet-200 text-violet-900',
}

/** Batches in one Twin cell — Class A first, then by value. */
export const lineKey = (l: InventoryItem) => `${l.partNo}|${l.lotBatchNo}|${l.site}|${l.locationNo}`

const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

export function TwinRows({ cellKey, lines, abcOf, coverOf, riskValue, onOpenPart, onClose, notified, onNotify }: {
    notified: Map<string, Date>
    onNotify: (line: InventoryItem, atRisk: number) => void
    cellKey: TwinCell
    lines: InventoryItem[]
    abcOf: (partNo: string) => string | undefined
    coverOf: (partNo: string) => number | null | undefined
    riskValue: (i: InventoryItem) => number
    onOpenPart: (partNo: string) => void
    onClose: () => void
}) {
    const col = useTwinColors()[cellKey]
    const meta = TWIN_CELLS.find((c) => c.key === cellKey)!
    const [q, setQ] = useState('')
    const [pending, setPending] = useState<InventoryItem | null>(null)
    const canNotify = cellKey === '4'   // Rescue
    const rows = useMemo(() => {
        const s = q.trim().toLowerCase()
        const rank = (p: string) => ({ A: 0, B: 1, C: 2 } as Record<string, number>)[abcOf(p) ?? ''] ?? 3
        return lines
            .filter((l) => !s || [l.partNo, l.partDescription, l.lotBatchNo].some((v) => v.toLowerCase().includes(s)))
            .sort((a, b) => rank(a.partNo) - rank(b.partNo) || b.totalInventoryValue - a.totalInventoryValue)
    }, [lines, q, abcOf])
    const value = rows.reduce((s, l) => s + l.totalInventoryValue, 0)
    const risk = rows.reduce((s, l) => s + riskValue(l), 0)
    const cols = canNotify
        ? 'grid-cols-[28px_minmax(0,2.4fr)_70px_56px_90px_80px_minmax(0,1.1fr)_110px_120px]'
        : 'grid-cols-[minmax(0,2.4fr)_70px_56px_90px_80px_minmax(0,1.1fr)_110px_120px]'
    const sentCount = canNotify ? rows.filter((l) => notified.has(lineKey(l))).length : 0

    return (
        <div className="card overflow-hidden" style={{ borderColor: col.border }}>
            <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4" style={{ background: col.bg }}>
                <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white" style={{ background: col.dot }}>{cellKey}</span>
                    <div>
                        <h3 className="text-[15px] font-bold uppercase tracking-wide" style={{ color: col.ink }}>
                            {meta.name} <span className="text-xs font-semibold opacity-80">· {meta.tag}</span>
                        </h3>
                        <p className="text-xs text-ink">{meta.action}</p>
                        <p className="mt-0.5 text-xs text-ink-soft">
                            {fmtNumber(rows.length)} line{rows.length === 1 ? '' : 's'} · {fmtCurrency(value)} available{risk > 0 ? ` · ${fmtCurrency(risk)} at risk of expiry` : ''} · Class A first
                        </p>
                        {canNotify && (
                            <p className="mt-1 flex items-center gap-1.5 text-xs font-medium" style={{ color: col.ink }}>
                                <BellRing size={12} /> Tick a batch to notify its sales manager{sentCount ? ` · ${sentCount} notified` : ''}
                            </p>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-soft" />
                        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find part or lot…"
                            className="w-44 rounded-lg border border-line bg-surface py-1.5 pl-8 pr-2 text-xs text-ink placeholder:text-ink-soft focus:border-accent focus:outline-none" />
                    </div>
                    <button onClick={onClose} aria-label="Close Twin cell" className="rounded-lg p-1 text-ink-soft hover:bg-surface hover:text-ink"><X size={16} /></button>
                </div>
            </div>
            <div className="overflow-x-auto">
                <div className="min-w-[980px]">
                    <div className={`grid ${cols} gap-3 border-b border-line px-5 py-2 text-[11px] uppercase tracking-wide text-ink-soft`}>
                        {canNotify && <span title="Notify manager"><BellRing size={12} /></span>}
                        <span>Product / batch</span><span>Site</span><span>Class</span>
                        <span className="text-right">Available</span><span className="text-right">Cover</span>
                        <span>Expiry</span><span className="text-right">At risk</span><span className="text-right">Value</span>
                    </div>
                    <div className="max-h-[520px] overflow-y-auto">
                        {rows.map((l, i) => {
                            const cls = abcOf(l.partNo)
                            const cover = coverOf(l.partNo)
                            const r = riskValue(l)
                            const sentAt = canNotify ? notified.get(lineKey(l)) : undefined
                            return (
                                <div key={`${l.partNo}|${l.lotBatchNo}|${l.site}|${i}`} role="button" tabIndex={0}
                                    onClick={() => onOpenPart(l.partNo)} onKeyDown={(e) => e.key === 'Enter' && onOpenPart(l.partNo)}
                                    className={`grid w-full cursor-pointer ${cols} items-center gap-3 border-b border-line/60 px-5 py-2 text-left text-sm transition hover:bg-surface-muted/60 ${sentAt ? 'bg-up/5' : ''}`}>
                                    {canNotify && (
                                        <span onClick={(e) => e.stopPropagation()} className="flex items-center">
                                            <input type="checkbox" aria-label={`Notify ${l.salesManager || 'manager'} about lot ${l.lotBatchNo}`}
                                                checked={!!sentAt || pending === l} disabled={!!sentAt}
                                                title={sentAt ? `Notified ${l.salesManager} at ${timeFmt.format(sentAt)}` : `Notify ${l.salesManager || 'manager'}`}
                                                onChange={(e) => e.target.checked && setPending(l)}
                                                className="h-4 w-4 cursor-pointer rounded border-line accent-[#8E1B1B] disabled:cursor-default" />
                                        </span>
                                    )}
                                    <span className="min-w-0">
                                        <span className="flex items-center gap-2">
                                            <span className="truncate font-medium text-ink" title={l.partDescription}>{l.partDescription || '—'}</span>
                                            {sentAt && <span className="shrink-0 rounded bg-up/10 px-1.5 text-[10px] font-semibold text-up">Notified {timeFmt.format(sentAt)}</span>}
                                        </span>
                                        <span className="block truncate text-[11px] text-ink-soft"><span className="font-mono">{l.partNo}</span> · Lot {l.lotBatchNo || '—'}</span>
                                    </span>
                                    <span className="text-xs text-ink-soft">{l.site}</span>
                                    <span>{cls && <span className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${classBadge[cls]}`}>{cls}</span>}</span>
                                    <span className="tabular text-right text-ink">{fmtNumber(Math.round(l.availableQty))}</span>
                                    <span className="tabular text-right text-ink-soft">{cover === null || cover === undefined ? 'no sales' : `${cover.toFixed(1)} mo`}</span>
                                    <span className="min-w-0">
                                        <span className="block text-xs text-ink">{fmtDate(l.expirationDate)}</span>
                                        <span className={`inline-block whitespace-nowrap rounded px-1.5 text-[10px] font-medium ${urgencyBadge[l.expiryBucket]}`}>{daysLeftLabel(l.daysToExpiry)}</span>
                                    </span>
                                    <span className={`tabular text-right ${r > 0 ? 'font-medium text-down' : 'text-ink-soft'}`}>{r > 0 ? fmtCurrency(r) : '—'}</span>
                                    <span className="tabular text-right font-medium text-ink">{fmtCurrency(l.totalInventoryValue)}</span>
                                </div>
                            )
                        })}
                        {!rows.length && <div className="px-5 py-6 text-center text-xs text-ink-soft">No batches in this cell.</div>}
                    </div>
                </div>
            </div>
            {pending && (
                <NotifyDialog line={pending} atRisk={riskValue(pending)}
                    onCancel={() => setPending(null)}
                    onConfirm={() => { onNotify(pending, riskValue(pending)); setPending(null) }} />
            )}
        </div>
    )
}

/** "Do you want to notify this manager?" confirmation. */
function NotifyDialog({ line, atRisk, onCancel, onConfirm }:
    { line: InventoryItem; atRisk: number; onCancel: () => void; onConfirm: () => void }) {
    const manager = line.salesManager
    return (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-6" onClick={onCancel}>
            <div role="dialog" aria-modal="true" aria-labelledby="notify-title" onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-2xl animate-[modalIn_0.2s_ease-out]">
                <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#8E1B1B]/10 text-[#B33434]"><BellRing size={18} /></span>
                    <div>
                        <h3 id="notify-title" className="text-base font-semibold text-ink">
                            {manager ? 'Do you want to notify this manager?' : 'No sales manager on this batch'}
                        </h3>
                        <p className="mt-1 text-sm text-ink-soft">
                            {manager
                                ? <>Send a Rescue alert to <b className="text-ink">{manager}</b>{line.salesGroup ? ` (${line.salesGroup})` : ''} for this batch.</>
                                : 'Add the Sales manager in the Excel file to notify someone.'}
                        </p>
                    </div>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-xl bg-surface-muted px-4 py-3 text-xs">
                    <dt className="text-ink-soft">Product</dt><dd className="truncate text-right font-medium text-ink">{line.partDescription}</dd>
                    <dt className="text-ink-soft">Lot / site</dt><dd className="text-right text-ink">{line.lotBatchNo || '—'} · {line.site}</dd>
                    <dt className="text-ink-soft">Available</dt><dd className="tabular text-right text-ink">{fmtNumber(Math.round(line.availableQty))}</dd>
                    <dt className="text-ink-soft">Expiry</dt><dd className="text-right text-ink">{fmtDate(line.expirationDate)} ({daysLeftLabel(line.daysToExpiry)})</dd>
                    <dt className="text-ink-soft">At risk</dt><dd className="tabular text-right font-semibold text-down">{atRisk > 0 ? fmtCurrency(atRisk) : '—'}</dd>
                </dl>
                <div className="mt-5 flex justify-end gap-2">
                    <button onClick={onCancel} className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink-soft hover:text-ink">Cancel</button>
                    <button onClick={onConfirm} disabled={!manager} autoFocus
                        className="rounded-lg bg-[#8E1B1B] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#7a1616] disabled:opacity-40">
                        Yes, notify
                    </button>
                </div>
            </div>
        </div>
    )
}
